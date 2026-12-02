# ==========================================
# ARCHIVO: scripts/aplicar_migraciones_remotas.py
# FUNCION: Aplica las migraciones V1..V15 a una base remota (Supabase).
# Uso:
#   python scripts/aplicar_migraciones_remotas.py "postgresql://postgres:CLAVE@host:5432/postgres"
# Nunca dejes la URI guardada en archivos: se pasa como argumento y ya.
# ==========================================

import sys
from pathlib import Path

import psycopg2

RAIZ = Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 2:
        print("Uso: python scripts/aplicar_migraciones_remotas.py <URI de PostgreSQL>")
        sys.exit(1)
    uri = sys.argv[1]

    migraciones = sorted(
        (RAIZ / "migrations").glob("V*.sql"),
        key=lambda p: int(p.name.split("__")[0][1:]),
    )
    if not migraciones:
        print("No se encontraron migraciones en backend/migrations")
        sys.exit(1)

    conn = psycopg2.connect(uri)
    try:
        with conn.cursor() as cur:
            for ruta in migraciones:
                print(f"Aplicando {ruta.name} ...")
                cur.execute(ruta.read_text(encoding="utf-8"))
        conn.commit()
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'")
            tablas = cur.fetchone()[0]
            cur.execute("SELECT COUNT(*) FROM estudiantes")
            estudiantes = cur.fetchone()[0]
    finally:
        conn.close()

    print(f"Migraciones aplicadas: {len(migraciones)}")
    print(f"Tablas en public: {tablas} | Estudiantes de demo: {estudiantes}")
    print("Base remota lista.")


if __name__ == "__main__":
    main()
