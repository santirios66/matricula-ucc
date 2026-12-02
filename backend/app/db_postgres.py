# Fachada de compatibilidad -> implementacion real en app/core/db_postgres.py
try:
    from app.core.db_postgres import (
        actualizar_clave,
        consultar,
        existe,
        extraer_id,
        insertar,
        obtener_opciones,
        obtener_usuario,
    )
except ImportError:
    from core.db_postgres import (
        actualizar_clave,
        consultar,
        existe,
        extraer_id,
        insertar,
        obtener_opciones,
        obtener_usuario,
    )

__all__ = [
    "existe",
    "insertar",
    "obtener_opciones",
    "extraer_id",
    "consultar",
    "obtener_usuario",
    "actualizar_clave",
]
