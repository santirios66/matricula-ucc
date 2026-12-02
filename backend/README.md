# Backend — API FastAPI

API REST del sistema de matricula UCC. Python 3.10+, FastAPI, PostgreSQL y JWT.

Arranque desde esta carpeta:

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

La API queda en `http://localhost:8000` (`/health` para verificar, `/docs` para la documentacion interactiva). Requiere `backend/.env` (copia `.env.example`).

## Estructura

```
backend/
├── app/
│   ├── core/            # Conexion a PostgreSQL (database.py) y consultas base (db_postgres.py)
│   ├── security/         # seguridad.py (hash PBKDF2), jwt_api.py (tokens), seguridad_api.py (roles)
│   ├── services/         # correos.py (SMTP + plantilla HTML), calculo_notas.py, almacenamiento.py
│   ├── routers/          # Un archivo por recurso (ver tabla de endpoints)
│   ├── main.py           # CORS configurable y montaje de routers
│   ├── pdf_reportes.py   # Recibo de matricula y boletin (reportlab)
│   ├── crear_admin.py    # Cuenta admin inicial con clave temporal
│   └── *.py (raiz)       # Fachadas de una linea que reexportan core/security/services
├── migrations/           # V1..V12, en orden, idempotentes
├── scripts/              # Planes y requisitos de demo (idempotentes)
└── .env.example          # Plantilla de configuracion
```

La organizacion en paquetes (`core/`, `security/`, `services/`) separa responsabilidades; los archivos homonimos en la raiz de `app/` son fachadas de una linea para no romper imports antiguos.

## Endpoints por router

| Router | Base | Que expone |
|---|---|---|
| `auth.py` | `/auth` | login (JWT), cambiar-clave, restablecer-clave (admin), crear cuentas, recuperacion en 3 pasos, confirmar codigo |
| `facultades.py` | `/facultades` | listado y alta (admin) |
| `programas.py` | `/programas` | listado y alta (admin) |
| `plan.py` | `/programas/{id}/plan` | plan de estudios: ver, agregar, editar semestre/tipo, quitar (admin) |
| `materias.py` | `/materias` | listado publico; alta, edicion y borrado (admin) con horario |
| `profesores.py` | `/profesores` | listado y alta (admin) |
| `estudiantes.py` | `/estudiantes` | listado, alta, materias-disponibles (con cupos restantes) y matriculas por periodo |
| `periodos.py` | `/periodos` | listado y alta (admin) |
| `matriculas.py` | `/matriculas` | listado, alta unitaria, lote transaccional con radicado, PUT (reemplaza el conjunto) y DELETE |
| `notas.py` | `/notas` | listado (manual + calculada), alta, PUT, DELETE y sugerencias por materia |
| `tareas.py` | `/tareas` | CRUD de tareas, entregas (con archivo), calificaciones y descargas |
| `pdf.py` | `/pdf` | Recibo de matricula y boletin de notas (en memoria, con permiso por rol) |
| `mensajes.py` | `/mensajes` | Chat entre estudiante, profesor y admin: contactos, hilo, enviar y borrar (un mensaje o la conversacion completa) |
| `chatbot.py` | `/chatbot` | Asistente con IA (Gemini) con el contexto del rol que pregunta; requiere `IA_API_KEY` en `.env` |

## Autenticacion y permisos

- `POST /auth/login` devuelve JWT; cada peticion lleva `Authorization: Bearer`. `X-Usuario`/`X-Clave` funciona como respaldo.
- 5 intentos fallidos bloquean el login 10 minutos (HTTP 429).
- Dependencias por rol: `require_admin` y `autenticar` (los estudiantes solo tocan sus datos; el profesor solo sus materias).

## Migraciones (en orden, idempotentes)

| # | Archivo | Que agrega |
|---|---|---|
| 1 | `V1__crear_tablas.sql` | 8 tablas base y datos de prueba (V2 en el mismo orden) |
| 2 | `V2__datos_prueba.sql` | Demo: F01, P01, PR01-PR03, M01-M03, estudiante 1001 |
| 3 | `V3__periodos.sql` | Tabla `periodos` y el periodo 2026-2 |
| 4 | `V4__tareas.sql` | Tablas `tareas` y `entregas` |
| 5 | `V5__tipo_tarea.sql` | `tareas.tipo` y `entregas.calificacion` |
| 6 | `V6__momento_tarea.sql` | `tareas.momento` (1 a 3) |
| 7 | `V7__plan_estudios.sql` | Tabla `plan_estudios` y `programas.plan_referencia` |
| 8 | `V8__requisitos.sql` | Tabla `requisitos` |
| 9 | `V9__matricula_cabecera.sql` | `matriculas_lote` (radicado) y `matriculas.id_lote` |
| 10 | `V10__horario_materias.sql` | `materias.dia`, `hora_inicio`, `hora_fin` |
| 11 | `V11__recuperacion_clave.sql` | Columnas de token de recuperacion en `usuarios` |
| 12 | `V12__auditoria.sql` | Auditoria de catalogos y `profesores.correo` |
| 13 | `V13__intentos_login.sql` | Bloqueo de login persistente en `usuarios` |
| 14 | `V14__mensajes_chat.sql` | Tabla `mensajes` del chat estudiante-profesor |
| 15 | `V15__chat_admin.sql` | El admin entra al chat: partes del hilo opcionales |

## Variables de entorno

Copia `.env.example` a `.env`:

| Variable | Para que sirve |
|---|---|
| `DB_HOST` `DB_PORT` `DB_NAME` `DB_USER` `DB_PASSWORD` | Conexion a PostgreSQL (obligatorias) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `SMTP_FROM` | Correo de recuperacion; sin `SMTP_HOST` el codigo se imprime en consola |
| `CORS_ORIGINS` | Origienes del portal separados por comas (default: localhost 5173 y 5174) |
| `JWT_SECRET` | Secreto de firma de tokens; en produccion usa uno largo y aleatorio |
