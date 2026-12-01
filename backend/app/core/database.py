# ==========================================
# ARCHIVO: core/database.py
# FUNCION: Conexion a PostgreSQL leyendo credenciales desde backend/.env.
# ==========================================

import os
from pathlib import Path

import psycopg2
from dotenv import load_dotenv

# backend/.env -> este archivo vive en backend/app/core/, se suben dos niveles
load_dotenv(Path(__file__).resolve().parents[2] / ".env")


def obtener_conexion():
    """Abre y devuelve una conexion nueva a PostgreSQL."""
    host = os.getenv("DB_HOST")
    db_name = os.getenv("DB_NAME")
    user = os.getenv("DB_USER")
    password = os.getenv("DB_PASSWORD")
    port = os.getenv("DB_PORT", "5432")

    faltantes = [
        nombre
        for nombre, valor in [
            ("DB_HOST", host),
            ("DB_NAME", db_name),
            ("DB_USER", user),
            ("DB_PASSWORD", password),
        ]
        if not valor
    ]
    if faltantes:
        raise RuntimeError(
            "Faltan variables de entorno: " + ", ".join(faltantes) + ". Revisa backend/.env"
        )

    return psycopg2.connect(
        host=host,
        port=int(port),
        dbname=db_name,
        user=user,
        password=password,
    )
