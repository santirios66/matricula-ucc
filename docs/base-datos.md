# Base de datos — PostgreSQL

14 tablas creadas solo por migraciones idempotentes (`backend/migrations/V1..V12`, en orden). Ningun cambio de esquema se hace por SQL suelto: todo vive en las migraciones.

## Diagrama de relaciones

```mermaid
erDiagram
    FACULTADES ||--o{ PROGRAMAS : ofrece
    FACULTADES ||--o{ MATERIAS : agrupa
    PROFESORES ||--o{ MATERIAS : dicta
    PROGRAMAS ||--o{ ESTUDIANTES : inscribe
    PROGRAMAS ||--o{ PLAN_ESTUDIOS : define
    MATERIAS ||--o{ PLAN_ESTUDIOS : "aparece en"
    MATERIAS ||--o{ REQUISITOS : exige
    ESTUDIANTES ||--o{ MATRICULAS : matricula
    MATERIAS ||--o{ MATRICULAS : "se cursa"
    MATRICULAS ||--o| NOTAS : "se evalua"
    MATERIAS ||--o{ TAREAS : publica
    TAREAS ||--o{ ENTREGAS : recibe
    ESTUDIANTES ||--o{ ENTREGAS : entrega
    ESTUDIANTES ||--o{ MATRICULAS_LOTE : radica
```

## Catalogos

| Tabla | Columnas | Notas |
|---|---|---|
| `facultades` | `id_facultad` PK, `nombre_facultad`, `creado_por`, `creado_en` | Auditoria V12. |
| `programas` | `id_programa` PK, `nombre_programa`, `id_facultad` FK, `plan_referencia` (bool), auditoria | `plan_referencia` marca los planes cargados por los scripts de demo. |
| `profesores` | `id_profesor` PK, `nombre`, `apellidos`, `correo`, auditoria | `correo` desde V12; se usa en la recuperacion de clave. |
| `materias` | `id_materia` PK, `nombre_curso`, `creditos`, `cupos`, `id_facultad` FK, `id_profesor` FK, `horario` (texto), `dia`, `hora_inicio`, `hora_fin` | `dia/hora_*` desde V10; el texto `horario` se conserva como legado opcional. |
| `estudiantes` | `id_estudiante` PK (cedula), `nombre`, `apellidos`, `correo`, `telefono`, `semestre`, `id_programa` FK, auditoria | |
| `periodos` | `periodo` PK, `fecha_inicio`, `fecha_fin`, auditoria | Ventana que habilita matricular/editar. |
| `usuarios` | `id_usuario` PK serial, `usuario` unico, `sal`, `password_hash`, `rol`, `id_persona`, `debe_cambiar_clave`, `reset_token`, `reset_expira`, `intentos_fallidos`, `bloqueado_hasta` | Claves PBKDF2-SHA256 (200.000 iteraciones); `reset_token` guarda el SHA-256 del codigo de recuperacion (V11); el bloqueo de login vive aqui desde V13. |

## Plan de estudios y requisitos

| Tabla | Columnas | Notas |
|---|---|---|
| `plan_estudios` | (`id_programa`, `id_materia`) PK compuesta, `semestre` (1-10), `obligatoria` (bool), auditoria | V7: que materia va en que semestre de cada programa. |
| `requisitos` | (`id_materia`, `id_requisito`) PK compuesta | V8: materias previas exigidas. |

## Matriculas y notas

| Tabla | Columnas | Notas |
|---|---|---|
| `matriculas` | `id_matricula` PK (8 caracteres), `cedula` FK, `id_materia` FK, `creditos`, `periodo`, `fecha_matricula`, `estado` (default `Activa`), `id_lote` nullable, `actualizado_en` | **`UNIQUE (cedula, id_materia, periodo)`** impide repetir materia en el periodo. |
| `matriculas_lote` | `id_lote` PK, `radicado` (unico, 8 caracteres), `cedula`, `periodo`, `fecha`, `estado` | V9: cabecera del carrito confirmado; el DELETE de matriculas limpia las cabeceras huerfanas. |
| `notas` | `id_nota` PK, `id_matricula` FK, `id_materia`, `nota1/2/3` (0.0-5.0 con CHECK), `definitiva` NUMERIC(3,2), `estado`, auditoria | Una por matricula; la calculada por momentos no se guarda: se deriva de las tareas. |

## Tareas y entregas

| Tabla | Columnas | Notas |
|---|---|---|
| `tareas` | `id_tarea` PK, `id_materia` FK, `titulo`, `descripcion`, `fecha_limite`, `archivo_apoyo`, `tipo` (taller/quiz/examen/trabajo), `momento` (1-3 nullable), `creada_por/creada_en` | V4 base; `tipo` en V5 y `momento` en V6. |
| `entregas` | `id_entrega` PK, `id_tarea` FK, `cedula` FK, `archivo`, `comentario`, `subida_en`, `calificacion` nullable | En quiz/examen puede crearse solo con calificacion (sin archivo). |

## Restricciones que protegen los datos

- `UNIQUE (cedula, id_materia, periodo)` en `matriculas`: el segundo insert simultaneo falla y la API lo convierte en 409.
- `CHECK` en `notas`: las tres notas y la definitiva entre 0.0 y 5.0.
- `CHECK` en `tareas`: `tipo` solo acepta taller/quiz/examen/trabajo y `momento` entre 1 y 3 (o null).
- Toda la validacion de negocio adicional (ventana del periodo, plan de estudios, requisitos, cupos, creditos 6-19, cruces) vive en `backend/app/routers/matriculas.py`, documentada regla por regla en [reglas_negocio.md](reglas_negocio.md).

## Migraciones (en orden, idempotentes)

| # | Archivo | Que crea o agrega |
|---|---|---|
| 1 | `V1__crear_tablas.sql` | facultades, programas, profesores, materias, estudiantes, matriculas, notas, usuarios |
| 2 | `V2__datos_prueba.sql` | Datos demo: F01, P01, PR01-PR03, M01-M03, estudiante 1001 |
| 3 | `V3__periodos.sql` | Tabla `periodos` y el periodo 2026-2 |
| 4 | `V4__tareas.sql` | Tablas `tareas` y `entregas` |
| 5 | `V5__tipo_tarea.sql` | `tareas.tipo` y `entregas.calificacion` |
| 6 | `V6__momento_tarea.sql` | `tareas.momento` (1 a 3) |
| 7 | `V7__plan_estudios.sql` | Tabla `plan_estudios` y `programas.plan_referencia` |
| 8 | `V8__requisitos.sql` | Tabla `requisitos` |
| 9 | `V9__matricula_cabecera.sql` | `matriculas_lote` (radicado) y `matriculas.id_lote` |
| 10 | `V10__horario_materias.sql` | `materias.dia`, `hora_inicio`, `hora_fin` |
| 11 | `V11__recuperacion_clave.sql` | `usuarios.reset_token` y `reset_expira` |
| 12 | `V12__auditoria.sql` | Columnas de auditoria en catalogos y `profesores.correo` |
| 13 | `V13__intentos_login.sql` | `usuarios.intentos_fallidos` y `bloqueado_hasta` (bloqueo persistente) |
| 14 | `V14__mensajes_chat.sql` | Tabla `mensajes` del chat estudiante-profesor |
| 15 | `V15__chat_admin.sql` | El admin entra al chat: partes del hilo opcionales |

## Chat

| Tabla | Columnas | Notas |
|---|---|---|
| `mensajes` | `id_mensaje` PK, `cedula_estudiante` nullable FK, `id_profesor` nullable FK, `texto` (max 1000), `enviado_por` ('Estudiante'/'Profesor'/'Administrador'), `fecha` | V14; con CHECK de que al menos una parte este presente. Hilo estudiante-profesor: ambas; admin-profesor: solo `id_profesor`; admin-estudiante: solo `cedula_estudiante` (V15). |
