# Fachada de compatibilidad -> implementacion real en app/security/seguridad_api.py
try:
    from app.security.seguridad_api import (
        ROL_ADMIN,
        ROL_ESTUDIANTE,
        ROL_PROFESOR,
        autenticar,
        require_admin,
    )
except ImportError:
    from security.seguridad_api import (
        ROL_ADMIN,
        ROL_ESTUDIANTE,
        ROL_PROFESOR,
        autenticar,
        require_admin,
    )

__all__ = ["ROL_ADMIN", "ROL_PROFESOR", "ROL_ESTUDIANTE", "autenticar", "require_admin"]
