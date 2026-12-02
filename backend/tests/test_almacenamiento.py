# Pruebas del almacenamiento de archivos: tipos permitidos y rutas seguras.

import pytest
from fastapi import HTTPException

from app.services.almacenamiento import extension_de_tipo, ruta_de


def test_extension_de_tipo():
    assert extension_de_tipo("application/pdf") == ".pdf"
    assert extension_de_tipo("VIDEO/MP4") == ".mp4"
    assert extension_de_tipo("video/webm") == ".webm"
    assert extension_de_tipo("application/zip") is None
    assert extension_de_tipo(None) is None


@pytest.mark.parametrize("peligroso", ["../secreto.pdf", "carpeta/x.pdf", ".oculto"])
def test_ruta_de_rechaza_rutas_peligrosas(peligroso):
    with pytest.raises(HTTPException) as info:
        ruta_de(peligroso)
    assert info.value.status_code == 404


def test_ruta_de_acepta_nombre_simple():
    ruta = ruta_de("apoyo.pdf")
    assert ruta.name == "apoyo.pdf"
