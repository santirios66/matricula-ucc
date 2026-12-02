# Documentacion — Indice

Todo lo documentado del sistema, organizado por tema. La guia del backend esta en [`backend/README.md`](../backend/README.md) y la del portal en [`frontend-react/README.md`](../frontend-react/README.md).

## Sistema (que es y como funciona)

| Documento | Contenido |
|---|---|
| [`sistema/api.md`](sistema/api.md) | Contrato de la API: metodo, ruta, rol, respuesta y errores de cada endpoint. |
| [`sistema/base-datos.md`](sistema/base-datos.md) | Las 15 tablas con columnas, relaciones, restricciones y migraciones V1-V15. |
| [`sistema/frontend.md`](sistema/frontend.md) | Guia del portal React: que ve y que puede hacer cada rol en cada vista. |
| [`sistema/modelo_datos.md`](sistema/modelo_datos.md) | Modelo de datos en Mermaid. |
| [`sistema/modelo_datos_ER.pdf`](sistema/modelo_datos_ER.pdf) | Diagrama entidad-relacion en PDF. |
| [`sistema/reglas_negocio.md`](sistema/reglas_negocio.md) | Cada regla de negocio con el archivo y la funcion que la valida. |
| [`sistema/limitaciones.md`](sistema/limitaciones.md) | Lo que el sistema no hace: lo resuelto marcado y lo que sigue por diseno. |

## Guias (como usarlo)

| Documento | Contenido |
|---|---|
| [`guias/instalacion.md`](guias/instalacion.md) | Instalacion en Windows paso a paso: PostgreSQL, migraciones, `.env`, API y portal. |
| [`guias/presentacion.md`](guias/presentacion.md) | Guion de demostracion de 5 minutos para presentar el sistema. |
| [`guias/integracion-ia.md`](guias/integracion-ia.md) | Como activar el asistente con IA (Gemini): clave gratuita y pasos. |

## Pruebas (registros historicos)

| Documento | Contenido |
|---|---|
| [`pruebas/pruebas.md`](pruebas/pruebas.md) | Indice de las suites de pruebas y su resultado documentado. |
| `pruebas/pruebas_*.md` | Una suite por regla: candados, cupos, momentos, plan, radicado, requisitos, roles, tareas y ventana de matricula. Fueron ejecutadas sobre el portal original (ya retirado); las reglas que validan siguen vigentes en la API y estan portadas al React. |

## Historial

| Documento | Contenido |
|---|---|
| [`estado_sesion.md`](estado_sesion.md) | Cierre de la sesion de trabajo del 2026-11-18 (rama `feature/tablero-y-filtros`). |
| `images/` | Capturas del portal usadas en los README. |
