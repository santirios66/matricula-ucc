# Fachada de compatibilidad -> implementacion real en app/security/jwt_api.py
try:
    from app.security.jwt_api import extraer_token, generar_token, validar_token
except ImportError:
    from security.jwt_api import extraer_token, generar_token, validar_token

__all__ = ["generar_token", "validar_token", "extraer_token"]
