# Pruebas de los validadores de tareas: tipo, momento y calificacion.

import pytest
from fastapi import HTTPException

from app.routers.tareas import _calificacion_valida, _momento_valido, _tipo_valido


@pytest.mark.parametrize("tipo", ["taller", "quiz", "examen", "trabajo"])
def test_tipo_valido(tipo):
    assert _tipo_valido(tipo) == tipo


def test_tipo_se_normaliza():
    assert _tipo_valido("  TALLER ") == "taller"


@pytest.mark.parametrize("tipo", ["", "otro", "taller2", None])
def test_tipo_invalido_da_422(tipo):
    with pytest.raises(HTTPException) as info:
        _tipo_valido(tipo)
    assert info.value.status_code == 422


@pytest.mark.parametrize("momento", [1, 2, 3])
def test_momento_valido(momento):
    assert _momento_valido(momento) == momento


@pytest.mark.parametrize("momento", [None, 0, 4, "1"])
def test_momento_invalido_da_422(momento):
    with pytest.raises(HTTPException) as info:
        _momento_valido(momento)
    assert info.value.status_code == 422


def test_calificacion_valida():
    assert _calificacion_valida(0) == 0.0
    assert _calificacion_valida(5) == 5.0
    assert _calificacion_valida(3.5) == 3.5
    assert _calificacion_valida("4.25") == 4.25


@pytest.mark.parametrize("valor", [-0.1, 5.1, "abc", None])
def test_calificacion_invalida_da_422(valor):
    with pytest.raises(HTTPException) as info:
        _calificacion_valida(valor)
    assert info.value.status_code == 422
