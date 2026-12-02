-- V14: chat entre estudiante y profesor.
-- Un mensaje pertenece a un hilo (cedula_estudiante, id_profesor);
-- enviado_por distingue quien lo escribio: 'Estudiante' o 'Profesor'.

CREATE TABLE IF NOT EXISTS mensajes (
    id_mensaje VARCHAR PRIMARY KEY,
    cedula_estudiante VARCHAR NOT NULL REFERENCES estudiantes(id_estudiante),
    id_profesor VARCHAR NOT NULL REFERENCES profesores(id_profesor),
    texto VARCHAR(1000) NOT NULL,
    enviado_por VARCHAR NOT NULL,
    fecha TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mensajes_hilo
    ON mensajes (cedula_estudiante, id_profesor, fecha);
