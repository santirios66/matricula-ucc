# Matricula UCC — Sistema de matricula academica (API + React)

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-12%2B-336791?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Sistema de gestion academica para la **Universidad Cooperativa de Colombia, Sede Cali**: una API **FastAPI** con **PostgreSQL**, autenticacion **JWT**, correo de recuperacion de clave y un **portal web en React + TypeScript** (tema oscuro, glassmorphism, arrastrar y soltar). Proyecto de la asignatura de **Ingenieria de Sistemas**.

Empezo como ejercicio de escritorio con Excel; por pedido del profesor evoluciono a un sistema con login por roles, carrito de matricula, plan de estudios, requisitos previos, tareas con entregas, notas por momentos, reportes PDF y base de datos relacional. La app de escritorio original queda en `escritorio/` y el primer portal en JavaScript puro queda en `frontend/`, solo como referencia.

## Estado del proyecto

Rama `feature/pro`. Funcional en local con PostgreSQL (migraciones V1 a V12), los tres roles operativos, JWT, limite de intentos de login, recuperacion de clave por correo (estudiantes y profesores) y Docker Compose. Despliegue previsto en **Supabase** (PostgreSQL) + **Render** (API) + **Vercel** (React).

## Estructura real del repositorio

```
MatriculaUniversitaria_v3/
├── backend/                      # API FastAPI
│   ├── app/
│   │   ├── main.py               # FastAPI + CORS (5173/5174) + routers
│   │   ├── core/                 # database.py (conexion) y db_postgres.py
│   │   ├── security/             # seguridad.py (PBKDF2), jwt_api.py (JWT),
│   │   │                         # seguridad_api.py (dependencias por rol)
│   │   ├── services/             # correos.py (SMTP + plantilla HTML),
│   │   │                         # calculo_notas.py, almacenamiento.py (subidas)
│   │   ├── routers/              # auth, facultades, programas, plan, materias,
│   │   │                         # profesores, estudiantes, matriculas, notas,
│   │   │                         # periodos, tareas, pdf
│   │   ├── pdf_reportes.py       # recibo de matricula y boletin de notas
│   │   ├── crear_admin.py        # cuenta admin con clave temporal
│   │   ├── *.py (raiz)           # fachadas de una linea que reexportan los
│   │   │                         # paquetes core/security/services (compatibilidad)
│   │   └── routers/              # ver arriba
│   ├── migrations/               # V1..V12, en orden, idempotentes
│   ├── .env.example              # plantilla: DB_*, SMTP_*, JWT_SECRET
│   └── requirements.txt          # fastapi, uvicorn, psycopg2-binary, reportlab,
│                                 # python-dotenv, python-multipart, PyJWT
├── frontend-react/               # portal web (React 19 + TypeScript + Vite)
│   └── src/
│       ├── api/                  # client.ts (Bearer + X-Clave) y types.ts
│       ├── components/           # Login, RecoverPassword (3 pasos), Footer
│       ├── views/                # Resumen, Matricular, Registro, MisNotas,
│       │                         # MisTareas, ProfesorVistas, AdminVistas
│       └── styles/global.css     # tema oscuro con acento teal
├── frontend/                     # portal estatico original (referencia)
├── docker-compose.yml            # PostgreSQL + API + React (un solo comando)
├── docs/                         # api.md, frontend.md, instalacion.md,
│                                 # reglas_negocio.md, pruebas.md, limitaciones.md
├── escritorio/                   # app Tkinter original (solo referencia)
└── README.md
```

## Instalacion rapida

Guia completa paso a paso en [`docs/instalacion.md`](docs/instalacion.md). Resumen:

### Opcion A: Docker (recomendada)

```bash
docker compose up --build
```

Levanta PostgreSQL, la API en `http://localhost:8000` y el portal React en `http://localhost:5174`. Las migraciones se aplican al iniciar la API.

### Opcion B: Local

1. PostgreSQL con una base vacia (por ejemplo `Matricula`).
2. Migraciones `backend/migrations/V1..V12` en orden (pgAdmin o psql).
3. Copiar `backend/.env.example` a `backend/.env` y completar `DB_*` (y `SMTP_*` si se quiere correo real).
4. `pip install -r backend/requirements.txt` dentro de un `.venv`.
5. `cd backend && uvicorn app.main:app --reload` (API en `http://localhost:8000`).
6. `cd frontend-react && npm install && npm run dev` (portal en `http://localhost:5174`).
7. `cd backend/app && python crear_admin.py` para la cuenta admin inicial.

## Autenticacion

- **JWT Bearer** como mecanismo principal: `POST /auth/login` devuelve un token que se envia en `Authorization: Bearer <token>`.
- Se mantiene el legado `X-Usuario` / `X-Clave` como respaldo para compatibilidad.
- 5 intentos fallidos bloquean el login 10 minutos (HTTP 429).
- Recuperacion de clave por correo en 3 pasos: pedir codigo, verificar codigo, cambiar clave. Busca por cedula o correo institucional de estudiante **o profesor**. Sin SMTP configurado, el codigo se muestra en consola (modo desarrollo).

## Roles

| Rol | Que ve en el portal |
|---|---|
| **Administrador** | Resumen, 6 catalogos con busqueda y CRUD (facultades, programas, materias, profesores, estudiantes, periodos) y Cuentas (crear estudiantes/profesores, resetear claves). |
| **Estudiante** | Resumen (promedio, materias del periodo, acciones rapidas), Matricular (tablero por semestre con arrastrar y soltar, carrito con regla de creditos 6-19, bloque "Mi matricula del periodo" editable solo si el periodo no ha comenzado), Registro academico por periodo, Mis notas (filtro por materia y periodo), Mis tareas y Mis documentos (PDF). |
| **Profesor** | Ingresar notas (con sugerencias calculadas desde las tareas), Tareas (creacion, entregas y calificaciones) y Reportes PDF. |

Detalles por pantalla en [`docs/frontend.md`](docs/frontend.md).

## Despliegue (planeado)

| Capa | Servicio | Notas |
|---|---|---|
| Base de datos | Supabase | PostgreSQL gestionado; correr V1..V12 en el editor SQL. |
| API | Render | Web service desde `backend/`; variables `DB_*`, `CORS_ORIGINS`, `JWT_SECRET`, `SMTP_*`. |
| Portal | Vercel | Proyecto Vite desde `frontend-react/`; variable `VITE_API_URL`. |

## Limitaciones

Proyecto academico. Ya resueltas de la version original: JWT con limite de intentos de login, recuperacion de clave por correo, edicion y borrado de notas, cupos restantes visibles en el carrito, CORS configurable, PDFs en memoria, paginacion de catalogos y CI en GitHub Actions. Pendiente por diseno o despliegue: HTTPS (llega con Render/Vercel), archivos de tareas en disco local y sesion solo en memoria. Detalle punto por punto en [`docs/limitaciones.md`](docs/limitaciones.md).

## Documentacion

| Documento | Contenido |
|---|---|
| [`docs/instalacion.md`](docs/instalacion.md) | Instalacion en Windows, paso a paso, con migraciones y scripts. |
| [`docs/api.md`](docs/api.md) | Contrato completo de la API: metodo, ruta, rol, respuesta y errores. |
| [`docs/frontend.md`](docs/frontend.md) | Que ve cada rol en cada pantalla del portal. |
| [`docs/reglas_negocio.md`](docs/reglas_negocio.md) | Cada regla con el archivo y la funcion que la valida. |
| [`docs/pruebas.md`](docs/pruebas.md) | Indice de las suites de pruebas y su resultado documentado. |
| [`docs/limitaciones.md`](docs/limitaciones.md) | Lo que el sistema no hace, segun codigo y documentacion. |

## Equipo

- Santiago Patino Rios
- Jairo Enrique Arboleda Trujillo
