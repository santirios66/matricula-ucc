# Fachada de compatibilidad -> implementacion real en app/core/database.py
try:
    from app.core.database import obtener_conexion
except ImportError:
    from core.database import obtener_conexion

__all__ = ["obtener_conexion"]
