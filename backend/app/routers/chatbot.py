# ==========================================
# ARCHIVO: routers/chatbot.py
# FUNCION: Asistente con IA (Gemini) que responde con el contexto del
# usuario que pregunta. La clave vive en backend/.env (IA_API_KEY),
# nunca en el codigo. Sin clave configurada responde 503 con instrucciones.
# ==========================================

import json as _json
import os
import urllib.error
import urllib.request

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

try:
    from app.seguridad_api import ROL_ADMIN, ROL_ESTUDIANTE, ROL_PROFESOR, autenticar
    from app.database import obtener_conexion
except ImportError:
    from seguridad_api import ROL_ADMIN, ROL_ESTUDIANTE, ROL_PROFESOR, autenticar
    from database import obtener_conexion

router = APIRouter(prefix="/chatbot", tags=["chatbot"])


class MensajeHistorial(BaseModel):
    es_usuario: bool = True
    texto: str = Field(..., min_length=1)


class ChatRequest(BaseModel):
    pregunta: str = Field(..., min_length=1, max_length=500)
    historial: list[MensajeHistorial] = []


SISTEMA = (
    "Eres el asistente virtual del sistema Matricula UCC (Universidad "
    "Cooperativa de Colombia, Sede Cali). Ayudas a estudiantes y profesores "
    "con sus dudas academicas y de uso del portal. Responde en espanol, "
    "en tono amable y breve (maximo 6 frases). Reglas clave del sistema: "
    "la matricula se confirma con un carrito entre 6 y 19 creditos; solo se "
    "pueden tomar materias del plan del programa y con requisitos aprobados "
    "(definitiva >= 3.0); no se permiten cruces de horario; los periodos "
    "tienen ventana de fechas; las notas van de 0.0 a 5.0 con aprobacion "
    "desde 3.0; las tareas se entregan en PDF, MP4 o WebM hasta 20 MB. "
    "Si la duda es de datos personales del usuario, usa el contexto que "
    "se te entrega. Si no sabes algo, dilo y sugiere a quien preguntar.\n\n"
)


def _contexto_estudiante(cur, cedula):
    cur.execute(
        "SELECT m.id_materia, mat.nombre_curso, m.periodo, m.creditos FROM matriculas m "
        "JOIN materias mat ON mat.id_materia = m.id_materia "
        "WHERE m.cedula = %s AND m.estado = 'Activa' ORDER BY m.periodo",
        (cedula,),
    )
    materias = ", ".join(
        f"{r[0]} {r[1]} (periodo {r[2]}, {r[3]} creditos)" for r in cur.fetchall()
    ) or "ninguna"
    return f"Contexto: es un ESTUDIANTE con cedula {cedula}. Materias activas: {materias}.\n"


def _contexto_profesor(cur, id_profesor):
    cur.execute("SELECT COUNT(*) FROM materias WHERE id_profesor = %s", (id_profesor,))
    total = cur.fetchone()[0]
    return f"Contexto: es un PROFESOR con ID {id_profesor}. Dicta {total} materias en el sistema.\n"


def _contexto_admin(cur):
    cur.execute("SELECT COUNT(*) FROM estudiantes")
    estudiantes = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM materias")
    materias = cur.fetchone()[0]
    return (
        "Contexto: es el ADMINISTRADOR del sistema. "
        f"Hay {estudiantes} estudiantes y {materias} materias registradas.\n"
    )


# Modelos de respaldo: se prueban en orden hasta que uno responda.
# Si IA_MODEL esta configurado va primero. Un 404/503 salta al siguiente.
_MODELOS_RESPALDO = [
    "gemini-3.5-flash",
    "gemini-flash-lite-latest",
    "gemini-flash-latest",
    "gemini-2.5-flash",
]
_modelo_activo: str | None = None


def _generar_una_vez(modelo: str, clave: str, contenidos: list) -> str:
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"{modelo}:generateContent?key={clave}"
    )
    cuerpo = _json.dumps({"contents": contenidos}).encode("utf-8")
    req = urllib.request.Request(
        url, data=cuerpo, headers={"Content-Type": "application/json"}, method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=40) as respuesta:
            datos = _json.loads(respuesta.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        # 404 = el modelo no existe para esta clave; 503 = saturado:
        # en ambos casos se puede probar el siguiente modelo de la lista
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"La API de IA respondio con error {error.code} en el modelo {modelo}",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No se pudo contactar la API de IA (sin internet o timeout de 40 segundos).",
        )
    try:
        return datos["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="La IA no devolvio texto utilizable; intenta de nuevo.",
        )


def _llamar_gemini(pregunta: str, historial: list[MensajeHistorial], contexto: str) -> str:
    clave = os.getenv("IA_API_KEY", "").strip()
    if not clave:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "El asistente de IA no esta configurado: agrega IA_API_KEY en "
                "backend/.env (clave gratuita desde aistudio.google.com) y "
                "reinicia la API. Guia en docs/integracion-ia.md."
            ),
        )
    # Historial breve: solo los ultimos 6 mensajes para no inflar el prompt
    contenidos = [{"role": "user", "parts": [{"text": SISTEMA + contexto}]}]
    for mensaje in historial[-6:]:
        role = "user" if mensaje.es_usuario else "model"
        contenidos.append({"role": role, "parts": [{"text": mensaje.texto}]})
    contenidos.append({"role": "user", "parts": [{"text": pregunta}]})

    # Cadena de modelos: el activo se memoriza; con 404/503 se prueba el siguiente
    global _modelo_activo
    if _modelo_activo:
        candidatos = [_modelo_activo]
    else:
        elegido = os.getenv("IA_MODEL", "").strip()
        candidatos = ([elegido] if elegido else []) + [
            m for m in _MODELOS_RESPALDO if m != elegido
        ]
    ultimo_error = None
    for modelo in candidatos:
        try:
            texto = _generar_una_vez(modelo, clave, contenidos)
            _modelo_activo = modelo
            return texto
        except HTTPException as error:
            detalle = str(error.detail)
            if "error 404" in detalle or "error 503" in detalle:
                ultimo_error = error
                continue
            raise
    if ultimo_error is not None:
        raise ultimo_error
    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="No quedan modelos de IA disponibles para probar.",
    )


@router.post("", status_code=status.HTTP_200_OK)
def preguntar(datos: ChatRequest, sesion: dict = Depends(autenticar)):
    """Responde una pregunta del usuario usando Gemini y su propio contexto."""
    conn = obtener_conexion()
    try:
        with conn.cursor() as cur:
            if sesion["rol"] == ROL_ESTUDIANTE:
                contexto = _contexto_estudiante(cur, sesion["id_persona"])
            elif sesion["rol"] == ROL_PROFESOR:
                contexto = _contexto_profesor(cur, sesion["id_persona"])
            elif sesion["rol"] == ROL_ADMIN:
                contexto = _contexto_admin(cur)
            else:
                contexto = ""
        return {
            "respuesta": _llamar_gemini(datos.pregunta, datos.historial, contexto),
            "modelo": _modelo_activo or os.getenv("IA_MODEL", "gemini-3.5-flash").strip(),
        }
    finally:
        conn.close()
