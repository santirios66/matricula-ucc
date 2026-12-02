# ==========================================
# PAQUETE: app.services
# FUNCION: Servicios de dominio (correos, calculo de notas, archivos y PDF).
# ==========================================

from .almacenamiento import (
    CARPETA_ARCHIVOS,
    TAMANO_MAXIMO,
    TIPOS_PERMITIDOS,
    extension_de_tipo,
    guardar_archivo,
    media_type_de,
    ruta_de,
    validar_archivo,
)
from .calculo_notas import calcular_notas_por_momento, sugerencias_por_materia
from .correos import enviar_correo, plantilla_recuperacion_html, smtp_configurado

__all__ = [
    "enviar_correo",
    "plantilla_recuperacion_html",
    "smtp_configurado",
    "calcular_notas_por_momento",
    "sugerencias_por_materia",
    "CARPETA_ARCHIVOS",
    "TIPOS_PERMITIDOS",
    "TAMANO_MAXIMO",
    "extension_de_tipo",
    "validar_archivo",
    "guardar_archivo",
    "ruta_de",
    "media_type_de",
]
