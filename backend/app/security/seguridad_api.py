# ==========================================
# ARCHIVO: security/seguridad_api.py
# FUNCION: Dependencias de control de acceso por rol para la API.
# Soporta JWT Bearer y X-Usuario / X-Clave.
# ==========================================

from fastapi import Header, HTTPException, status

try:
    from app.core.db_postgres import obtener_usuario
except ImportError:
    from core.db_postgres import obtener_usuario

from .jwt_api import extraer_token, validar_token
from .seguridad import verificar_clave

ROL_ADMIN = "Administrador"
ROL_PROFESOR = "Profesor"
ROL_ESTUDIANTE = "Estudiante"


def _autenticar_headers(x_usuario: str, x_clave: str) -> dict | None:
    usuario = (x_usuario or "").strip()
    clave = (x_clave or "").strip()
    if not usuario or not clave:
        return None
    fila = obtener_usuario(usuario)
    if fila is None or not verificar_clave(clave, fila[1], fila[2]):
        return None
    return {"usuario": fila[0], "rol": fila[3], "id_persona": fila[4]}


def _autenticar_jwt(authorization: str) -> dict | None:
    token = extraer_token(authorization)
    if not token:
        return None
    payload = validar_token(token)
    if payload is None:
        return None
    return {
        "usuario": payload.get("sub"),
        "rol": payload.get("rol"),
        "id_persona": payload.get("id_persona"),
    }


def autenticar(
    x_usuario: str = Header(default=""),
    x_clave: str = Header(default=""),
    authorization: str = Header(default=""),
) -> dict:
    """Verifica credenciales (JWT Bearer o X-Usuario/X-Clave) y devuelve la sesion."""
    sesion = _autenticar_jwt(authorization)
    if sesion is not None:
        return sesion

    sesion = _autenticar_headers(x_usuario, x_clave)
    if sesion is not None:
        return sesion

    if authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token JWT invalido o expirado. Vuelve a iniciar sesion.",
        )
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Faltan las credenciales (Authorization: Bearer o X-Usuario y X-Clave)",
    )


def require_admin(
    x_usuario: str = Header(default=""),
    x_clave: str = Header(default=""),
    authorization: str = Header(default=""),
) -> dict:
    """Autentica y exige rol Administrador (403 si no)."""
    sesion = autenticar(x_usuario=x_usuario, x_clave=x_clave, authorization=authorization)
    if sesion["rol"] != ROL_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permiso denegado: se requiere rol Administrador",
        )
    return sesion
