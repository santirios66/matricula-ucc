# Portal web (frontend-react/)

Guia del portal **React 19 + TypeScript + Vite**. Arranca con `npm run dev` desde `frontend-react/` y queda en `http://localhost:5174`.

La sesion vive **solo en memoria** (nada en `localStorage` ni cookies, decision de seguridad): al recargar vuelve al login. Cada peticion envia `Authorization: Bearer` con el JWT del login.

## Que ve cada rol

### Estudiante

| Vista | Que puede hacer |
|---|---|
| **Resumen** | Banner con su nombre y promedio, tarjetas con barras (tareas, notas, promedio), materias del periodo con su nota, proxima entrega y acciones rapidas. |
| **Matricular** | Tablero por semestres (arrastrar y soltar al carrito) o vista Lista con casillas. Candados en materias bloqueadas por requisito, aviso de cruces de horario, cupos restantes ("Quedan N"), barra de creditos 6-19 y confirmacion con radicado. El bloque **Mi matricula del periodo** permite quitar, agregar y eliminar la matricula mientras el periodo no haya comenzado; en curso queda en solo lectura. |
| **Mi horario** | Rejilla semanal (Lun a Sab, 6:00 a 22:00) con un bloque de color por materia matriculada; una materia matriculada en varios periodos se pinta una vez. |
| **Registro academico** | Selector de periodo, promedio del semestre y acumulado ponderados por creditos, situacion academica (Normal/En riesgo) y tabla de materias con estado. Periodos con matriculas pero no configurados muestran aviso. |
| **Mis notas** | Filtro por materia y periodo; N1/N2/N3, definitiva y estado; chip "Calculada" cuando viene de tareas; actividades calificadas agrupadas por materia. |
| **Mis tareas** | Filtro por materia y periodo; tarjetas con estado (Entregado/Pendiente/No entrego), subida de archivos (PDF/MP4/WebM hasta 20 MB) con comentario y descarga del archivo de apoyo. |
| **Mis documentos** | Recibo de matricula y boletin de notas en PDF. |

### Profesor

| Vista | Que puede hacer |
|---|---|
| **Resumen** | Tarjetas de tareas publicadas y entregas recibidas de sus materias. |
| **Ingresar notas** | Selector de sus materias; tabla de matriculados con sugerencias calculadas por momento, guardar o actualizar nota y borrar la manual (vuelve la calculada). |
| **Tareas** | Crear tareas (tipo, momento, fecha limite, descripcion), filtro por materia, ver entregas expandibles con calificacion y calificacion directa en quiz/examen. |
| **Reportes** | PDF de notas o recibo de cualquier estudiante matriculado en sus materias. |

### Administrador

| Vista | Que puede hacer |
|---|---|
| **Resumen** | Totales de catalogos y grafico de barras de matriculas por materia del periodo activo. |
| **Catalogos** (6) | Facultades, programas, materias, profesores, estudiantes y periodos: busqueda, filtro por facultad (programas y materias), franja de indicadores relacionados, crear, editar (materias con selector visual de horario) y paginacion de 20 filas. |
| **Plan de estudios** | Desde Programas: materias agrupadas por semestre, cambiar semestre, obligatoria/electiva, quitar y agregar solo materias de la facultad que falten. |
| **Cuentas** | Crear cuentas de estudiante y profesor con clave temporal y restablecer claves. |

## Detalles de interfaz

- **Chat flotante (💬)**: estudiante y profesor conversan entre si y con el admin; buscador de contactos con etiqueta de rol, burbujas propias/ajenas, refresco cada 10 s, borrado de un mensaje (x) o de la conversacion completa (papelera), puntito verde con mensajes nuevos y boton para ampliar. La IA (◈) y el chat nunca se abren a la vez.
- **Asistente IA (◈ Asistente IA)**: responde con el contexto del rol que pregunta; sin `IA_API_KEY` configurada muestra las instrucciones de activacion ([`guias/integracion-ia.md`](../guias/integracion-ia.md)).
- **Tema oscuro** por defecto y **tema claro** desde el boton de la cabecera (mismo design system, estado en memoria).
- **Responsive**: en tablet el menu pasa a barra superior deslizable; en celular todo se apila en una columna.
- **Login**: boton de ojo para ver/ocultar la clave; claves temporales exigen cambio obligatorio antes de entrar; recuperacion en 3 pasos (pedir codigo al correo, escribir el codigo, nueva clave).
- Los errores de la API (409/422/429 con `detail`) se muestran en banners inline con el mensaje exacto del backend.

Estructura de archivos y design system: [`frontend-react/README.md`](../../frontend-react/README.md).
