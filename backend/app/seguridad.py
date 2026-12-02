# Fachada de compatibilidad -> implementacion real en app/security/seguridad.py
try:
    from app.security.seguridad import crear_hash, generar_clave_temporal, verificar_clave
except ImportError:
    from security.seguridad import crear_hash, generar_clave_temporal, verificar_clave

__all__ = ["generar_clave_temporal", "crear_hash", "verificar_clave"]
