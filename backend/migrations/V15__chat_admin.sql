-- V15: el administrador entra al chat.
-- Las dos partes de un hilo pasan a ser opcionales (con al menos una presente):
--   estudiante-profesor: ambas llenas (como siempre)
--   admin-profesor:      solo id_profesor (cedula_estudiante en NULL)
--   admin-estudiante:    solo cedula_estudiante (id_profesor en NULL)

ALTER TABLE mensajes ALTER COLUMN cedula_estudiante DROP NOT NULL;
ALTER TABLE mensajes ALTER COLUMN id_profesor DROP NOT NULL;

ALTER TABLE mensajes DROP CONSTRAINT IF EXISTS chk_mensajes_partes;
ALTER TABLE mensajes
    ADD CONSTRAINT chk_mensajes_partes
    CHECK (cedula_estudiante IS NOT NULL OR id_profesor IS NOT NULL);
