# ==========================================
# ARCHIVO: services/almacenamiento.py
# FUNCION: Guardar y descargar archivos de tareas y entregas (backend/archivos/).
# ==========================================

import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

# backend/archivos/ por defecto (este archivo vive en backend/app/services/);
# se puede mover con ARCHIVOS_DIR en backend/.env (ruta absoluta recomendada)
CARPETA_ARCHIVOS = Path(os.getenv("ARCHIVOS_DIR") or Path(__file__).resolve().parents[2] / "archivos")

TIPOS_PERMITIDOS = {
    "application/pdf": ".pdf",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
}

TAMANO_MAXIMO = 20 * 1024 * 1024
_BLOQUE = 1024 * 1024


def extension_de_tipo(content_type: str) -> str | None:
    return TIPOS_PERMITIDOS.get((content_type or "").strip().lower())


def validar_archivo(archivo: UploadFile, campo: str = "archivo") -> str:
    if archivo is None or not archivo.filename:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"El campo '{campo}' es obligatorio",
        )
    extension = extension_de_tipo(archivo.content_type)
    if extension is None:
        permitidos = ", ".join(sorted(TIPOS_PERMITIDOS.values()))
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Tipo de archivo no permitido '{archivo.content_type}'; "
                f"solo se aceptan {permitidos} (PDF, MP4 o WebM)"
            ),
        )
    sufijo = Path(archivo.filename).suffix.lower()
    if sufijo != extension:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"La extensión '{sufijo or 'sin extensión'}' no coincide con el tipo "
                f"'{archivo.content_type}'; se esperaba '{extension}'"
            ),
        )
    tamano = 0
    while True:
        bloque = archivo.file.read(_BLOQUE)
        if not bloque:
            break
        tamano += len(bloque)
        if tamano > TAMANO_MAXIMO:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"El archivo supera el máximo de 20 MB "
                    f"(medidos en el servidor: {tamano / (1024 * 1024):.1f} MB)"
                ),
            )
    archivo.file.seek(0)
    return extension


def guardar_archivo(archivo: UploadFile, extension: str) -> str:
    CARPETA_ARCHIVOS.mkdir(exist_ok=True)
    nombre = f"{uuid.uuid4()}{extension}"
    destino = CARPETA_ARCHIVOS / nombre
    with destino.open("wb") as salida:
        while True:
            bloque = archivo.file.read(_BLOQUE)
            if not bloque:
                break
            salida.write(bloque)
    return nombre


def ruta_de(nombre: str) -> Path:
    if Path(nombre).name != nombre or nombre.startswith("."):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Archivo no encontrado",
        )
    return CARPETA_ARCHIVOS / nombre


def media_type_de(nombre: str) -> str:
    for tipo, extension in TIPOS_PERMITIDOS.items():
        if nombre.lower().endswith(extension):
            return tipo
    return "application/octet-stream"
