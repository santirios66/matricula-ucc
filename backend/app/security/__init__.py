# ==========================================
# PAQUETE: app.security
# FUNCION: Hash PBKDF2, claves temporales, JWT y control de acceso por rol.
# ==========================================

from .jwt_api import extraer_token, generar_token, validar_token
from .seguridad import crear_hash, generar_clave_temporal, verificar_clave
from .seguridad_api import (
    ROL_ADMIN,
    ROL_ESTUDIANTE,
    ROL_PROFESOR,
    autenticar,
    require_admin,
)

__all__ = [
    "crear_hash",
    "generar_clave_temporal",
    "verificar_clave",
    "generar_token",
    "validar_token",
    "extraer_token",
    "ROL_ADMIN",
    "ROL_PROFESOR",
    "ROL_ESTUDIANTE",
    "autenticar",
    "require_admin",
]
