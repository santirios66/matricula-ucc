# Limitaciones del sistema

Lo que el sistema **no** hace, segun el codigo y la documentacion. Es un proyecto academico: varias de estas decisiones son a proposito y estan aqui para no vender humo.

Estado en la rama `feature/pro`: las limitaciones originales del portal HTML se revisaron una por una; las resueltas se marcan con **Resuelto** y las que siguen se explican.

## Seguridad

- **Tokens y login:** ~~sin JWT~~ **Resuelto.** Login con JWT Bearer (`Authorization: Bearer`), con `X-Usuario`/`X-Clave` como respaldo de compatibilidad. El secreto se configura con `JWT_SECRET` en `backend/.env` (documentado en `.env.example`). **HTTPS: pendiente del despliegue** (Render y Vercel lo sirven por defecto).
- **Limite de intentos:** ~~sin bloqueo por fuerza bruta~~ **Resuelto.** 5 intentos fallidos bloquean el login 10 minutos (HTTP 429). Desde V13 el contador y el bloqueo viven en la tabla `usuarios` y sobreviven reinicios de la API; cambiar o restablecer la clave desbloquea al instante.
- **Credenciales locales:** `backend/.env` guarda la clave de PostgreSQL en texto plano (gitignored). ~~Faltaba `.env.example`~~ **Resuelto:** existe y documenta `DB_*`, `SMTP_*`, `CORS_ORIGINS` y `JWT_SECRET`.
- **Recuperacion de clave:** ~~solo por admin~~ **Resuelto.** Recuperacion en 3 pasos por correo (`/auth/recuperar-clave`) para estudiantes y profesores, con codigo de un solo uso (V11); sin SMTP configurado, el codigo sale en consola (modo desarrollo).
- **CORS:** ~~fijo en localhost:5173~~ **Resuelto.** Los origenes se configuran con `CORS_ORIGINS` en `backend/.env`; por defecto van los portales locales 5173 y 5174, y en despliegue se agregan los dominios sin tocar codigo.

## Notas

- **Edicion y borrado:** ~~no existia PUT/DELETE en /notas/~~ **Resuelto.** `PUT /notas/{id}` edita y `DELETE /notas/{id}` borra una nota manual (el estudiante vuelve a ver la calculada desde tareas). El profesor tiene botones Actualizar y Borrar.
- **Convivencia calculada/manual:** una matricula sin nota a mano muestra N1/N2/N3 calculadas desde tareas; si el profesor registra la nota a mano, esa pasa a ser la definitiva. El campo `calculada: true/false` del GET la distingue. *(Decision documentada.)*
- **Redondeo:** la definitiva se calcula con `round(..., 2)` sobre `NUMERIC(3,2)`. *(Decision documentada.)*

## Matricula

- **Cabecera del lote:** ~~DELETE dejaba la fila de `matriculas_lote` huerfana~~ **Resuelto.** `DELETE /matriculas/{id}` limpia las cabeceras que quedan sin filas.
- **Cupos:** ~~sin aviso de "quedan N"~~ **Resuelto.** `/estudiantes/{cedula}/materias-disponibles` incluye `matriculados` y `cupos_restantes` del periodo abierto; las tarjetas y la lista muestran "Quedan N" o "Sin cupos", y el carrito no deja agregar una materia sin cupos. La disponibilidad sigue calculandose con COUNT (misma regla del POST).
- **Periodos huerfanos:** matriculas cuyo periodo no existe en `periodos` (datos antiguos) no tienen historial consultable. Como en el portal original, el Registro academico los lista pero muestra el aviso de "periodo no configurado" en lugar de datos. *(Calidad de datos de prueba, no un bug.)*
- **Materias fuera del plan en matriculas viejas:** las reglas de plan, requisitos, cupos y cruces aplican al crear o editar; las filas historicas no se auditan hacia atras. *(Decision documentada.)*
- **Radicado solo del lote:** las matriculas creadas con `POST /matriculas/` unitario no generan cabecera ni radicado (`id_lote` es nullable por V9). *(Decision documentada.)*

## Tareas y archivos

- **Archivos en disco local:** apoyos y entregas en `backend/archivos/` (gitignored), sin almacenamiento externo ni antivirus; limite 20 MB por archivo (PDF/MP4/WebM). La carpeta ahora es configurable con `ARCHIVOS_DIR` en `backend/.env`; el salto a S3 queda para produccion.
- ~~**La entrega mas reciente cuenta**~~ **Resuelto.** La vista de entregas del profesor muestra todos los intentos y marca cada fila como **Válida** (la mas reciente, la que cuenta para calificar) o **Anterior**.
- **PDFs en disco:** ~~quedaban como archivos sueltos~~ **Resuelto.** Los reportes se sirven en memoria y el archivo temporal se borra al instante; la descarga llega con nombre limpio (`Recibo_Matricula_{cedula}.pdf`, `Reporte_Notas_{cedula}.pdf`).

## Frontend

- **Framework y automatizacion:** ~~JavaScript puro sin build ni CI~~ **Resuelto.** El portal es React 19 + TypeScript con chequeo de tipos y CI en GitHub Actions que compila el backend, corre los tests unitarios en pytest (hash de claves, JWT, validadores de tareas y almacenamiento) y valida los tipos en cada push.
- **Estado en memoria:** la sesion y los filtros se pierden al recargar. *(Decision de seguridad: nada en `localStorage`/`sessionStorage`/cookies.)*
- **Paginacion de catalogos:** ~~las tablas crecian sin limite~~ **Resuelto.** 20 filas por pagina con controles Anterior/Siguiente, ademas de la busqueda y el filtro por facultad.
- ~~**Mis tareas solo del periodo vigente**~~ **Resuelto.** El endpoint devuelve las tareas de todas las matriculas activas del estudiante (las vigentes primero, las pasadas despues) y el portal trae filtro por periodo con el chip de periodo en cada tarea.
- **Semestre del estudiante manual:** no avanza automaticamente al terminar un periodo. *(Decision documentada.)*

## Legado

- ~~**`escritorio/` no se mantiene:** la app Tkinter original quedaba como referencia~~ **Retirada:** el legado de escritorio y el portal HTML estatico se eliminaron del repositorio (su historia queda en git); la version mantenida es la API FastAPI con el portal React.
- **Mezcla de epocas en `backend/app`:** ~~db_postgres, seguridad y conexion del legado revueltos~~ **Resuelto.** El backend se organizo en `core/` (conexion y consultas), `security/` (hash PBKDF2, JWT, dependencias por rol) y `services/` (correos con plantilla HTML, calculo de notas, almacenamiento); los archivos en la raiz de `app/` son fachadas de una linea para compatibilidad.
