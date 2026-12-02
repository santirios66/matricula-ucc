# Documentacion — Indice

Todo lo documentado del sistema, organizado por tema. La guia del backend esta en [`backend/README.md`](../backend/README.md) y la del portal en [`frontend-react/README.md`](../frontend-react/README.md).

| Documento | Contenido |
|---|---|
| [`instalacion.md`](instalacion.md) | Instalacion en Windows paso a paso: PostgreSQL, migraciones, `.env`, API y portal. |
| [`api.md`](api.md) | Contrato de la API: metodo, ruta, rol, respuesta y errores de cada endpoint. |
| [`base-datos.md`](base-datos.md) | Las 14 tablas con columnas, relaciones, restricciones y migraciones. |
| [`frontend.md`](frontend.md) | Guia del portal React: que ve y que puede hacer cada rol en cada vista. |
| [`reglas_negocio.md`](reglas_negocio.md) | Cada regla de negocio con el archivo y la funcion que la valida. |
| [`pruebas.md`](pruebas.md) | Indice de las suites de pruebas y su resultado documentado. |
| [`limitaciones.md`](limitaciones.md) | Lo que el sistema no hace: lo resuelto marcado y lo que sigue por diseno. |
| [`presentacion.md`](presentacion.md) | Guia de demostracion de 5 minutos para presentar el sistema. |
| [`integracion-ia.md`](integracion-ia.md) | Como funcionaria un chatbot con IA, opciones gratis y pasos para integrarlo despues. |
| `images/` | Capturas del portal usadas en los README. |

## Suites de pruebas historicas

`pruebas_candado_matricula.md`, `pruebas_plan_admin.md`, `pruebas_radicado.md` y `pruebas_requisitos.md` son registros de las sesiones de pruebas ejecutadas sobre el portal original (HTML estatico, ya retirado). Se conservan como historia: las reglas que validan siguen vigentes en la API y estan portadas al portal React.
