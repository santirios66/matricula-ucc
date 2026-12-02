-- V13: limite de intentos de login persistente en la tabla usuarios.
-- El bloqueo por fuerza bruta sobrevive reinicios de la API porque vive en
-- la base y no en la memoria del proceso. Idempotente.

ALTER TABLE usuarios
    ADD COLUMN IF NOT EXISTS intentos_fallidos INTEGER NOT NULL DEFAULT 0;

ALTER TABLE usuarios
    ADD COLUMN IF NOT EXISTS bloqueado_hasta TIMESTAMP NULL;
