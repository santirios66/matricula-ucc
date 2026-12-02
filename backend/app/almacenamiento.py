# Fachada de compatibilidad -> implementacion real en app/services/almacenamiento.py
try:
    from app.services.almacenamiento import (
        CARPETA_ARCHIVOS,
        TAMANO_MAXIMO,
        TIPOS_PERMITIDOS,
        extension_de_tipo,
        guardar_archivo,
        media_type_de,
        ruta_de,
        validar_archivo,
    )
except ImportError:
    from services.almacenamiento import (
        CARPETA_ARCHIVOS,
        TAMANO_MAXIMO,
        TIPOS_PERMITIDOS,
        extension_de_tipo,
        guardar_archivo,
        media_type_de,
        ruta_de,
        validar_archivo,
    )

__all__ = [
    "CARPETA_ARCHIVOS",
    "TIPOS_PERMITIDOS",
    "TAMANO_MAXIMO",
    "extension_de_tipo",
    "validar_archivo",
    "guardar_archivo",
    "ruta_de",
    "media_type_de",
]
