# ==========================================
# PAQUETE: app.core
# FUNCION: Configuracion y acceso a PostgreSQL.
# ==========================================

from .database import obtener_conexion
from .db_postgres import (
    actualizar_clave,
    consultar,
    existe,
    extraer_id,
    insertar,
    obtener_opciones,
    obtener_usuario,
)

__all__ = [
    "obtener_conexion",
    "existe",
    "insertar",
    "obtener_opciones",
    "extraer_id",
    "consultar",
    "obtener_usuario",
    "actualizar_clave",
]
