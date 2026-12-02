# Frontend — Portal React + TypeScript

Portal web del sistema de matricula UCC. React 19, TypeScript 5, Vite.

```powershell
npm install
npm run dev        # desarrollo en http://localhost:5174
npx tsc --noEmit   # chequeo de tipos (lo mismo que corre el CI)
npm run build      # build de produccion
```

Apunta a la API en `http://localhost:8000` (`src/api/client.ts`).

## Estructura por carpeta

```
src/
├── api/                  # Capa de datos
│   ├── client.ts         #   fetch tipado: JWT Bearer (+ respaldo X-Clave), errores ApiError, descargas
│   └── types.ts          #   Interfaces de todos los contratos de la API
├── components/           # Componentes transversales
│   ├── Login.tsx         #   Login con boton ver/ocultar clave
│   ├── CambioClave.tsx   #   Cambio obligatorio al primer ingreso (clave temporal)
│   ├── RecoverPassword.tsx  # Recuperacion en 3 pasos (pedir codigo, verificar, nueva clave)
│   ├── BloqueHorario.tsx #   Selector visual de horario (dias, horas, atajos, barra)
│   ├── AsistenteIA.tsx   #   Chat flotante con IA (contexto del rol que pregunta)
│   └── ChatMensajes.tsx  #   Chat flotante estudiante-profesor estilo mensajeria
├── views/
│   ├── Resumen.tsx       #   Panel inicial comun; rolean interno (grafico de matriculas en admin)
│   ├── estudiante/       #   Una vista por archivo:
│   │   ├── Matricular.tsx     # Tablero por semestres + vista lista, carrito, Mi matricula del periodo
│   │   ├── Horario.tsx        # Horario semanal con un bloque de color por materia
│   │   ├── Registro.tsx      # Registro academico por periodo con promedios
│   │   ├── MisNotas.tsx      # Notas por materia y periodo, con actividades calificadas
│   │   └── MisTareas.tsx     # Tareas con filtro, subida de entregas y descarga de apoyos
│   ├── profesor/
│   │   ├── IngresarNotas.tsx     # Calificar con sugerencias calculadas, actualizar y borrar
│   │   ├── TareasProfesor.tsx    # Crear tareas, ver entregas, calificar
│   │   └── ReportesProfesor.tsx # PDFs de sus estudiantes
│   └── admin/
│       ├── CatalogoAdmin.tsx  # 6 catalogos: busqueda, filtro por facultad, CRUD y paginacion
│       ├── PlanPrograma.tsx   # Plan de estudios por semestre: agregar, mover, obligatoria/electiva
│       └── CuentasAdmin.tsx   # Cuentas con clave temporal y restablecimiento
├── styles/global.css     # Design system completo (ver abajo)
└── App.tsx               # Rutas por rol, sidebar y tema claro/oscuro
```

## Design system

Todo vive en `src/styles/global.css` con variables CSS:

- **Tema oscuro** por defecto (`:root`): fondo `#0a0e13`, acento teal `#00d4aa`, tipografia Inter, glassmorphism sutil.
- **Tema claro**: `body.tema-claro` redefine las mismas variables; el boton de la cabecera lo alterna (estado solo en memoria).
- **Responsive** en tres cortes: `1100px` (sidebar compacto), `768px` (menu como barra superior deslizable), `480px` (una columna).

## Como consume la API

- `client.ts` guarda la sesion **solo en memoria** (nada en `localStorage` ni cookies, decision de seguridad).
- Cada peticion autenticada envia `Authorization: Bearer <token>`.
- Los errores del backend (409/422 con `detail`) se muestran tal cual en banners inline.
- Las descargas (PDFs y entregas) usan `downloadArchivo` con blob y credenciales.
