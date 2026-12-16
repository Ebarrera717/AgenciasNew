# Aislamiento del activador de licencias

La pantalla de renovación, la de activación y la consola comparten la selección de destino de `scripts/license-store.js`. El activador muestra el motor y la base antes de escribir. Para comprobar la conexión y consultar los parámetros sin modificarlos, ejecutar `ActivarLicencia.bat --check` o `node scripts/activar-licencia.js --check`.

## Configuración

- Seleccionar `DATABASE_PROVIDER=postgresql` con `DATABASE_URL_POSTGRES`, o `DATABASE_PROVIDER=sqlserver` con `DATABASE_URL_SQLSERVER`. Las dos URL específicas pueden coexistir.
- Si se usa `DATABASE_URL`, debe coincidir en motor, servidor, puerto, instancia y base con la URL específica seleccionada. Puede utilizarse sola cuando identifica el motor sin ambigüedad.
- La aplicación utiliza las variables del proceso. La consola lee el archivo `.env` de su instalación si el proceso no proporcionó ninguna variable de conexión. Reiniciar el proceso web al cambiar la configuración y recargar la pantalla de licencias.
- El nombre de la base se comprueba con `current_database()` o `DB_NAME()` dentro de la transacción. Los cuatro parámetros se escriben, se vuelven a leer y se confirman juntos.
- Los consumidores de `POST /api/config/license` deben enviar `destinationId` con el valor de `destination.id` de la consulta GET previa. El identificador permite detectar cambios de destino. La conexión se determina exclusivamente en el servidor. El HTTP 409 por cambio de destino exige volver a consultar el estado.

## Validación

Para las pruebas sin conexión usar `node scripts/test-license-isolation.cjs`. Para integración definir `QA_POSTGRES_DB` y `QA_SQLSERVER_DB` con nombres de bases de ensayo existentes y ejecutar `node scripts/test-license-isolation.cjs --integration`. El destino SQL Server configurado debe coincidir con el nombre indicado. El de PostgreSQL usa el servidor configurado y la base explícita de ensayo.

La prueba alterna PostgreSQL, SQL Server y PostgreSQL en el mismo proceso. Comprueba el número de conexiones, el rechazo de destinos cambiados y la lectura de los cuatro valores antes de forzar una reversión. Compara las huellas de los parámetros en ambas bases después de cada prueba. Los identificadores internos de auditoría pueden avanzar.

El 15 de diciembre de 2026 se validaron `korex_reservas_qa_615z` y `Korex_Pruebas`. La consola de distribución también pasó la comprobación de solo lectura en ambas.
