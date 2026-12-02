# Pruebas de generacion y validacion de JWT (HS256, 8 horas).

from datetime import datetime, timedelta, timezone

import jwt as pyjwt

from app.security.jwt_api import JWT_ALGORITMO, _JWT_SECRET, generar_token, validar_token


def test_token_valido_devuelve_payload():
    token = generar_token("admin", "Administrador", None)
    payload = validar_token(token)
    assert payload is not None
    assert payload["sub"] == "admin"
    assert payload["rol"] == "Administrador"
    assert payload["id_persona"] is None


def test_token_con_id_persona():
    token = generar_token("1001", "Estudiante", "1001")
    payload = validar_token(token)
    assert payload["id_persona"] == "1001"


def test_token_basura():
    assert validar_token("no-es-un-token") is None


def test_token_firmado_con_otro_secreto():
    token = pyjwt.encode({"sub": "admin"}, "otro-secreto-total", algorithm=JWT_ALGORITMO)
    assert validar_token(token) is None


def test_token_expirado():
    expirado = datetime.now(timezone.utc) - timedelta(minutes=1)
    token = pyjwt.encode({"sub": "admin", "exp": expirado}, _JWT_SECRET, algorithm=JWT_ALGORITMO)
    assert validar_token(token) is None
