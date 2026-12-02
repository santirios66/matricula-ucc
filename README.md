# Matricula UCC — Sistema de gestion academica

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-12%2B-336791?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![CI](https://github.com/santirios66/matricula-ucc/actions/workflows/ci.yml/badge.svg)

Sistema de gestion academica para la **Universidad Cooperativa de Colombia, Sede Cali**: una API **FastAPI** con **PostgreSQL**, autenticacion **JWT**, recuperacion de clave por correo y un portal web **React + TypeScript** con tema oscuro, tema claro, diseno responsive y arrastrar y soltar. Proyecto de la asignatura de **Ingenieria de Sistemas**.

Cubre el ciclo completo: catalogos academicos (facultades, programas, materias, profesores, estudiantes, periodos), plan de estudios por semestre con requisitos previos, matricula por carrito con validaciones de negocio (creditos, cupos, cruces de horario), notas por momentos calculadas desde las tareas, entregas con archivos y reportes PDF.

## Indice

1. [Que es](#que-es)
2. [Arquitectura](#arquitectura)
3. [Modelo de datos](#modelo-de-datos)
4. [Estructura del repositorio](#estructura-del-repositorio)
5. [Instalacion rapida](#instalacion-rapida)
6. [Autenticacion](#autenticacion)
7. [Roles y permisos](#roles-y-permisos)
8. [Reglas de negocio](#reglas-de-negocio)
9. [Flujo de matricula](#flujo-de-matricula)
10. [Interfaz](#interfaz)
11. [Pruebas y verificacion](#pruebas-y-verificacion)
12. [Despliegue](#despliegue)
13. [Limitaciones](#limitaciones)
14. [Documentacion](#documentacion)
15. [Equipo](#equipo)

## Que es

Un estudiante se matricula desde un tablero por semestres: arrastra materias al carrito y confirma; la API valida en una sola transaccion que el periodo este abierto, que las materias pertenezcan a su plan, que cumpla los requisitos previos, que queden cupos, que no cruce horarios y que la carga quede entre 6 y 19 creditos, generando un radicado unico. El profesor publica tareas, recibe entregas (PDF, MP4 o WebM hasta 20 MB) y califica; las notas N1/N2/N3 se calculan por momentos desde esas calificaciones o se registran a mano. El administrador gestiona catalogos, planes de estudio y cuentas con claves temporales.

Empezo como ejercicio de escritorio con Excel; evoluciono a API REST y portal React. La version actual es la unica mantenida: el portal HTML original y la app de escritorio fueron retirados del repositorio (queda su historia en git).

## Arquitectura

```mermaid
flowchart LR
    U["Usuario<br/>(navegador)"] --> R["Portal React 19 + TypeScript<br/>Vite · Vercel"]
    R -->|"HTTPS · Authorization: Bearer"| A["API FastAPI<br/>Render"]
    A -->|"psycopg2 · SQL parametrizado"| P[("PostgreSQL<br/>Supabase")]
    A -->|"SMTP (opcional)"| M["Correo de recuperacion"]
    A -->|"PDF en memoria"| R

    subgraph API["backend/app"]
        direction TB
        RT["routers/<br/>endpoints por recurso"] --> SG["security/<br/>JWT · PBKDF2 · roles"]
        RT --> CO["core/<br/>conexion y consultas"]
        RT --> SV["services/<br/>correos · calculo de notas · archivos"]
    end
```

- **API en capas**: `routers/` define los endpoints y valida permisos, `security/` firma y verifica JWT con hash PBKDF2, `core/` concentra la conexion y consultas a PostgreSQL, `services/` agrupa correos con plantilla HTML, calculo de notas por momentos y almacenamiento de archivos.
- **Portal en capas**: `api/` (cliente tipado), `components/` (transversales), `views/estudiante|profesor|admin` (una vista por archivo).
- Todo el SQL usa parametros `%s`; ninguna consulta concatena texto.

## Modelo de datos

14 tablas en PostgreSQL, creadas solo por migraciones idempotentes (`V1` a `V12`):

```mermaid
erDiagram
    FACULTADES ||--o{ PROGRAMAS : "ofrece"
    FACULTADES ||--o{ MATERIAS : "agrupa"
    PROFESORES ||--o{ MATERIAS : "dicta"
    PROGRAMAS ||--o{ ESTUDIANTES : "inscribe"
    PROGRAMAS ||--o{ PLAN_ESTUDIOS : "define"
    MATERIAS ||--o{ PLAN_ESTUDIOS : "aparece en"
    MATERIAS ||--o{ REQUISITOS : "exige"
    ESTUDIANTES ||--o{ MATRICULAS : "matricula"
    MATERIAS ||--o{ MATRICULAS : "se cursa"
    MATRICULAS ||--o| NOTAS : "se evalua"
    MATERIAS ||--o{ TAREAS : "publica"
    TAREAS ||--o{ ENTREGAS : "recibe"
    ESTUDIANTES ||--o{ ENTREGAS : "entrega"
    ESTUDIANTES ||--o{ MATRICULAS_LOTE : "radica"
    USUARIOS ||--o{ ESTUDIANTES : "cuenta de"
    USUARIOS ||--o{ PROFESORES : "cuenta de"

    FACULTADES { string id_facultad PK }
    PROGRAMAS { string id_programa PK }
    MATERIAS { string id_materia PK }
    PROFESORES { string id_profesor PK }
    ESTUDIANTES { string id_estudiante PK }
    PERIODOS { string periodo PK }
    MATRICULAS { string id_matricula PK }
    NOTAS { string id_nota PK }
    TAREAS { string id_tarea PK }
    ENTREGAS { string id_entrega PK }
    USUARIOS { string usuario PK }
```

Reglas destacadas del esquema: `UNIQUE (cedula, id_materia, periodo)` impide repetir materia en un periodo; `CHECK` limitan notas a 0.0-5.0; `plan_estudios` fija el semestre de cada materia en cada programa; `matriculas_lote` guarda el radicado de cada confirmacion.

## Estructura del repositorio

```
MatriculaUniversitaria_v3/
├── backend/                  # API FastAPI (ver backend/README.md)
│   ├── app/
│   │   ├── core/             # conexion a PostgreSQL y consultas reutilizadas
│   │   ├── security/         # hash PBKDF2, JWT y dependencias por rol
│   │   ├── services/         # correos HTML, calculo de notas, archivos
│   │   ├── routers/          # auth, catalogos, matriculas, notas, tareas, pdf
│   │   ├── main.py           # CORS configurable y montaje de routers
│   │   └── crear_admin.py    # cuenta admin con clave temporal
│   ├── migrations/           # V1..V12, en orden, idempotentes
│   ├── scripts/              # planes y requisitos de demo
│   ├── .env.example          # DB_*, SMTP_*, CORS_ORIGINS, JWT_SECRET
│   └── requirements.txt
├── frontend-react/           # Portal web (ver frontend-react/README.md)
│   └── src/
│       ├── api/              # cliente tipado (JWT Bearer) e interfaces
│       ├── components/     # Login, CambioClave, RecoverPassword, BloqueHorario,
│       │                  # AsistenteIA (chat con IA) y ChatMensajes (chat flotante)
│       ├── views/
│       │   ├── estudiante/   # Matricular, Horario, Registro, MisNotas, MisTareas
│       │   ├── profesor/     # IngresarNotas, TareasProfesor, ReportesProfesor
│       │   └── admin/        # CatalogoAdmin, PlanPrograma, CuentasAdmin
│       └── styles/global.css # design system: tema oscuro y claro
├── docs/                     # documentacion (ver docs/README.md)
│   └── images/               # capturas del portal
├── docker-compose.yml        # PostgreSQL + API + React con un comando
└── .github/workflows/ci.yml  # CI: compila backend y tipos del frontend
```

## Instalacion rapida

### Opcion A: Docker (recomendada)

```bash
docker compose up --build
```

Levanta PostgreSQL, la API en `http://localhost:8000` y el portal en `http://localhost:5174`.

### Opcion B: Local

1. PostgreSQL con una base vacia (por ejemplo `Matricula`).
2. Migraciones `backend/migrations/V1..V12` en orden (pgAdmin o psql).
3. Copiar `backend/.env.example` a `backend/.env` y completar `DB_*`.
4. `pip install -r backend/requirements.txt` y `uvicorn app.main:app --reload`.
5. `cd frontend-react && npm install && npm run dev` (portal en el 5174).
6. `cd backend/app && python crear_admin.py` para la cuenta admin inicial.

Guia detallada en [`docs/guias/instalacion.md`](docs/guias/instalacion.md).

## Autenticacion

```mermaid
sequenceDiagram
    participant U as Usuario
    participant R as Portal React
    participant A as API FastAPI

    U->>R: usuario y clave
    R->>A: POST /auth/login
    A->>A: PBKDF2 + bloqueo tras 5 fallos (10 min)
    A-->>R: JWT + rol + debe_cambiar_clave
    R->>A: Authorization: Bearer en cada peticion
    A-->>R: datos segun el rol
```

- **JWT Bearer** como mecanismo principal; `X-Usuario`/`X-Clave` se conserva como respaldo de compatibilidad. La sesion vive solo en memoria (nada en `localStorage` ni cookies).
- Claves temporales de un solo uso: al primer ingreso el portal exige cambiar la clave.
- Recuperacion en 3 pasos por correo (`/auth/recuperar-clave`), para estudiantes y profesores; sin SMTP configurado el codigo se imprime en consola (modo desarrollo).

## Roles y permisos

| Rol | Vistas | Puede |
|---|---|---|
| **Administrador** | Resumen con grafico de matriculas, 6 catalogos con CRUD, Plan de estudios por programa, Cuentas | Crear/editar/eliminar registros, gestionar planes y crear cuentas con claves temporales |
| **Estudiante** | Resumen, Matricular (tablero y lista), Mi horario semanal, Registro academico, Mis notas, Mis tareas, chat flotante con sus profesores, Mis documentos | Armar su carrito, confirmar matricula (hasta que cierre la ventana), editar su matricula antes de que inicie el periodo, subir entregas, descargar PDFs |
| **Profesor** | Ingresar notas (con sugerencias calculadas), Tareas (crear, ver entregas, calificar), Reportes | Calificar solo en sus materias, publicar tareas con archivo de apoyo, calificar sin archivo en quiz/examen |

## Reglas de negocio

Validadas por la API en cada operacion (detalle archivo por archivo en [`docs/sistema/reglas_negocio.md`](docs/sistema/reglas_negocio.md)):

- **Ventana de matricula**: solo con el periodo abierto; antes de iniciar se puede editar, en curso queda en solo lectura.
- **Creditos**: el total del carrito debe quedar entre **6 y 19**.
- **Plan de estudios**: solo materias del programa del estudiante, en su semestre.
- **Requisitos previos**: toda materia exige sus prerequisitos con definitiva >= 3.0; el tablero muestra candados.
- **Cupos**: no se superan los cupos de la materia en el periodo; el portal muestra "Quedan N".
- **Cruce de horario**: dos materias no pueden solaparse el mismo dia; el carrito avisa antes de confirmar.
- **Notas**: entre 0.0 y 5.0, definitiva ponderada y **Aprobado** desde 3.0; las calculadas por momentos conviven con las manuales.

## Flujo de matricula

```mermaid
sequenceDiagram
    participant E as Estudiante (React)
    participant A as API FastAPI
    participant B as PostgreSQL

    E->>A: POST /matriculas/lote { cedula, periodo, materias }
    A->>B: periodo abierto? ya matriculado?
    A->>B: materias del plan? requisitos cumplidos?
    A->>B: cupos disponibles? cruces de horario? creditos 6-19?
    alt Todo valido
        A->>B: INSERT matriculas + radicado (una transaccion)
        A-->>E: 201 con radicado, materias y creditos
    else Algo falla
        A-->>E: 409/422 con el motivo exacto (sin guardar nada)
    end
```

## Interfaz

Tema oscuro por defecto con acento teal, tema claro con un clic, responsive para tablet y celular (el menu se convierte en barra superior deslizable).

| | |
|---|---|
| ![Login](docs/images/login.jpg) | ![Resumen del estudiante](docs/images/resumen-estudiante.jpg) |
| *Login con tema oscuro y boton de ojo* | *Resumen: promedio, materias y tareas* |
| ![Matricular](docs/images/matricular.jpg) | ![Plan de estudios](docs/images/plan-estudios.jpg) |
| *Tablero por semestres con carrito* | *Plan del admin por semestre y tipo* |

## Pruebas y verificacion

- **CI en cada push**: compilacion de todo el backend (`compileall`) y chequeo de tipos del frontend (`tsc --noEmit`) en GitHub Actions.
- Suites de pruebas manuales documentadas en `docs/pruebas/` y verificacion en vivo del portal con los tres roles (`docs/pruebas/pruebas.md`).
- Credenciales demo: admin/rtiossanti8 · estudiante 1001/DemoEst2026 · profesor PR01/DemoProf2026.

## Despliegue (activo)

| Capa | Servicio | URL |
|---|---|---|
| Base de datos | Supabase (PostgreSQL via pooler) | `db.gdnzslogstdbcdtyzsdo.supabase.co` |
| API | Render | https://matricula-ucc.onrender.com |
| Portal | Vercel | https://matricula-ucc-frontend.vercel.app |

Variables documentadas en `backend/.env.example`. El despliegue usa el **connection pooler** de Supabase (IPv4) porque la conexion directa de los proyectos nuevos es solo IPv6. La API gratuita de Render entra en reposo tras inactividad: la primera visita tarda unos segundos en despertarla.

## Limitaciones

Ya resueltas de la version original: JWT con limite de intentos, recuperacion por correo, edicion y borrado de notas, cupos restantes visibles, CORS configurable, PDFs en memoria, paginacion de catalogos y CI. **HTTPS ya activo** en el despliegue (Render y Vercel lo sirven automatico). Pendiente por diseno: archivos de tareas en disco local y sesion solo en memoria. Detalle punto por punto en [`docs/sistema/limitaciones.md`](docs/sistema/limitaciones.md).

## Documentacion

Indice completo en [`docs/README.md`](docs/README.md): instalacion paso a paso, contrato de la API, guia del portal, reglas de negocio con archivo y funcion, suites de pruebas y limitaciones.

| Carpeta | Documento propio |
|---|---|
| `backend/` | [`backend/README.md`](backend/README.md) — arquitectura, endpoints, migraciones y variables |
| `frontend-react/` | [`frontend-react/README.md`](frontend-react/README.md) — estructura por rol, scripts y design system |
| `docs/` | [`docs/README.md`](docs/README.md) — indice de toda la documentacion |

## Equipo

- **Santiago Patino Rios**
- **Jairo Enrique Arboleda Trujillo**

Ingenieria de Sistemas · Universidad Cooperativa de Colombia, Sede Cali
