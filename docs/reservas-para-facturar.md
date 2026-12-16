# Consulta y facturación de reservas en KOREX

Especificación funcional propuesta · 15 de diciembre de 2026

El facturador podrá consultar las reservas que ya ingresaron a la base de KOREX, seleccionar los servicios pendientes y preparar una factura con sus datos. La emisión seguirá el proceso habitual de Facturas. La carga de archivos y la conexión con los sistemas que envían reservas quedan fuera de este alcance.

## Dos accesos a una misma consulta

| Entrada | Comportamiento propuesto |
| --- | --- |
| Menú del aplicativo → Reservas → Consultar reservas | Abre la consulta completa. **Preparar factura** abre Nueva factura con la selección. Al volver se conservan los filtros. |
| Facturas → Nueva factura → Cargar desde Reserva / GDS | Abre la misma consulta en una ventana sobre la factura. **Agregar a factura** incorpora los servicios y conserva las líneas manuales. Cancelar deja intacto el formulario. |

Se pueden combinar hasta 100 servicios completos de varias reservas con el mismo cliente, sucursal, implant, moneda y tasa. No se divide el valor de un servicio entre pasajeros. La búsqueda por pasajero encuentra reservas y permite revisar todos sus servicios antes de marcarlos.

Para mezclar reservas, cada pasajero debe tener nombre y documento. Se compara por documento, conservando ceros iniciales. Se bloquean documentos repetidos dentro del servicio, nombres distintos para un mismo documento y el mismo tiquete repetido para el mismo pasajero. Si las listas difieren, se requiere confirmar expresamente la inclusión de pasajeros diferentes. La selección se mantiene entre páginas. Para retirar un servicio, pulsar su etiqueta en el resumen.

## Pantalla de consulta

Al entrar, mostrar las reservas con servicios pendientes, con las más recientes primero. **Actualizar** vuelve a consultar la base conservando los filtros e incluye las nuevas cargas. Si cambió la selección, avisar y pedir que se revise antes de continuar.

| Zona | Contenido y acciones |
| --- | --- |
| Filtros | Fecha de reserva desde y hasta, código o localizador, cliente, pasajero o documento, tiquete, proveedor o aerolínea, sucursal y estado. Buscar, limpiar y actualizar. |
| Resultados | Una fila por reserva con fecha, localizador, cliente, sucursal, moneda, servicios pendientes sobre el total, valor pendiente de facturar, estado y menú **Acciones**. Paginación de 50 filas. |
| Acciones | Ver detalle, preparar factura y consultar facturas vinculadas según estado y permisos. |
| Detalle | Encabezado de la reserva y una fila por servicio con casilla, tipo, proveedor, pasajeros, ruta o destino, fechas, tiquete, cantidad, precio, impuestos, total y estado. Permitir desplegar itinerario, pagos y observaciones. |
| Resumen | Cantidad seleccionada, subtotal, impuestos, total y moneda. **Seleccionar pendientes** incluye solo servicios habilitados de la reserva abierta. |

Mostrar «No hay reservas para estos filtros» cuando la búsqueda sea válida y esté vacía. Si falla la consulta, conservar los criterios y ofrecer **Reintentar**. Restringir tanto la consulta como el guardado a la empresa y sucursales autorizadas. Un usuario con permiso exclusivo de consulta podrá revisar el detalle sin preparar facturas.

## Traslado a Nueva factura

Antes de agregar, mostrar los datos encontrados y señalar lo que falta. El usuario podrá completar los campos obligatorios en la factura sin modificar la reserva original.

| Información de origen | Tratamiento en Facturas |
| --- | --- |
| Cliente | Vincular por identificador, documento o código inequívoco. Si solo hay nombre o varias coincidencias, pedir selección. Mantener separado al pasajero del cliente facturado. |
| Vendedor, sucursal, implant y emisor de tiquetes | Resolver contra los maestros autorizados. Avisar si falta una equivalencia obligatoria. |
| Fecha, localizador y observaciones | Conservar como referencia. Mantener la fecha de emisión definida por Facturas y revisar las notas internas antes de incluirlas en el documento. |
| Moneda y tasa de cambio | Validar moneda y tasa aplicable. Ante diferencias con la factura abierta, detener la incorporación y mostrar ambos valores. |
| Servicio, concepto, proveedor, cantidad, precio y costo | Crear una línea por servicio seleccionado. Mantener el costo como dato interno. Validar concepto y proveedor. |
| Pasajeros, documentos, tiquetes, itinerario, destino, fechas y noches | Asociar al servicio correspondiente. Usar el número real de tiquete cuando esté disponible. |
| Impuestos | Homologar por código y recalcular con las reglas de Facturas. Verificar si el precio ya incluye impuestos para evitar duplicarlos. Mostrar diferencias antes de guardar. |
| Pagos registrados | Mostrarlos como referencia hasta verificar su conciliación. Evitar generar un segundo recaudo. El valor pendiente de facturar es independiente del saldo por cobrar. |

Si la factura abierta ya tiene otro cliente, sucursal incompatible u otra reserva incompatible, explicar el conflicto y conservar el trabajo actual. Permitir regresar a la consulta o iniciar otra factura tras proteger los cambios pendientes.

## Guardado y prevención de duplicados

1. Al seleccionar, conservar los identificadores internos de reserva y servicio. Impedir que el mismo servicio aparezca dos veces en el formulario.
2. Preparar, retirar líneas o cancelar deja los servicios disponibles. Asignar el consecutivo en el flujo habitual de guardado.
3. Al guardar, volver a comprobar permisos, disponibilidad, versión de los datos e importes. Si otro usuario facturó una línea, identificarla, mostrar la factura vinculada si tiene acceso y permitir actualizar la selección.
4. Guardar factura, líneas, vínculos y cambio de estado en una sola transacción. Garantizar un único vínculo activo por servicio en la base. Ante un error, revertir la operación completa. Un reintento tras pérdida de conexión debe recuperar el resultado previo sin duplicarlo.
5. Registrar usuario, fecha, reserva, servicio, factura y línea. Mostrar el número de factura en el detalle. Si se anula, conservar el historial y aplicar la regla de reapertura que apruebe el área de facturación. Hasta definirla, evitar la liberación automática.

| Estado propuesto | Criterio |
| --- | --- |
| Pendiente | Todos los servicios vigentes están sin facturar. |
| Parcialmente facturada | Hay servicios facturados y otros pendientes. |
| Facturada | Todos los servicios vigentes tienen factura activa. Solo consulta. |
| Cancelada o sin servicios vigentes | Solo consulta. Excluir los servicios cancelados de la selección y los totales. |

## Ejemplo de operación

La reserva ficticia **R-1058** contiene un vuelo de $500.000 y un hotel de $300.000 COP, con impuestos incluidos. El usuario selecciona el vuelo y revisa una factura por $500.000. Al guardarla, la reserva aparece como **Parcialmente facturada**, con 1 de 2 servicios pendiente y $300.000 por facturar. Al abrirla desde Nueva factura solo puede seleccionar el hotel. El vuelo muestra el número de la primera factura.

## Punto de partida para desarrollo

La revisión del código identificó componentes reutilizables. Su disponibilidad en cada instalación debe verificarse.

- [Formulario de factura](../src/app/dashboard/invoices/new/invoice-form.tsx) contiene **Cargar desde Reserva / GDS** y la función `handleImportBooking`. Revisar la coincidencia por nombre antes de aceptar un cliente automáticamente.
- [Buscador existente](../src/app/dashboard/invoices/new/SearchBookingModal.tsx) y [API de consulta](../src/app/api/invoices/search-bookings/route.ts) permiten partir de la búsqueda por cliente, pasajero, localizador, tiquete y aerolínea. Compartir filtros, detalle y selección entre la página y la ventana.
- [Consulta PostgreSQL](../SQL/Function/fnReservaBuscarParaFacturar.sql) usa `BookingGDS`, `BookingProductGDS` y sus detalles. Excluye productos marcados como `FACTURADO` y limita el resultado a 50 reservas. Ampliar para consultar histórico, contar servicios, paginar y filtrar por fecha, estado y sucursal.
- **Validación prioritaria del tiquete.** La función usa `BookingProductPassangerGDS.identification` tanto para el documento del pasajero como para `ticketCode` y el filtro de tiquete. Confirmar el campo correcto con una reserva de muestra. Si falta, mostrar «Sin tiquete informado» y evitar copiar el documento como tiquete.
- Verificar el vínculo persistente entre servicio y línea de factura, incluida la atención de reservas históricas. Comprobar la misma funcionalidad en PostgreSQL y SQL Server. La consulta revisada emplea sintaxis de PostgreSQL. Los cambios de datos corresponden a la base propia de KOREX.

## Pruebas de aceptación

| Prueba | Resultado esperado |
| --- | --- |
| Ingresar una reserva nueva y pulsar Actualizar desde ambos accesos | Aparece la misma información sin reiniciar el aplicativo. |
| Consultar más de 50 reservas y cambiar de página | Se puede llegar a todas las coincidencias sin repetir filas con datos estables. |
| Buscar por documento y por un tiquete distinto del documento | Cada filtro encuentra el dato correcto. |
| Agregar un servicio a una factura compatible con líneas manuales | Se conservan las líneas y se recalculan los totales sin duplicar impuestos. |
| Cliente ambiguo, moneda incompatible o dato obligatorio faltante | Se identifica el problema y se impide guardar hasta resolverlo. |
| Facturar el ejemplo R-1058 en dos operaciones | Quedan dos facturas vinculadas y ningún servicio pendiente. |
| Cancelar el formulario o simular un fallo durante el guardado | No quedan servicios marcados por la operación fallida ni vínculos huérfanos. |
| Dos usuarios intentan guardar el mismo servicio | Solo una factura queda vinculada. El segundo usuario recibe una explicación. |
| Consultar otra sucursal sin autorización o intentar facturar con perfil de consulta | El servidor deniega la operación. |

## Activación y verificación

Usar únicamente el script del motor correspondiente en la base interna de KOREX. [PostgreSQL](../SQL/PostgreSQL/ReservasFacturacion.sql) amplía los productos GDS existentes. [SQL Server](../SQL/SqlServer/ReservasFacturacion.sql) también crea las tablas de origen cuando faltan. La consulta utiliza el código de producto GDS como tiquete según la convención del importador. Verificar esta equivalencia con el origen de cada integración. No se utiliza el documento como tiquete.

El módulo hereda los permisos de Facturas y la acción invoices.create. La consulta utiliza la sucursal asignada al usuario, salvo superadministradores. La nueva API consulta tablas directamente, sin depender de la función anterior. La relación se conserva en BookingProductGDS con invoiceId, invoiceProductId, billedBy y billingHash. Los pagos se muestran como referencia. La anulación no libera automáticamente los servicios.
