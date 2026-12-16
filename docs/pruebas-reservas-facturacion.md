# Verificación de reservas y facturación · 15 de diciembre de 2026

## Guardado real desde Chrome

Se inició sesión con un usuario de prueba en cada motor. La licencia de PostgreSQL en korex_reservas_qa_615z devolvió ACTIVE. La de SQL Server en Korex_Pruebas devolvió WARNING por proximidad al vencimiento, con licencia válida y sin expirar. Las cuatro solicitudes POST a /api/invoices llegaron al controlador real y devolvieron HTTP 200. Se usaron consecutivos manuales de ensayo.

| Acceso y caso | Total COP | PostgreSQL | SQL Server |
| --- | ---: | --- | --- |
| Menú Reservas, dos servicios de Ana QA001, cantidades 1 y 2 | 300.000 | ID 11 | ID 22 |
| Nueva factura, Ana QA001 y Luis QA002 con confirmación | 700.000 | ID 12 | ID 23 |

Se comprobó que Agregar a factura permaneciera inactivo antes de confirmar los pasajeros diferentes. Después de iniciar sesión nuevamente, la búsqueda de facturadas devolvió las cuatro reservas enlazadas por pares. La consulta directa verificó cuatro líneas por motor, su pasajero, el importe, el estado FACTURADO y cero pendientes para el lote.

En copias temporales del servidor de prueba se deshabilitó la llamada al conector de exportación antes de invocarlo. El navegador restringió las solicitudes al servidor local. Las cuatro respuestas devolvieron autoExportResult nulo y los cuatro números de Zeus quedaron vacíos. No se ejecutó el envío a Zeus.

Durante la preparación, el activador leyó el motor del .env del proyecto y sustituyó temporalmente cuatro parámetros en SQL Server. Se recuperaron los valores previos del registro transaccional y se contrastaron la firma, la agencia, el NIT y la fecha original de vencimiento 2026-12-31. La API confirmó la licencia válida después de la restauración. Para PostgreSQL se aisló el directorio de ejecución y se comprobó el motor y el destino antes de activar la licencia temporal de ensayo.

Al finalizar se retiraron las facturas, reservas, pasajeros, cliente y producto de prueba. Se deshabilitaron los usuarios temporales y se restauraron los parámetros previos de PostgreSQL. Permanecen las trazas de auditoría y los avances de identificadores internos.

[Resultados del controlador y de la base](evidencias-reservas/resultados.json) · [Historial PostgreSQL](evidencias-reservas/pg-guardadas.png) · [Historial SQL Server](evidencias-reservas/ms-guardadas.png) · [Confirmación](evidencias-reservas/pg-confirm.png) · [Selección confirmada](evidencias-reservas/ms-different.png)

## Pruebas iniciales con reversión

Se utilizó PostgreSQL en una base nueva con el esquema limpio, las semillas y el procedimiento vigente. SQL Server utilizó Korex_Pruebas. Las pruebas no se conectaron a Zeus para emitir ni exportar documentos. Cada transacción de facturación se revirtió. Los identificadores internos de prueba pueden avanzar.

| Caso | PostgreSQL | SQL Server |
| --- | --- | --- |
| Dos reservas de Ana con documento QA001 | 300.000 COP | 300.000 COP |
| Ana y Luis sin confirmar | Bloqueado | Bloqueado |
| Ana y Luis con documentos distintos y confirmación | 400.000 COP | 400.000 COP |
| Documento QA001 asociado a nombres distintos, incluso con confirmación | Bloqueado | Bloqueado |
| Tarifa principal, impuesto adicional y cantidad de dos unidades | Total correcto | Total correcto |
| Reintento del mismo guardado | Misma factura | Misma factura |
| Total enviado duplicado frente al detalle | Revertido | Revertido |

## Interfaz

Chrome mostró la selección, el conflicto de documento, la confirmación al incluir otro pasajero y el traslado al formulario. En SQL Server se navegó desde el menú y desde Nueva factura. En PostgreSQL la base limpia carecía de licencia para el tablero, por lo que se montaron los componentes de consulta y factura en una página temporal con sus API reales.

Se capturó la solicitud del botón Guardar antes del envío HTTP y se probó con el servicio transaccional y los procedimientos reales. En PostgreSQL se utilizó Prisma para reproducir la versión de los datos leídos en la interfaz. Esta prueba no cubre el envío a servicios externos, la impresión ni la respuesta HTTP de éxito del controlador.

## Regresión

Ejecutar `node scripts/test-booking-rules.cjs` para validar las reglas locales. Para las pruebas de integración, configurar `QA_POSTGRES_DB` y `QA_SQLSERVER_DB` con los nombres de dos bases de ensayo ya migradas. El servidor de PostgreSQL se toma de `DATABASE_URL_POSTGRES` y la conexión SQL Server debe apuntar a la base de pruebas indicada. Ejecutar `node scripts/test-booking-invoices.cjs`.

El script comprueba el nombre de la base antes de insertar datos. Requiere un usuario con permiso de emisión, sucursal, cliente, proveedor, producto y dos conceptos de impuestos. Comprueba pasajeros, importes, disponibilidad y reintento. No utilizar bases productivas.
