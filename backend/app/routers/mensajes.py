# ==========================================
# ARCHIVO: routers/mensajes.py
# FUNCION: Chat entre estudiante, profesor y administrador.
# Un hilo se identifica por su pareja de partes (con NULL segun quien hable):
#   estudiante-profesor: cedula_estudiante + id_profesor
#   admin-profesor:      solo id_profesor
#   admin-estudiante:    solo cedula_estudiante
# El estudiante solo escribe a los profesores de sus materias activas y el
# profesor solo a sus estudiantes; el admin puede escribir a cualquiera.
# El SQL usa solo %s, nunca f-strings.
# ==========================================

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

try:
    from app.seguridad_api import ROL_ADMIN, ROL_ESTUDIANTE, ROL_PROFESOR, autenticar
    from app.database import obtener_conexion
except ImportError:
    from seguridad_api import ROL_ADMIN, ROL_ESTUDIANTE, ROL_PROFESOR, autenticar
    from database import obtener_conexion

router = APIRouter(prefix="/mensajes", tags=["mensajes"])

ROL_ETIQUETA = {
    ROL_ESTUDIANTE: "Estudiante",
    ROL_PROFESOR: "Profesor",
    ROL_ADMIN: "Administrador",
}


class MensajeCreate(BaseModel):
    otro: str = Field(..., min_length=1)
    texto: str = Field(..., min_length=1, max_length=1000)
    # Para el admin: con quien habla ('Profesor' o 'Estudiante'); los demas roles lo infieren
    rol_otro: str = ""


def _profesores_del_estudiante(cur, cedula) -> set:
    cur.execute(
        "SELECT DISTINCT mat.id_profesor FROM matriculas m "
        "JOIN materias mat ON mat.id_materia = m.id_materia "
        "WHERE m.cedula = %s AND m.estado = 'Activa'",
        (cedula,),
    )
    return {fila[0] for fila in cur.fetchall()}


def _estudiantes_del_profesor(cur, id_profesor) -> set:
    cur.execute(
        "SELECT DISTINCT m.cedula FROM matriculas m "
        "JOIN materias mat ON mat.id_materia = m.id_materia "
        "WHERE mat.id_profesor = %s AND m.estado = 'Activa'",
        (id_profesor,),
    )
    return {fila[0] for fila in cur.fetchall()}


def _partes_del_hilo(cur, sesion, otro: str, rol_otro: str):
    """Devuelve (cedula_estudiante | None, id_profesor | None) del hilo segun el rol."""
    if sesion["rol"] == ROL_ESTUDIANTE:
        _profesores_del_estudiante(cur, sesion["id_persona"])
        permitidos = _profesores_del_estudiante(cur, sesion["id_persona"])
        if otro not in permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo puedes escribir a los profesores de tus materias matriculadas",
            )
        return sesion["id_persona"], otro

    if sesion["rol"] == ROL_PROFESOR:
        permitidos = _estudiantes_del_profesor(cur, sesion["id_persona"])
        if otro not in permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo puedes escribir a estudiantes matriculados en tus materias",
            )
        return otro, sesion["id_persona"]

    # Administrador: decide por rol_otro y valida que el contacto exista
    if rol_otro == "Profesor":
        cur.execute("SELECT 1 FROM profesores WHERE id_profesor = %s", (otro,))
        if cur.fetchone() is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No existe el profesor '{otro}'",
            )
        return None, otro
    if rol_otro == "Estudiante":
        cur.execute("SELECT 1 FROM estudiantes WHERE id_estudiante = %s", (otro,))
        if cur.fetchone() is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No existe el estudiante '{otro}'",
            )
        return otro, None
    raise HTTPException(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        detail="El admin debe indicar rol_otro: 'Profesor' o 'Estudiante'",
    )


def _contacto_base(id_persona: str, nombre: str, rol: str) -> dict:
    return {"id": id_persona, "nombre": nombre, "rol": rol}


def _ultimo_por_hilo(cur, donde: str, parametros: tuple, columna: str) -> dict:
    """Ultimo mensaje por contacto desde la perspectiva de quien consulta."""
    cur.execute(
        f"SELECT {columna}, texto, enviado_por, fecha FROM mensajes "
        f"WHERE {donde} ORDER BY fecha DESC",
        parametros,
    )
    ultimos: dict = {}
    for clave, texto, enviado_por, fecha in cur.fetchall():
        if clave not in ultimos:
            ultimos[clave] = {
                "ultimo": texto,
                "ultimo_fecha": fecha,
                "ultimo_de": enviado_por,
            }
    return ultimos


@router.get("/contactos", status_code=status.HTTP_200_OK)
def listar_contactos(sesion: dict = Depends(autenticar)):
    """Con quien puedo hablar, con el ultimo mensaje de cada hilo."""
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            if sesion["rol"] == ROL_ESTUDIANTE:
                cedula = sesion["id_persona"]
                cur.execute(
                    "SELECT DISTINCT p.id_profesor, p.nombre, p.apellidos "
                    "FROM matriculas m JOIN materias mat ON mat.id_materia = m.id_materia "
                    "JOIN profesores p ON p.id_profesor = mat.id_profesor "
                    "WHERE m.cedula = %s AND m.estado = 'Activa' ORDER BY p.id_profesor",
                    (cedula,),
                )
                filas = cur.fetchall()
                ultimos = _ultimo_por_hilo(
                    cur, "cedula_estudiante = %s", (cedula,), "id_profesor"
                )
                return [
                    {**_contacto_base(idp, f"{n} {a}".strip(), "Profesor"), **ultimos.get(idp, {})}
                    for idp, n, a in filas
                ]

            if sesion["rol"] == ROL_PROFESOR:
                id_profesor = sesion["id_persona"]
                cur.execute(
                    "SELECT DISTINCT e.id_estudiante, e.nombre, e.apellidos "
                    "FROM matriculas m JOIN materias mat ON mat.id_materia = m.id_materia "
                    "JOIN estudiantes e ON e.id_estudiante = m.cedula "
                    "WHERE mat.id_profesor = %s AND m.estado = 'Activa' ORDER BY e.id_estudiante",
                    (id_profesor,),
                )
                filas = cur.fetchall()
                ultimos = _ultimo_por_hilo(
                    cur, "id_profesor = %s", (id_profesor,), "cedula_estudiante"
                )
                return [
                    {**_contacto_base(ced, f"{n} {a}".strip(), "Estudiante"), **ultimos.get(ced, {})}
                    for ced, n, a in filas
                ]

            if sesion["rol"] == ROL_ADMIN:
                cur.execute(
                    "SELECT id_profesor, nombre, apellidos FROM profesores ORDER BY id_profesor"
                )
                profes = cur.fetchall()
                cur.execute(
                    "SELECT id_estudiante, nombre, apellidos FROM estudiantes ORDER BY id_estudiante"
                )
                estus = cur.fetchall()
                # Hilos del admin: con profesores (sin estudiante) y con estudiantes (sin profesor)
                ult_prof = _ultimo_por_hilo(
                    cur,
                    "cedula_estudiante IS NULL AND id_profesor IS NOT NULL",
                    (),
                    "id_profesor",
                )
                ult_est = _ultimo_por_hilo(
                    cur,
                    "id_profesor IS NULL AND cedula_estudiante IS NOT NULL",
                    (),
                    "cedula_estudiante",
                )
                respuesta = [
                    {**_contacto_base(idp, f"{n} {a}".strip(), "Profesor"), **ult_prof.get(idp, {})}
                    for idp, n, a in profes
                ]
                respuesta += [
                    {**_contacto_base(ced, f"{n} {a}".strip(), "Estudiante"), **ult_est.get(ced, {})}
                    for ced, n, a in estus
                ]
                return respuesta

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Rol no reconocido",
            )
    finally:
        conn.close()


@router.get("/hilo", status_code=status.HTTP_200_OK)
def ver_hilo(
    otro: str = Query(..., min_length=1),
    rol_otro: str = Query(""),
    sesion: dict = Depends(autenticar),
):
    """Todos los mensajes del hilo, del mas antiguo al mas reciente."""
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            cedula, id_profesor = _partes_del_hilo(cur, sesion, otro.strip(), rol_otro.strip())
            # Igualdad segura con NULLs (SQL estandar, sin operadores exclusivos de MySQL):
            # cada parte coincide por valor o por ser NULL en ambos lados
            cur.execute(
                "SELECT id_mensaje, texto, enviado_por, fecha FROM mensajes "
                "WHERE (cedula_estudiante = %s OR (cedula_estudiante IS NULL AND %s IS NULL)) "
                "AND (id_profesor = %s OR (id_profesor IS NULL AND %s IS NULL)) "
                "ORDER BY fecha, id_mensaje",
                (cedula, cedula, id_profesor, id_profesor),
            )
            mensajes = [
                {
                    "id_mensaje": id_mensaje,
                    "texto": texto,
                    "enviado_por": enviado_por,
                    "fecha": fecha,
                }
                for id_mensaje, texto, enviado_por, fecha in cur.fetchall()
            ]
        return {"contacto": otro.strip(), "mensajes": mensajes}
    finally:
        conn.close()


@router.delete("/hilo", status_code=status.HTTP_200_OK)
def borrar_hilo(
    otro: str = Query(..., min_length=1),
    rol_otro: str = Query(""),
    sesion: dict = Depends(autenticar),
):
    """Borra toda la conversacion del hilo (solo los participantes del hilo)."""
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            cedula, id_profesor = _partes_del_hilo(cur, sesion, otro.strip(), rol_otro.strip())
            cur.execute(
                "DELETE FROM mensajes "
                "WHERE (cedula_estudiante = %s OR (cedula_estudiante IS NULL AND %s IS NULL)) "
                "AND (id_profesor = %s OR (id_profesor IS NULL AND %s IS NULL))",
                (cedula, cedula, id_profesor, id_profesor),
            )
            eliminados = cur.rowcount
        conn.commit()
        return {"mensaje": "Conversacion borrada", "eliminados": eliminados}
    finally:
        conn.close()


@router.delete("/{id_mensaje}", status_code=status.HTTP_200_OK)
def borrar_mensaje(id_mensaje: str, sesion: dict = Depends(autenticar)):
    """Borra un mensaje; solo quien participa en el hilo (el admin, cualquiera)."""
    id_mensaje = id_mensaje.strip()
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT cedula_estudiante, id_profesor FROM mensajes WHERE id_mensaje = %s",
                (id_mensaje,),
            )
            fila = cur.fetchone()
            if fila is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"No existe el mensaje '{id_mensaje}'",
                )
            cedula, id_profesor = fila
            if sesion["rol"] == ROL_ESTUDIANTE and cedula != sesion["id_persona"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Solo puedes borrar mensajes de tus conversaciones",
                )
            if sesion["rol"] == ROL_PROFESOR and id_profesor != sesion["id_persona"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Solo puedes borrar mensajes de tus conversaciones",
                )
            cur.execute("DELETE FROM mensajes WHERE id_mensaje = %s", (id_mensaje,))
        conn.commit()
        return {"mensaje": f"Mensaje '{id_mensaje}' eliminado", "id_mensaje": id_mensaje}
    finally:
        conn.close()


@router.post("", status_code=status.HTTP_201_CREATED)
def enviar_mensaje(datos: MensajeCreate, sesion: dict = Depends(autenticar)):
    """Envia un mensaje al hilo con 'otro'."""
    otro = datos.otro.strip()
    texto = datos.texto.strip()
    if not texto:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="El mensaje no puede estar vacio",
        )
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            cedula, id_profesor = _partes_del_hilo(
                cur, sesion, otro, datos.rol_otro.strip()
            )
            id_mensaje = str(uuid.uuid4())[:8]
            cur.execute(
                "INSERT INTO mensajes (id_mensaje, cedula_estudiante, id_profesor, texto, enviado_por) "
                "VALUES (%s, %s, %s, %s, %s)",
                (
                    id_mensaje,
                    cedula,
                    id_profesor,
                    texto,
                    ROL_ETIQUETA[sesion["rol"]],
                ),
            )
        conn.commit()
        return {
            "id_mensaje": id_mensaje,
            "texto": texto,
            "enviado_por": ROL_ETIQUETA[sesion["rol"]],
        }
    finally:
        conn.close()
