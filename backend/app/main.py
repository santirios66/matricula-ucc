# ==========================================
# ARCHIVO: main.py
# FUNCIÓN: Punto de entrada de la API FastAPI.
# Se arranca desde backend/ con: uvicorn app.main:app --reload
# ==========================================

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

try:
    from app.routers.facultades import router as facultades_router
    from app.routers.programas import router as programas_router
    from app.routers.plan import router as plan_router
    from app.routers.materias import router as materias_router
    from app.routers.profesores import router as profesores_router
    from app.routers.estudiantes import router as estudiantes_router
    from app.routers.matriculas import router as matriculas_router
    from app.routers.notas import router as notas_router
    from app.routers.auth import router as auth_router
    from app.routers.pdf import router as pdf_router
    from app.routers.periodos import router as periodos_router
    from app.routers.tareas import router as tareas_router
    from app.routers.chatbot import router as chatbot_router
    from app.routers.mensajes import router as mensajes_router
except ImportError:
    from routers.facultades import router as facultades_router
    from routers.programas import router as programas_router
    from routers.plan import router as plan_router
    from routers.materias import router as materias_router
    from routers.profesores import router as profesores_router
    from routers.estudiantes import router as estudiantes_router
    from routers.matriculas import router as matriculas_router
    from routers.notas import router as notas_router
    from routers.auth import router as auth_router
    from routers.pdf import router as pdf_router
    from routers.periodos import router as periodos_router
    from routers.tareas import router as tareas_router
    from routers.chatbot import router as chatbot_router
    from routers.mensajes import router as mensajes_router

app = FastAPI(title="Matrícula Universitaria API")

# CORS configurable desde backend/.env (CORS_ORIGINS, separado por comas).
# Por defecto quedan los dos portales locales; en despliegue se agregan los
# dominios de Vercel/Render sin tocar el codigo.
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

_CORS_DEFECTO = "http://localhost:5173,http://localhost:5174"
_origenes = [o.strip() for o in os.getenv("CORS_ORIGINS", _CORS_DEFECTO).split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_origenes or _CORS_DEFECTO.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(facultades_router)
app.include_router(programas_router)
app.include_router(plan_router)
app.include_router(materias_router)
app.include_router(profesores_router)
app.include_router(estudiantes_router)
app.include_router(matriculas_router)
app.include_router(notas_router)
app.include_router(auth_router)
app.include_router(pdf_router)
app.include_router(periodos_router)
app.include_router(tareas_router)
app.include_router(chatbot_router)
app.include_router(mensajes_router)


@app.get("/health")
def salud():
    return {"estado": "ok"}


@app.get("/")
def raiz():
    return {"mensaje": "API de Matrícula Universitaria en funcionamiento"}
