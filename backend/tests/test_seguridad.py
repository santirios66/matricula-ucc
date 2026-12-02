# Pruebas del hash de claves (PBKDF2-SHA256 con sal aleatoria).

from app.security.seguridad import crear_hash, generar_clave_temporal, verificar_clave


def test_hash_y_verificacion():
    sal, hash_guardado = crear_hash("MiClave123")
    assert verificar_clave("MiClave123", sal, hash_guardado)
    assert not verificar_clave("OtraClave999", sal, hash_guardado)


def test_sal_aleatoria_por_clave():
    sal1, hash1 = crear_hash("misma_clave")
    sal2, hash2 = crear_hash("misma_clave")
    # Mismo password, distinta sal: los hashes no coinciden
    assert sal1 != sal2
    assert hash1 != hash2
    assert verificar_clave("misma_clave", sal1, hash1)
    assert verificar_clave("misma_clave", sal2, hash2)


def test_clave_temporal_letras_y_numeros():
    for _ in range(100):
        clave = generar_clave_temporal(8)
        assert len(clave) == 8
        assert any(c.isdigit() for c in clave)
        assert any(c.isalpha() for c in clave)
