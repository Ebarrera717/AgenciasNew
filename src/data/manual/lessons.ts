import type { ManualProcedure } from './modules'

type Lesson = { example: [string,string,string]; faq: [string,string][] }
const cases:Record<string,Lesson> = {
 'PRE-02':{
 example:['Una solicitud ya registrada incluye un aviso sobre asistencia en el aeropuerto.','Localiza su consecutivo en Pre-Cotizaciones, abre la opción de cotizar y revisa el aviso antes de agregar el vuelo. Selecciona al cliente registrado y guarda la propuesta.','Comprueba en Cotizaciones que el consecutivo corresponde a la solicitud y que se incluyó el servicio solicitado.'],
 faq:[['¿Debo volver a crear la solicitud?','Busca el consecutivo en ambos listados antes de iniciar otro registro. Si la propuesta ya existe, trabaja sobre ella.']]},
 'COT-01':{
 example:['Un cliente llama para revisar una propuesta, pero solo recuerda el apellido del viajero.','Abre el historial de Cotizaciones, escribe el apellido en Pasajero y pulsa Buscar. Acota las fechas si aparecen varias coincidencias.','Compara el localizador, cliente y fechas del viaje antes de abrir la propuesta.'],
 faq:[['¿Cómo encuentro una cotización anterior?','Comprueba primero el período aplicado. Si conoces la referencia, limpia los otros filtros y busca por ese dato.']]},
 'FAC-02':{
 example:['Recibes un archivo de dos servicios para importar.','Consulta primero si ya existen los tiquetes. Utiliza el formato que ofrece la pantalla de importación y verifica las fechas, los documentos y los importes. Carga el archivo y revisa las validaciones.','Contrasta los registros aceptados con el historial. Corrige los rechazados sin volver a incluir los ya procesados.'],
 faq:[['¿Qué hago si una fila ya estaba facturada?','Verifica el tiquete en el historial y excluye esa fila de la nueva carga.']]},
 'TRC-02':{
 example:['Al guardar una factura aparece un código de seguimiento.','Copia el código y abre Trazabilidad y Diagnóstico. Busca la sesión y revisa la secuencia de acciones hasta encontrar el primer error.','Confirma la hora y el módulo. Comparte con soporte el código y el mensaje, sin incluir claves ni datos de pasajeros.'],
 faq:[['¿Qué hago si no tengo el código?','Anota la hora aproximada y la opción que estabas utilizando. Filtra por módulo y estado para localizar la sesión.']]},
 'TRC-01':{
 example:['Soporte solicita más detalle sobre un problema que se repite al abrir un informe.','Anota el nivel actual y, si tienes permiso, selecciona el nivel solicitado. Reproduce la consulta una vez y localiza su sesión de diagnóstico.','Recupera el nivel anterior al finalizar y confirma que quedó seleccionado.'],
 faq:[['¿Necesito dejar activo el diagnóstico profundo?','Úsalo durante la investigación acordada con soporte. Al terminar, restaura el nivel habitual.']]},
 'EJE-01':{
 example:['Necesitas consultar un listado mensual con una opción de lectura ya autorizada.','Elige la consulta guardada, verifica el período y la sucursal y ejecútala. Revisa los encabezados antes de exportar.','Compara el período y el número de registros con la vista en pantalla.'],
 faq:[['¿Qué hago si no conozco la finalidad de una ejecución?','No la ejecutes. Pide al administrador que confirme su alcance y los parámetros necesarios.']]},
 'MAE-04':{
 example:['Una empresa solicita su primera factura. Tienes su identificación, razón social y correo.','En Clientes busca primero el documento. Si no existe, pulsa Nuevo Cliente, completa los datos y revisa la cuenta por cobrar y el plazo de crédito con el responsable. Confirma el registro.','Busca otra vez el documento y comprueba que aparece una sola ficha activa con la razón social correcta.'],
 faq:[['¿Y si el documento ya aparece con otro nombre?','Revisa la identificación y los soportes antes de editarlo. Evita crear un segundo cliente para el mismo documento.']]},
 'MAE-07':{
 example:['Quieres ofrecer un traslado de aeropuerto como servicio independiente.','Busca el servicio por nombre y código. Si no existe, abre Nuevo Producto y define código, tipo, descripción y precio. Revisa si requiere proveedor y los cargos aplicables antes de guardar.','Abre una cotización de prueba, selecciona el traslado y compara el precio y los cargos con los aprobados.'],
 faq:[['¿Por qué pide un proveedor?','Consulta la opción Exige proveedor del producto y selecciona el prestador que corresponda. No cambies la regla solo para terminar una venta.']]},
 'MAE-10':{
 example:['Debes comprobar un concepto de IVA del 19 % sobre una tarifa de $52.800.','Busca IVA en Cargos e Impuestos. Verifica que la operación sea porcentaje, el valor sea 19 y la base corresponda a la tarifa prevista en el ejemplo.','El cálculo da $10.032. Si el resultado difiere, revisa la base, la operación y los productos asociados.'],
 faq:[['¿Por qué aparece un valor fijo?','Revisa si el concepto está configurado como importe o como porcentaje antes de modificarlo.']]},
 'MAE-23':{
 example:['Necesitas confirmar qué sistema contable utiliza la agencia.','Abre Parámetros, escribe SISTEMA_CONTABLE en la búsqueda y consulta el valor sin editarlo.','Si aparece KOREX_CONTABILIDAD, revisa en Contabilidad la modalidad de envío y la empresa seleccionada antes de procesar facturas.'],
 faq:[['¿Debo cambiar el valor si no veo la opción de Contabilidad?','Consulta primero los permisos del usuario y los módulos activos. Cambiar el destino puede afectar las siguientes ventas.']]},
 'GUI-01': {
 example:['Necesitas facturar dos reservas y ya comenzaste a llenar la factura.','Pulsa ¿Cómo utilizar esta pantalla? En la pestaña del manual vuelve al índice, escribe «pasajeros» y elige Facturar reservas de varios pasajeros. Amplía la captura y compara los controles con tu factura.','Vuelve a la pestaña original. La factura conserva tus datos. Marcar pasos en el manual no guarda ni modifica documentos.'],
 faq:[['¿Cómo encuentro un botón si no sé en qué módulo está?', 'Escribe una palabra del botón en el buscador. Prueba también con el nombre de la tarea, como «reenviar».'],['¿Por qué no veo una opción de la imagen?', 'Las imágenes usan datos de demostración. Comprueba tu módulo, tus permisos y el estado del documento.'],['¿Cómo quito los números de una captura?', 'Pulsa Ocultar marcas. Puedes volver a activarlas o pulsar Ampliar para ver el detalle.']]},
 'PRE-01':{
 example:['Dos personas solicitan un viaje a Cali del 10 al 12 de agosto. Una necesita asistencia al embarcar.','En Pre-Cotizaciones elige Nueva Pre-Cotización, selecciona la sucursal y el cliente, introduce las fechas y la ruta y escribe la solicitud de asistencia en el aviso. Pulsa Crear Pre-Cotización.','Anota el consecutivo y localiza la solicitud en el listado. Al preparar la cotización comprueba que aparezca el aviso.'],
 faq:[['¿Qué hago si el cliente todavía no está registrado?','Digita su nombre en la solicitud. Antes de continuar con la venta, selecciona el registro correspondiente.'],['¿Cómo evito duplicar la solicitud?','Antes de crear otra, busca por cliente o consecutivo y revisa el estado de la anterior.']]},
 'COT-02':{
 example:['Una familia solicita dos noches de alojamiento a $180.000 por noche sin recargos.','Crea la cotización en COP, elige cliente y sucursal, agrega el hotel y el proveedor. Revisa fechas, cantidad de noches y precio unitario. Guarda la propuesta.','El servicio debe sumar $360.000. Busca el consecutivo en el historial y comprueba el importe antes de compartirlo.'],
 faq:[['¿Por qué difiere el total?','Comprueba las fechas, la cantidad, la moneda, la tasa y los cargos incluidos. Evita multiplicar dos veces las noches.'],['¿Puedo partir de una solicitud existente?','Abre la pre-cotización y continúa desde ella para mantener el consecutivo y los avisos.']]},
 'FAC-03':{
 example:['Ana y Luis viajan con documentos distintos. Sus reservas VIAJE01 y VIAJE02 cuestan $100.000 y $300.000. La empresa cliente pagará ambas.','Busca VIAJE, marca los dos servicios, compara documentos y confirma la inclusión de pasajeros diferentes. Prepara la factura. Si la agencia cobra $52.800 de tarifa por tiquete y $10.032 de IVA por tarifa, verifica las dos líneas adicionales antes de guardar.','Los tiquetes suman $400.000. Las tarifas suman $105.600 y el IVA $20.064. El total del ejemplo es $525.664. Busca ambos localizadores en Facturada.'],
 faq:[['¿Por qué no se habilita Preparar factura?','Verifica si hay servicios pendientes y documentos completos. Si son pasajeros distintos, comprueba sus datos y marca la confirmación.'],['¿Qué hago si un documento tiene dos nombres?','Corrige la identificación en el origen y vuelve a consultar. No confirmes la mezcla para intentar omitir el aviso.'],['¿Por qué veo un saldo de cero?','Por facturar indica solo lo que queda pendiente. Consulta el importe emitido en Facturación.']]},
 'FAC-01':{
 example:['Un cliente compra dos servicios de $150.000 cada uno, sin cargos adicionales.','Abre Nueva Factura, selecciona cliente y sucursal, elige el producto y el proveedor e indica cantidad 2 y precio unitario $150.000. Comprueba la moneda y guarda.','Busca el número en el historial y verifica que figure una sola factura por $300.000.'],
 faq:[['¿Se perdió la venta si la pantalla no respondió?','Busca primero en el historial por cliente o número. No vuelvas a guardar sin comprobarlo.'],['¿Guardar también confirma el comprobante?','Depende de la modalidad. Revisa el estado y el número definitivo en Contabilidad.']]},
 'CON-01':{
 example:['La factura FAC-1001 reúne dos tiquetes y dos tarifas con IVA. La plantilla exige confirmación individual.','En Ver asiento comprueba el débito de cartera por $525.664. Contrasta los créditos de tiquetes por $400.000, tarifas por $105.600 e IVA por $20.064. Revisa empresa, tercero y tipo, y confirma solo si coinciden.','Ambas columnas suman $525.664. Tras la respuesta, verifica Contabilizado y anota el número definitivo de KOREX.'],
 faq:[['¿Recibido significa que ya se contabilizó?','No. Consulta el estado en KOREX y espera el número definitivo.'],['¿Qué hago si el asiento no cuadra?','Revisa cantidades, tarifas e impuestos en la factura. No ajustes una cuenta para ocultar una diferencia de importe.']]},
 'CON-02':{
 example:['FAC-1002 indica que falta la cuenta del IVA.','Abre Ver asiento y en la línea IVA consulta el plan de cuentas. Selecciona el auxiliar aprobado. Pulsa Validar y guardar y revisa los totales. Si el estado lo permite, pulsa Validar y reenviar una sola vez.','Comprueba el historial y el número del comprobante. Si queda por conciliar, consulta su estado antes de repetir la operación.'],
 faq:[['¿Cómo corrijo las facturas siguientes?','Modifica la plantilla con autorización. Una corrección individual afecta solo al asiento actual.'],['¿Por qué no aparece Reenviar?','Comprueba los permisos y el estado. Un envío con resultado incierto requiere consultar primero el destino.']]},
 'CON-03':{
 example:['La agencia quiere revisar las ventas antes de enviarlas a contabilidad.','Elige Confirmar antes de enviar, indica la empresa y busca el tipo de comprobante. Selecciona cartera y define las cuentas de tiquetes, tarifas e IVA según la plantilla aprobada. Guarda la configuración.','En la siguiente factura asignada a KOREX, abre el asiento y confirma las cuentas antes de autorizar el envío.'],
 faq:[['¿Puedo copiar las cuentas de las imágenes?','Son ilustrativas. Selecciona auxiliares vigentes de la empresa que te indique el responsable contable.'],['¿Qué hace Aplicar plantilla?','Reemplaza los ajustes individuales por la configuración actual. Revisa antes de aceptar.']]},
 'COM-01':{
 example:['El asesor tiene dos ventas y la regla permite liquidar solo las pagadas. Una está pendiente de cobro.','Filtra por período y vendedor. Revisa el estado de pago, marca la factura pagada y abre Liquidar con Valor. Verifica base, porcentaje y beneficiario antes de confirmar.','Comprueba en el historial que la venta pendiente no esté incluida en la liquidación.'],
 faq:[['¿Por qué no aparece una factura?','Revisa las fechas, el vendedor y la política de cartera.'],['¿Puedo liquidar en cero?','Solo con la autorización correspondiente. Revisa el motivo antes de confirmar.']]},
 'REP-01':{
 example:['Necesitas comparar las ventas de dos sucursales en un mes.','Selecciona el informe de ventas disponible, aplica el período y la sucursal y consulta los datos. Repite con la segunda sucursal usando las mismas fechas y moneda.','Contrasta cada total con el historial filtrado por la misma sucursal y período.'],
 faq:[['¿Por qué el reporte está vacío?','Amplía las fechas y retira un filtro cada vez. Comprueba también la sucursal asignada.']]},
 'MAE-30':{
 example:['La agencia aprobó una tarifa de ida y vuelta de $52.800.','En Tarifa Admin revisa el importe de ida y vuelta y el producto asociado. Si debes modificarlo, guarda los cambios con autorización. Prepara una venta de prueba de dos tiquetes.','Confirma dos tarifas por un total de $105.600 antes de impuestos. Si aplica un 19 % sobre ambas, el IVA será $20.064.'],
 faq:[['¿Qué reviso si la tarifa no aparece?','Comprueba el producto del tiquete, el producto de tarifa y la configuración de generación automática.']]},
 'MAE-31':{
 example:['Se quiere agregar un servicio solo a las ventas de una sucursal.','Define el producto de origen, el producto adicional y la sucursal. Simula una venta que cumpla la condición y otra de una sucursal diferente.','El servicio adicional debe aparecer únicamente en la primera simulación. Guarda la regla solo después de comprobar ambos casos.'],
 faq:[['¿Por qué se repite un servicio?','Revisa si dos reglas activas coinciden con la misma operación y si el producto ya se incorpora por otra configuración.']]},
  'LIC-01': {
    example: [
      'El contrato de Agencia Demo vence el 30 de junio y se necesita un certificado para esa fecha.',
      'En la herramienta del proveedor, compara el nombre, el NIT y el año del contrato con la solicitud. Genera el certificado solo después de confirmar los tres datos.',
      'Comprueba que la vigencia corresponde al 30 de junio del año contratado. Entrega el certificado únicamente al contacto autorizado.',
    ],
    faq: [['¿Qué hago si el NIT no coincide?', 'Detén la emisión y pide al responsable del contrato que confirme el NIT de la agencia.']],
  },
  'LIC-02': {
    example: [
      'La licencia de Agencia Demo está por vencer. Hay una base de pruebas y otra de producción.',
      'En la pantalla de licencia confirma agencia, motor y base de destino. Si corresponden a la solicitud, introduce la clave entregada por el proveedor y confirma la activación.',
      'Vuelve a consultar el estado. Debe aparecer activa con la fecha contratada. Si el destino difiere, detente antes de aplicar la clave.',
    ],
    faq: [['¿Cómo evito activar la licencia en otra base?', 'Comprueba el nombre de la agencia y la base de destino antes de cargar el certificado. Si alguno difiere, cancela la operación.']],
  },
  'MAE-24': {
    example: [
      'Un cliente cambió de dirección ayer entre las 10 y las 11 de la mañana.',
      'Abre Logs del Sistema y localiza las entradas de ese intervalo. Busca el identificador del cliente y revisa la acción y el usuario que figuran en el registro.',
      'Distingue la modificación de las consultas. Conserva la fecha y el identificador del evento sin copiar datos personales.',
    ],
    faq: [['¿Cómo identifico quién modificó un registro?', 'Acota la búsqueda por fecha y hora. Compara el usuario, el registro y los valores anteriores y nuevos de cada cambio.']],
  },
  'MAE-25': {
    example: [
      'Una oficina de pruebas necesita ver Reservas en el menú.',
      'En Módulos del Sitio localiza Reservas, anota su estado y actívalo si está autorizado. Abre una sesión con un perfil que tenga acceso.',
      'Comprueba que Reservas aparece y se abre. Si falta, revisa los permisos del perfil antes de cambiar otros módulos.',
    ],
    faq: [['¿Por qué el módulo activo sigue sin aparecer?', 'Revisa los permisos del perfil y vuelve a iniciar sesión con el usuario afectado.']],
  },
  'MAE-26': {
    example: [
      'Una auxiliar debe consultar cotizaciones sin poder anularlas.',
      'En Roles y Permisos crea un rol de consulta en pruebas. Habilita la lectura de Cotizaciones y deja desactivada la anulación. Asigna el rol a una cuenta de prueba.',
      'Abre una nueva sesión con esa cuenta. Comprueba que puede consultar una cotización y que la acción de anular no está disponible.',
    ],
    faq: [['¿Cómo compruebo que un rol es de solo consulta?', 'Usa una cuenta de prueba con ese rol. Confirma que puede consultar documentos y que no puede modificarlos ni anularlos.']],
  },
  'MAE-27': {
    example: [
      'La oficina recibe una resolución de prueba con prefijo DEM y rango del 1001 al 1500.',
      'En Resoluciones elige el tipo de documento. Copia el número, el prefijo, la vigencia y los límites del soporte de prueba. Comprueba que el rango no se superponga con otro activo.',
      'Vuelve a abrir el registro y verifica ambos extremos del rango y la fecha final. No emitas documentos para probarlo.',
    ],
    faq: [['¿Qué hago si dos resoluciones comparten números?', 'Revisa el tipo de documento, el prefijo, el rango y la vigencia. Si coinciden, consulta al responsable de facturación antes de emitir.']],
  },
  'MAE-28': {
    example: [
      'El último documento de prueba de la serie CT es CT-0087.',
      'En Consecutivos identifica el tipo de transacción y la serie. Compara el último número usado con el historial. Distingue si el campo solicita el último utilizado o el siguiente disponible.',
      'La secuencia esperada continúa con CT-0088. Si ese número ya existe, detén el ajuste y revisa la serie antes de guardar.',
    ],
    faq: [['¿Puedo retroceder la numeración para llenar un salto?', 'Primero revisa el historial de la serie, incluidos los documentos anulados. Reutilizar un número puede generar duplicados.']],
  },
  'MAE-29': {
    example: [
      'El área contable quiere identificar la ruta y el localizador en una descripción.',
      'En Parámetros revisa la configuración de textos. Para el ejemplo selecciona primero la ruta y después el localizador, con un guion como separador. Simula el resultado con BOG–MDE y ABC123.',
      'El texto esperado es «BOG–MDE - ABC123». Comprueba el orden y que la descripción no incluya datos personales. No hace falta exportar.',
    ],
    faq: [['¿Cómo compruebo el orden de los datos en la descripción?', 'Usa una ruta y un localizador conocidos. Compara el texto esperado con el orden y el separador configurados antes de exportar.']],
  },
  'SQL-01': {
    example: [
      'Una sede nueva necesita una instalación aislada denominada AgenciaDemo_QA.',
      'Restaura el respaldo aprobado en una base nueva con ese nombre. Verifica las rutas de archivos y los permisos de la cuenta del aplicativo antes de configurar la conexión.',
      'Inicia sesión y comprueba que el motor sea SQL Server, la base sea AgenciaDemo_QA y el catálogo de productos abra sin errores.',
    ],
    faq: [['¿Cómo sé si abrí la base de pruebas?', 'Verifica el nombre de la base y de la sede con el administrador antes de registrar movimientos.']],
  },
  'SQL-02': {
    example: [
      'En el mes de muestra hay 120 facturas de PostgreSQL por $18.400.000.',
      'Registra el período y los estados incluidos. Migra a una base vacía de pruebas en SQL Server y consulta el mismo período con idénticos filtros.',
      'Deben coincidir las 120 facturas y los $18.400.000. Si falta una, compara los consecutivos antes de autorizar el cambio de motor.',
    ],
    faq: [['¿Qué comparo después de migrar las facturas?', 'Usa el mismo período y los mismos estados en ambas bases. Compara cantidades, importes y consecutivos antes de aprobar la migración.']],
  },
  'SQL-03': {
    example: [
      'Una actualización agrega campos contables a Productos.',
      'Guarda un respaldo y aplica el paquete aprobado en una copia de pruebas. Revisa el registro, abre Productos y ejecuta de nuevo el mismo paquete en esa copia.',
      'Verifica que no se repitan columnas, no cambie la cantidad de productos y ambas ejecuciones terminen sin errores.',
    ],
    faq: [['¿Qué hago si falla la actualización?', 'Conserva el registro del error y comunica la versión y el paso fallido al administrador antes de volver a ejecutar el paquete.']],
  },
  'VAR-01': {
    example: [
      'El código AREAT identifica un área en el catálogo suministrado por el cliente.',
      'Busca AREAT en Variables y compara su descripción y maestro con una copia autorizada del catálogo de referencia. Anota cualquier segunda coincidencia.',
      'Debe existir una sola correspondencia válida para el maestro elegido. Si hay dos, pide aclaración antes de exportar. Esta revisión no requiere conexión externa.',
    ],
    faq: [['¿Qué hago si el código tiene otro significado en mi agencia?', 'Contrasta el código y su descripción con el catálogo vigente del cliente antes de asociarlo.']],
  },
  'PERF-01': {
    example: [
      'Una consulta de abril tarda en promedio 4,2 segundos en tres intentos.',
      'Registra el motor, la base, los filtros y la cantidad de filas. Revisa Diagnósticos y, después del mantenimiento autorizado, repite tres veces la misma consulta.',
      'Si el promedio baja a 2,8 segundos, ahorras 1,4 segundos por consulta. Comprueba que los resultados sigan siendo los mismos.',
    ],
    faq: [['¿Cómo comparo los tiempos de dos consultas?', 'Repite cada consulta con los mismos filtros y volumen de datos. Compara los promedios de varias mediciones.']],
  },
  'EXEC-01': {
    example: [
      'Tras reiniciar el equipo de pruebas, el aplicativo no abre.',
      'Consulta el estado y la última ejecución de la tarea programada. Genera el informe de diagnóstico. Si el servicio está detenido, solicita al responsable que lo reinicie una sola vez.',
      'Confirma que la tarea esté activa y que la pantalla de acceso cargue. Si falla, conserva el informe y la hora del intento.',
    ],
    faq: [['¿Qué reviso si el sistema no abre después de reiniciar?', 'Pide al administrador que compruebe el servicio y la tarea programada antes de iniciar otra instancia.']],
  },
  'GOV-01': {
    example: [
      'Vas a entregar una actualización a una sede que ya tiene su propia configuración.',
      'Genera el paquete en una carpeta separada. Revisa que no contenga el archivo .env ni copias con credenciales. Instálalo en un entorno de ensayo con parámetros propios.',
      'Al terminar, el motor y la base de ensayo deben seguir siendo los mismos. Si el paquete incluye secretos, descártalo y genera otro.',
    ],
    faq: [['¿Cómo conservo la configuración de la sede?', 'Respalda sus ajustes antes de actualizar y compara la configuración al finalizar. Evita copiar valores de otra oficina.']],
  },
  'SEC-01': {
    example: [
      'La sede quiere proteger las credenciales de una conexión de pruebas.',
      'Con acceso autorizado, resguarda la configuración, comprueba EncriptarClaves y utiliza la herramienta de cifrado del aplicativo sobre el entorno de ensayo.',
      'Abre el catálogo de productos de la base prevista. Confirma que la conexión funciona y que los registros de diagnóstico no exponen contraseñas.',
    ],
    faq: [['¿Puedo enviar una captura del error a soporte?', 'Oculta contraseñas, claves y datos de conexión. Incluye la hora y el mensaje de error sin información privada.']],
  },
  'COT-ATT-01': {
    example: [
      'La cotización COT-104 incluye un itinerario y una propuesta de hotel.',
      'Abre COT-104, entra en Adjuntos y carga los dos PDF de ejemplo. Cuando ambos figuren en la lista, utiliza la descarga en lote.',
      'Abre la descarga y comprueba que contiene los dos documentos correctos, sin archivos de otras cotizaciones.',
    ],
    faq: [['¿Cómo compruebo que descargué todos los adjuntos?', 'Abre el archivo ZIP y compara los nombres y la cantidad de documentos con la lista de la cotización.']],
  },
  'COT-AUD-02': {
    example: [
      'El precio de un paquete pasó de $900.000 a $980.000 después de cambiar el hotel.',
      'Abre el historial de la cotización. Compara el hotel y el total de las versiones 1 y 2. Revisa el usuario y la hora del cambio.',
      'La diferencia debe ser $80.000. Comprueba que la versión actual siga siendo la 2 después de consultar la anterior.',
    ],
    faq: [['¿Cómo averiguo por qué cambió el total?', 'Compara los servicios y precios de dos versiones consecutivas. Revisa quién realizó el cambio y cuándo.']],
  },
  'FAC-EXP-01': {
    example: [
      'La factura F-101 ya aparece procesada y F-102 sigue pendiente.',
      'Localiza ambas en el historial y revisa su estado. Intenta seleccionar la procesada y comprueba la selección de la pendiente sin pulsar el botón de envío.',
      'Solo F-102 debe poder marcarse. Si F-101 sigue disponible, detén el proceso y verifica su estado antes de continuar.',
    ],
    faq: [['¿Por qué no puedo marcar una factura?', 'Revisa si figura como exportada o enviada, o si ya tiene número de Zeus. En caso de discrepancia, consulta a Contabilidad antes de reenviarla.']],
  },
  'FAC-EXP-02': {
    example: [
      'Seleccionaste 23 facturas pendientes. El resumen indica un problema en el segundo lote.',
      'Revisa los tres lotes de 10, 10 y 3 facturas. Compara los documentos del segundo lote en Korex y Zeus antes de repetir el envío.',
      'Si confirmas que se registraron 20 y que solo faltan 3, desmarca la selección anterior y marca únicamente esas 3. Si hay dudas, consulta a Contabilidad.',
    ],
    faq: [['¿Debo reenviar todo si falla un lote?', 'No. Los lotes siguientes pueden haberse procesado. Compara los números de factura en Korex y Zeus y selecciona solo las que sigan pendientes en ambos.']],
  },
  'FAC-EXP-03': {
    example: [
      'Un asesor necesita consultar las facturas de un cliente para la primera semana de mayo.',
      'Desmarca cualquier selección previa. Filtra por cliente y por fechas del 1 al 7 de mayo. Anota cuántas filas coinciden y utiliza la opción de copiar o descargar en Excel.',
      'Comprueba el número de filas y las fechas en el archivo. Limpia los filtros y verifica que reaparezcan los demás clientes.',
    ],
    faq: [['¿Por qué el archivo contiene menos facturas de las esperadas?', 'Si hay facturas marcadas, solo se incluyen las seleccionadas que coinciden con los filtros. Desmarca la selección para descargar todos los resultados filtrados.']],
  },
}

export function lesson(moduleId:string,p:ManualProcedure):Lesson|undefined{
 if(p.example && p.faq)return undefined
 const code=p.code||''
 if(cases[code])return cases[code]
 if(moduleId==='config' && !['MAE-24','MAE-25','MAE-26','MAE-27','MAE-28','MAE-29'].includes(code)){
 const title=p.name.replace(/^Maestro de /,'')
 return { example:[`Necesitas comprobar un registro de ${title} antes de utilizarlo en una operación.`,`Abre Configuración y selecciona ${title}. Busca el código o nombre. Si no aparece entre los activos, revisa los inactivos antes de crear otro registro.`,'Compara el código, el nombre y el estado. Si encuentras dos coincidencias, confirma cuál corresponde antes de continuar.'],
 faq:[['¿Por qué no aparece en otra pantalla?','Comprueba que el registro esté activo y que sea válido para esa operación. Vuelve a abrir la lista después de guardar.'],['¿Qué hago si no puedo editarlo?','Consulta con el administrador los permisos de tu rol antes de crear otro registro.']]}
 }
}

