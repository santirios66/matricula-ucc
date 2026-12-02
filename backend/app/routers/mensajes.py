# ==========================================
# ARCHIVO: routers/mensajes.py
# FUNCION: Chat entre estudiante y profesor.
# Un hilo es la pareja (cedula_estudiante, id_profesor) que comparten al
# menos una materia matriculada activa. El SQL usa solo %s, nunca f-strings.
# ==========================================

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field

try:
    from app.seguridad_api import ROL_ESTUDIANTE, ROL_PROFESOR, autenticar
    from app.database import obtener_conexion
except ImportError:
    from seguridad_api import ROL_ESTUDIANTE, ROL_PROFESOR, autenticar
    from database import obtener_conexion

router = APIRouter(prefix="/mensajes", tags=["mensajes"])

ROL_ETIQUETA = {ROL_ESTUDIANTE: "Estudiante", ROL_PROFESOR: "Profesor"}


class MensajeCreate(BaseModel):
    otro: str = Field(..., min_length=1)
    texto: str = Field(..., min_length=1, max_length=1000)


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


def _verificar_parella(cur, sesion, otro: str) -> None:
    """El chat solo existe entre estudiante y profesor que comparten materia."""
    if sesion["rol"] == ROL_ESTUDIANTE:
        permitidos = _profesores_del_estudiante(cur, sesion["id_persona"])
        if otro not in permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo puedes escribir a los profesores de tus materias matriculadas",
            )
    elif sesion["rol"] == ROL_PROFESOR:
        permitidos = _estudiantes_del_profesor(cur, sesion["id_persona"])
        if otro not in permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo puedes escribir a estudiantes matriculados en tus materias",
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="El chat esta disponible para estudiantes y profesores",
        )


def _ultimo_por_hilo(cur, cedula: str | None, id_profesor: str | None) -> dict:
    """Ultimo mensaje de cada hilo, segun el rol que consulta."""
    if cedula is not None:
        cur.execute(
            "SELECT id_profesor, texto, enviado_por, fecha FROM mensajes "
            "WHERE cedula_estudiante = %s ORDER BY fecha DESC",
            (cedula,),
        )
    else:
        cur.execute(
            "SELECT cedula_estudiante, texto, enviado_por, fecha FROM mensajes "
            "WHERE id_profesor = %s ORDER BY fecha DESC",
            (id_profesor,),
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
    """Con quien puedo hablar: los de la otra rol con quien comparto materia."""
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
                ultimos = _ultimo_por_hilo(cur, cedula, None)
                return [
                    {
                        "id": id_profesor,
                        "nombre": f"{nombre} {apellidos}".strip(),
                        "rol": "Profesor",
                        **ultimos.get(id_profesor, {}),
                    }
                    for id_profesor, nombre, apellidos in filas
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
                ultimos = _ultimo_por_hilo(cur, None, id_profesor)
                return [
                    {
                        "id": cedula,
                        "nombre": f"{nombre} {apellidos}".strip(),
                        "rol": "Estudiante",
                        **ultimos.get(cedula, {}),
                    }
                    for cedula, nombre, apellidos in filas
                ]
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="El chat esta disponible para estudiantes y profesores",
            )
    finally:
        conn.close()


@router.get("/hilo", status_code=status.HTTP_200_OK)
def ver_hilo(otro: str = Query(..., min_length=1), sesion: dict = Depends(autenticar)):
    """Todos los mensajes del hilo con 'otro', del mas antiguo al mas reciente."""
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            _verificar_parella(cur, sesion, otro.strip())
            if sesion["rol"] == ROL_ESTUDIANTE:
                cedula, id_profesor = sesion["id_persona"], otro.strip()
            else:
                cedula, id_profesor = otro.strip(), sesion["id_persona"]
            cur.execute(
                "SELECT id_mensaje, texto, enviado_por, fecha FROM mensajes "
                "WHERE cedula_estudiante = %s AND id_profesor = %s ORDER BY fecha, id_mensaje",
                (cedula, id_profesor),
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


@router.post("", status_code=status.HTTP_201_CREATED)
def enviar_mensaje(datos: MensajeCreate, sesion: dict = Depends(autenticar)):
    """Envia un mensaje al hilo con 'otro' (id del profesor o cedula)."""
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
            _verificar_parella(cur, sesion, otro)
            if sesion["rol"] == ROL_ESTUDIANTE:
                cedula, id_profesor = sesion["id_persona"], otro
            else:
                cedula, id_profesor = otro, sesion["id_persona"]
            id_mensaje = str(uuid.uuid4())[:8]
            cur.execute(
                "INSERT INTO mensajes (id_mensaje, cedula_estudiante, id_profesor, texto, enviado_por) "
                "VALUES (%s, %s, %s, %s, %s)",
                (id_mensaje, cedula, id_profesor, texto, ROL_ETIQUETA[sesion["rol"]]),
            )
        conn.commit()
        return {
            "id_mensaje": id_mensaje,
            "cedula_estudiante": cedula,
            "id_profesor": id_profesor,
            "texto": texto,
            "enviado_por": ROL_ETIQUETA[sesion["rol"]],
        }
    finally:
        conn.close()
