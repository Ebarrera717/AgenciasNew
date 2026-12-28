import { lesson } from './lessons';

export interface ManualField {
    name: string;
    type: string;
    description: string;
}

export interface ManualStep {
    number: number;
    title: string;
    description: string;
    codeSnippet?: string;
    tip?: string;
    image?: string;
    caption?: string;
}

export interface ManualProcedure {
    code?: string;
    masterCode?: string; // Código de correspondencia con fnMasterList() (ej: 'User', 'Branch', 'Client', etc.)
    name: string;
    summary: string;
    concept: string;
    fields?: ManualField[];
    steps: ManualStep[];
    businessRules?: string[];
    result?: string;
    example?: [string, string, string];
    faq?: [string, string][];
}

export interface ManualModule {
    id: string;
    title: string;
    iconName: string;
    category: string;
    description: string;
    overview: string;
    procedures: ManualProcedure[];
}

const chapters: ManualModule[] = [
    {
        id: 'inicio', title: 'Primeros pasos', iconName: 'BookOpen', category: 'Ayuda',
        description: 'Aprende a orientarte en las pantallas y a volver a tu trabajo.',
        overview: 'El manual se consulta sin cambiar los documentos de la agencia.',
        procedures: [{
            code: 'GUI-01', name: 'Encontrar una guía mientras trabajas',
            summary: 'Abre la ayuda, sigue los pasos y regresa al formulario original.',
            concept: 'Identifica el módulo y la tarea que deseas realizar.',
            steps: [
                {number:1,title:'Abre la ayuda',description:'Pulsa ¿Cómo utilizar esta pantalla? Se abrirá otra pestaña con la guía correspondiente.'},
                {number:2,title:'Busca otra tarea si la necesitas',description:'Pulsa Volver al manual. Escribe una palabra como pasajero o selecciona un módulo del índice.'},
                {number:3,title:'Compara las imágenes con tu pantalla',description:'Lee las indicaciones numeradas, amplía la imagen y marca los pasos a medida que avanzas. Consulta las preguntas frecuentes al final.'},
                {number:4,title:'Vuelve al documento',description:'Cierra la pestaña de ayuda o cambia a la pestaña de la operación. Los pasos marcados se reinician al salir de la guía.'}
            ],
            result:'Puedes seguir consultando el manual mientras completas la operación original.',
        }]
    },
    {
        id: 'prequotations',
        title: 'Gestión de Pre-Cotizaciones y Trazabilidad',
        iconName: 'FilePlus',
        category: 'Operaciones Comerciales',
        description: 'Manual de procedimiento para el registro básico de pre-cotizaciones, avisos destacados para cotización, consecutivo compartido y seguimiento de ciclo de vida.',
        overview: 'El módulo de Pre-Cotizaciones permite capturar solicitudes preliminares con datos básicos (cliente digitado o seleccionado, sucursal, fechas, prestador y observaciones). Comparte el mismo consecutivo numérico con las Cotizaciones y permite realizar el seguimiento completo del ciclo de vida (Pre-Cotización ➔ Cotización ➔ Factura ERP).',
        procedures: [
            {
                code: 'PRE-01',
                name: 'Crear una pre-cotización',
                summary: 'Captura rápida de solicitudes preliminares asignando automáticamente el consecutivo unificado.',
                concept: 'Permite registrar la solicitud de un cliente (nombre digitado libremente o seleccionado), adjuntando datos de encabezado, avisos especiales de atención para el cotizador y fechas estimadas.',
                fields: [
                    { name: 'Sucursal', type: 'Selección Obligatoria', description: 'Sucursal de la agencia responsable de atender la solicitud.' },
                    { name: 'Cliente', type: 'Texto / Selección', description: 'Permite digitar el nombre del cliente libremente o elegir un cliente ya registrado.' },
                    { name: 'Datos de Cotización', type: 'Texto Multilínea', description: 'Instrucciones preliminares que viajarán al encabezado de la cotización.' },
                    { name: 'Aviso para Cotización', type: 'Texto Destacado', description: 'Mensaje de advertencia o recomendación especial que aparecerá de forma prominente en la pantalla del cotizador.' },
                    { name: 'Fecha Inicio / Fin', type: 'Fechas', description: 'Rango de fechas solicitadas para el viaje o servicio.' }
                ],
                businessRules: [
                    'El consecutivo numérico asignado a la pre-cotización se reservará y compartirá exactamente con la cotización que se genere posteriormente.',
                    'Si el cliente fue digitado como texto libre, la validación y selección del cliente en la base de datos se requerirá al convertir la solicitud en Cotización.'
                ],
                steps: [
                    { number: 1, title: 'Ingresar a Pre-Cotizaciones', image: 'prequotations', caption: 'Pulsa Nueva Pre-Cotización en la parte superior.', description: 'Haga clic en la opción "Pre-Cotizaciones" del menú lateral principal.' },
                    { number: 2, title: 'Crear Registro', image: 'solicitud', caption: 'Completa la solicitud antes de crearla.', description: 'Haga clic en "+ Nueva Pre-Cotización", complete la sucursal y los datos del cliente.' },
                    { number: 3, title: 'Guardar Solicitud', description: 'Haga clic en "Crear Pre-Cotización". El sistema asignará el número consecutivo correspondiente.' }
                ]
            },
            {
                code: 'PRE-02',
                name: 'Conversión a Cotización y Respuesta al Aviso',
                summary: 'Transformación de Pre-Cotización a Cotización con transferencia de datos, aviso prominente y respuesta.',
                concept: 'Proceso por el cual el asesor toma la pre-cotización, visualiza el aviso destacado del solicitante, ingresa su respuesta y guarda la cotización manteniendo el consecutivo numérico.',
                fields: [
                    { name: 'Aviso Especial', type: 'Banner de Alerta', description: 'Mensaje de atención cargado de forma prominente en la pantalla de cotización.' },
                    { name: 'Respuesta al Aviso', type: 'Texto', description: 'Aclaración o respuesta digitada por la persona que armó la cotización.' }
                ],
                businessRules: [
                    'Al guardar la cotización, la Pre-Cotización cambiará automáticamente su estado a "COTIZADA" y vinculará el ID de la cotización creada.',
                    'La respuesta digitada quedará registrada en el historial de la pre-cotización para consulta del solicitante original.'
                ],
                steps: [
                    { number: 1, title: 'Seleccionar Pre-Cotización', description: 'En la lista de Pre-Cotizaciones con estado "POR COTIZAR", haga clic en el botón "Convertir".' },
                    { number: 2, title: 'Atender el Aviso', description: 'Lea el banner destacado de aviso especial e ingrese su respuesta aclaratoria.' },
                    { number: 3, title: 'Completar Productos y Guardar', description: 'Adicione los servicios solicitados y guarde la cotización. El estado se actualizará automáticamente a "COTIZADA".' }
                ]
            }
        ]
    },
    {
        id: 'licensing',
        title: 'Licenciamiento y Seguridad por Fecha',
        iconName: 'ShieldCheck',
        category: 'Administración y Seguridad (Exclusivo SUPERADMINISTRADOR)',
        description: 'Manual de funcionamiento del control de expiración por fecha, autenticidad por NIT de empresa y renovación del servicio.',
        overview: 'El módulo de Licenciamiento garantiza que el sistema funcione únicamente dentro de la fecha contratada y en la infraestructura de la agencia autorizada. Utiliza un empaquetado seguro de certificado de licencia con prefijo KOR1 que vincula la razón social, el NIT de la empresa y la fecha de vencimiento.',
        procedures: [
            {
                code: 'LIC-01',
                name: 'Generación de Claves de Licencia (Herramienta Proveedor)',
                summary: 'Emisión de certificados de licencia cifrados para entregar al cliente.',
                concept: 'Cada clave generada constituye un certificado digital que empaqueta los tres datos de validación: Razón Social, NIT del cliente y Fecha de Vencimiento.',
                fields: [
                    { name: 'Nombre / Razón Social', type: 'Texto', description: 'Nombre oficial de la agencia cliente autorizada.' },
                    { name: 'NIT / Cédula', type: 'Texto Alfanumérico', description: 'Identificación tributaria única de la empresa para amarrar la licencia.' },
                    { name: 'Fecha Expiración', type: 'Fecha (Año-Mes-Día)', description: 'Fecha límite exacta en la cual el sistema solicitará renovación.' }
                ],
                businessRules: [
                    'Si el NIT grabado en el certificado no coincide con el NIT registrado en la agencia, el sistema bloqueará la activación por seguridad.',
                    'Modificar manualmente los caracteres del certificado invalidará la licencia.'
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Iniciar el Programa Generador',
                        description: 'En el equipo del proveedor, ejecute GenerarLicencia.bat ubicado en la carpeta principal del sistema.',
                        codeSnippet: 'GenerarLicencia.bat'
                    },
                    {
                        number: 2,
                        title: 'Diligenciar Datos del Contrato',
                        description: 'Escriba el Nombre de la Agencia, el NIT sin puntos ni guiones, y la fecha límite acordada (formato YYYY-MM-DD).'
                    },
                    {
                        number: 3,
                        title: 'Copiar y Entregar el Certificado KOR1',
                        description: 'Copie el texto completo generado con el prefijo KOR1... y entréguelo a la agencia para su activación.'
                    }
                ]
            },
            {
                code: 'LIC-02',
                name: 'Activación y Renovación del Servicio',
                summary: 'Aplicación de la clave de renovación en la pantalla web o mediante ejecutable local.',
                concept: 'Al ingresar un nuevo certificado KOR1, el sistema descifra el contenido, verifica que pertenezca a la empresa y actualiza la fecha de vencimiento sin requerir reiniciar el servidor.',
                fields: [
                    { name: 'Clave de Licencia (Token)', type: 'Texto Largo', description: 'Cadena completa emitida por el soporte técnico que inicia con el prefijo KOR1.' }
                ],
                businessRules: [
                    'Si la fecha expira, la plataforma redirige automáticamente a la pantalla de renovación.',
                    'Al activar con éxito, el sistema desbloquea la navegación de inmediato.'
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Activación desde la Pantalla Web',
                        description: 'Pega la clave KOR1 en el formulario de la pantalla de bloqueo y presione "Activar Nueva Licencia".'
                    },
                    {
                        number: 2,
                        title: 'Activación por Ejecutable de Consola',
                        description: 'En el servidor de la agencia, ejecute ActivarLicencia.bat, pegue la clave y presione Enter.',
                        codeSnippet: 'ActivarLicencia.bat'
                    }
                ]
            }
        ]
    },
    {
        id: 'quotations',
        title: 'Módulo de Cotizaciones',
        iconName: 'FileText',
        category: 'Operaciones Comerciales',
        description: 'Manual descriptivo para el ciclo completo de cotizaciones: creación, liquidación de margen, comisiones e impresión de propuestas.',
        overview: 'El módulo de Cotizaciones gestiona el ciclo comercial completo para agencias de viajes. Permite estructurar cotizaciones de tiquetes aéreos, servicios terrestres, hoteles y paquetes, calculando automáticamente comisiones, impuestos e itinerarios.',
        procedures: [
            {
                code: 'COT-01',
                name: 'Consulta e Historial de Cotizaciones',
                summary: 'Consola principal para buscar, filtrar, editar, duplicar, imprimir, descargar plantillas e importar cotizaciones masivas.',
                concept: 'Muestra el listado de propuestas comerciales de la agencia con filtros por cliente, consecutivo, asesor comercial o estado. Cuenta con descarga directa de la plantilla oficial de importación en Excel y módulo de carga masiva.',
                fields: [
                    { name: 'Buscador General', type: 'Campo Texto', description: 'Filtra en tiempo real por consecutivo, cliente o destino.' },
                    { name: 'Filtro por Estado', type: 'Selector', description: 'Permite acotar por estado (Nuevo, Aprobado, Facturado, Cancelado).' },
                    { name: 'Botón Descargar Plantilla', type: 'Botón Acción', description: 'Descarga instantánea de la plantilla oficial (.xlsx) para estructurar importaciones masivas de cotizaciones con ejemplos y columnas requeridas.' },
                    { name: 'Botón Importar Excel', type: 'Botón Acción', description: 'Despliega el panel de carga de archivos Excel (.xlsx/.xls) para importar cotizaciones masivas hacia Korex.' },
                    { name: 'Botón + Nueva Cotización', type: 'Botón Acción', description: 'Abre el formulario de registro de cotizaciones desde cero.' },
                    { name: 'Acción Editar', type: 'Botón Fila', description: 'Abre el formulario para ajustar precios, productos o pasajeros.' },
                    { name: 'Acción Duplicar', type: 'Botón Fila', description: 'Crea una copia idéntica de la cotización con un consecutivo nuevo.' },
                    { name: 'Acción Imprimir', type: 'Botón Fila', description: 'Genera la propuesta en formato PDF o Excel listo para enviar al cliente.' },
                    { name: 'Acción Facturar', type: 'Botón Fila', description: 'Convierte la cotización en factura de venta conectada con la contabilidad.' }
                ],
                businessRules: [
                    'Una cotización facturada preserva su registro para auditoría contable.',
                    'Duplicar una cotización genera un nuevo consecutivo conservando los pasajeros y productos.',
                    'La plantilla de cotización descargable incluye ejemplos representativos de productos, prestadoras, fechas, valores e información de proveedores.'
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Navegar al Historial de Cotizaciones',
                        description: 'En el menú lateral, seleccione Cotizaciones > Historial.'
                    },
                    {
                        number: 2,
                        title: 'Descargar Plantilla o Importar Excel',
                        description: 'Haga clic en "Descargar Plantilla" para obtener el formato oficial .xlsx, o en "Importar Excel" para cargar un lote de cotizaciones.'
                    },
                    {
                        number: 3,
                        title: 'Filtrar y Buscar Cotizaciones',
                        description: 'Escriba el nombre del cliente o filtre por estado para ubicar la propuesta.'
                    },
                    {
                        number: 4,
                        title: 'Ejecutar Acciones Comerciales',
                        description: 'Utilice los botones de acción para editar, imprimir en PDF o convertir la cotización a factura.'
                    }
                ]
            },
            {
                code: 'COT-02',
                name: 'Preparar una cotización',
                summary: 'Registro detallado de cliente, divisa, productos, liquidación de costos, utilidades e itinerarios.',
                concept: 'Calcula en tiempo real los costos, precios de venta, utilidades, comisiones de asesores e impuestos aplicables.',
                fields: [
                    { name: 'Cliente', type: 'Buscador / Selector', description: 'Selecciona el cliente de la base de datos o permite crear uno nuevo.' },
                    { name: 'Moneda y Tasa de Cambio', type: 'Selector / Numérico', description: 'Define la divisa de la transacción (COP, USD, EUR) y la tasa de conversión.' },
                    { name: 'Sucursal / Implant', type: 'Selector', description: 'Asigna la sucursal emisora para definir logos y plantillas.' },
                    { name: 'Vendedor', type: 'Selector', description: 'Asigna el asesor comercial para el cálculo de comisiones de venta.' },
                    { name: 'Observaciones', type: 'Texto Multilínea (Cabecera)', description: 'Observaciones generales de la cotización en la sección Cliente y Origen, enviadas automáticamente al campo Observaciones (ds_observacion) de dbo.Cotizacion en Zeus ERP.' },
                    { name: 'Productos y Servicios', type: 'Grilla de Ítems', description: 'Permite incorporar vuelos, hoteles, tours o servicios manuales.' },
                    { name: 'Fecha Vencimiento Proveedor', type: 'Fecha (Opcional)', description: 'Fecha límite de pago o vencimiento emitida por el proveedor del servicio.' },
                    { name: 'Factura Proveedor', type: 'Texto Alfanumérico', description: 'Número de factura, recibo o soporte entregado por el proveedor.' },
                    { name: 'Nombres del Pasajero (Cabecera)', type: 'Texto', description: 'Nombres del pasajero registrados de forma independiente (ej. Juan Carlos) tanto en la cabecera como en la grilla de servicios.' },
                    { name: 'Apellidos del Pasajero (Cabecera)', type: 'Texto', description: 'Apellidos del pasajero registrados de forma independiente (ej. De la Torre Pérez) para estructuración limpia sin ambigüedad en nombres compuestos.' },
                    { name: 'Pasajeros e Itinerarios (Nombres, Apellidos y Documento)', type: 'Grilla Dinámica de Pasajeros', description: 'Especifica Nombres, Apellidos y Documento de identificación en columnas independientes para cada pasajero asociado al producto o servicio.' },
                    { name: 'Adjuntos y Documentos en Lote', type: 'Gestor Documental Multiactivo', description: 'Permite cargar múltiples archivos simultáneamente (Subir Lote), visualizarlos, descargarlos individualmente o empaquetados en lote comprimido (.ZIP) con un solo clic, y eliminarlos de forma masiva o selectiva.' }
                ],
                businessRules: [
                    'Separación Estricta de Pasajeros: Korex gestiona nombres y apellidos en campos independientes (passengerFirstName y passengerLastName) tanto en la cabecera como en cada producto y en la grilla de pasajeros múltiples (firstName y lastName). Al exportar a Zeus ERP, los datos se mapean directamente a ds_paxname (Nombres) y ds_paxape (Apellidos) eliminando divisiones erróneas por espacios en nombres o apellidos compuestos.',
                    'Compatibilidad Histórica de Pasajeros: Los registros anteriores con nombres concatenados se preservan y se descomponen inteligentemente al editar, manteniendo sincronizado el campo legado passenger para reportes y búsquedas globales sin alterar la información histórica.',
                    'Plantillas de Impresión y Exportación: Las propuestas de cotización en PDF y Excel integran marcadores independientes ({{pasajeroCabeceraNombres}}, {{pasajeroCabeceraApellidos}}, {{pasajerosNombres}}, {{pasajerosApellidos}}), garantizando un formato profesional sin duplicaciones.',
                    'Si el parámetro del sistema "PERMITIR_COTIZACION_SIN_PRODUCTOS" está habilitado (valor "1"), es posible crear y guardar una cotización únicamente con el cliente y datos de cabecera sin necesidad de registrar productos de inmediato.',
                    'Control del Vendedor Asociado al Cliente (ValidarVendedorAsociadoClienteCotizaciones): Cuando este parámetro general está activo (valor "1"), el campo Vendedor en cotizaciones se asigna automáticamente desde el vendedor asociado al cliente seleccionado y queda bloqueado para edición manual. Si el cliente no tiene vendedor asociado, el campo permanece en blanco y bloqueado. Al cambiar de cliente se actualiza o limpia automáticamente. La validación se aplica tanto en la pantalla como en base de datos (PostgreSQL y SQL Server) y procesos de importación/duplicación. Cuando el parámetro está en "0", se mantiene la selección libre habitual.',
                    'Permite pre-cargar y colocar adjuntos antes de guardar la cotización o de agregar productos; los archivos quedan preparados en cola ("Por guardar") y se suben y vinculan automáticamente al persistir la cotización.',
                    'Si el cliente seleccionado tiene configuradas variables adicionales obligatorias para cotizaciones, el sistema validará en el formulario y en base de datos que todos los productos registrados contengan un valor válido antes de permitir guardar.',
                    'En importaciones de cotizaciones desde Excel, si falta alguna variable obligatoria para cotización, el proceso se detendrá indicando el error específico por grupo de productos.',
                    'Los campos Fecha de Vencimiento Proveedor y Factura Proveedor se pueden diligenciar manualmente en la pantalla y cargar masivamente desde las plantillas de Excel.',
                    'El gestor de adjuntos admite selección múltiple para carga masiva y empaqueta dinámicamente todos los archivos seleccionados en un archivo comprimido .ZIP para descarga en lote con nombres preservados.'
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Diligenciar Encabezado y Cliente',
                        description: 'Seleccione el cliente, la moneda de cotización y la sucursal correspondiente.'
                    },
                    {
                        number: 2,
                        title: 'Agregar Servicios o Adjuntos Previos',
                        description: 'Puede agregar productos con "+ Agregar Producto" o directamente adjuntar documentos previos en el panel de Adjuntos antes de incorporar productos.'
                    },
                    {
                        number: 3,
                        title: 'Guardar y Generar Propuesta',
                        description: 'Presione "Guardar Cotización" para emitir la propuesta oficial. Cualquier adjunto en cola se vinculará de forma inmediata.'
                    }
                ]
            }
        ]
    },
    {
        id: 'invoices',
        title: 'Módulo de Facturación ERP',
        iconName: 'Receipt',
        category: 'Contabilidad e Integración ERP',
        description: 'Manual de funcionamiento para la emisión de facturas de venta, carga masiva de tiquetes e integración contable.',
        overview: 'Automatiza el flujo de facturación de la agencia. Permite emitir facturas individuales desde cotizaciones aprobadas o procesar cargas masivas de tiquetes desde archivos de Excel.',
        procedures: [
            {
                code: 'FAC-01',
                name: 'Crear y consultar una factura',
                summary: 'Registra una venta y comprueba que aparezca en el historial de facturas.',
                concept: 'Ten a mano los datos del cliente, el detalle de servicios y los documentos de los pasajeros.',
                result: 'La venta queda identificada con un número de factura. El envío contable se verifica por separado.',
                fields: [
                    { name: 'Buscador de Facturas', type: 'Texto', description: 'Busca facturas por número de consecutivo, cliente o estado.' },
                    { name: 'Botón Descargar Plantilla', type: 'Botón Acción', description: 'Descarga de forma instantánea la plantilla Excel (.xlsx) estructurada con los campos y filas de ejemplo requeridos para la importación masiva de facturas.' },
                    { name: 'Botón Importar Excel', type: 'Botón Acción', description: 'Abre el panel de carga masiva de archivos de factura con soporte de arrastrar y soltar.' },
                    { name: 'Factura Zeus ERP', type: 'Insignia Alfanumérica', description: 'Muestra el número consecutivo oficial generado en Zeus ERP (ej. 6600000056) para facturas importadas desde Excel o emitidas que hayan sido exportadas al ERP.' },
                    { name: 'Estado Contable', type: 'Indicador', description: 'Muestra el estado de la factura (Nuevo, Facturado, Exportado, Cancelado).' },
                    { name: 'Forma de Pago', type: 'Selector', description: 'Define la modalidad de pago (Efectivo, Tarjeta, Transferencia, Crédito).' },
                    { name: 'Fecha Vencimiento Proveedor', type: 'Fecha (Opcional)', description: 'Fecha límite de pago al proveedor del ítem facturado, exportada a Zeus ERP en dbo.FacturaProveedor y Fac_Servicios.' },
                    { name: 'Factura Proveedor', type: 'Texto Alfanumérico', description: 'Número de factura o documento del proveedor asociado al producto, exportada a Zeus ERP en dbo.FacturaProveedor.' },
                    { name: 'Check-In / Check-Out', type: 'Fechas (Opcional)', description: 'Fechas de llegada y salida del servicio/hotel, exportadas a Zeus ERP en dbo.Fac_Servicios (dt_llegada, dt_salida).' },
                    { name: 'Servicios', type: 'Texto Multilínea', description: 'Descripción detallada de servicios incluidos o complementarios, exportada a Zeus ERP en dbo.Fac_Servicios (ds_servicio).' },
                    { name: 'Variables Adicionales de Factura', type: 'Campos Dinámicos', description: 'Variables adicionales requeridas con distintivo "Obligatoria" si el cliente la exige para facturas.' },
                    { name: 'Pasajeros de la Factura (Nombres y Apellidos)', type: 'Grilla Dinámica', description: 'Registro y desglose de pasajeros con columnas independientes para Nombres, Apellidos y Documento de identidad.' }
                ],
                businessRules: [
                    'Estructura de Pasajeros e Integración a Zeus ERP: Los pasajeros de las facturas se registran con Nombres (firstName) y Apellidos (lastName) de forma independiente. Al exportar a Zeus ERP, los nombres se envían a ds_paxname y los apellidos a ds_paxape de forma limpia, eliminando la necesidad de separaciones manuales o heurísticas por espacios.',
                    'Compatibilidad de Facturas: Mantiene la compatibilidad hacia atrás con registros históricos y preserva el nombre completo en el campo name para búsquedas y consultas consolidadas.',
                    'Si el cliente seleccionado tiene configuradas variables adicionales obligatorias para facturas, el formulario web y el Stored Procedure bloquearán la emisión si algún ítem carece de dicha variable.',
                    'En importaciones de facturas desde Excel, el sistema valida que las variables obligatorias de factura vengan informadas en la columna de variables o en las columnas dinámicas correspondientes.',
                    'Los campos Fecha de Vencimiento Proveedor y Factura Proveedor son persistidos en base de datos y se transmiten automáticamente a Zeus ERP insertando/actualizando la tabla dbo.FacturaProveedor vinculada a la factura creada.',
                    'Los campos Check-In, Check-Out y Servicios son transmitidos a Zeus ERP guardándose en las columnas dt_llegada, dt_salida, dt_FechaSalidaSrv, dt_FechaLlegadaSrv y ds_servicio de dbo.Fac_Servicios.',
                    'La plantilla de facturas descargable contiene ejemplos detallados de líneas aéreas, hoteles, servicios, itinerarios, formas de pago y datos de proveedor.',
                    'Para servicios de terceros y hotelería exportados a Zeus ERP, el envío del desglose de Tipos Facturación de Hoteles (Fac_Servicios_TiposFacturacionHoteles) se controla mediante el parámetro general del sistema "EnviarTiposFacturacionHotelesZeus" (1 = Sí, 0 = No). Cuando está habilitado y la cantidad de noches es mayor a cero, Korex calcula automáticamente el valor unitario por noche dividiendo el valor total del servicio entre la cantidad de noches (Valor por noche = Valor del servicio / Cantidad de noches), conservando el valor total sin alteraciones.'
                ],
                steps: [
                    { number: 1, title: 'Abre el historial', description: 'En Facturación, comprueba que la venta no esté registrada. Pulsa Nueva Factura.', image: 'invoices-history', caption: 'Nueva Factura está en la parte superior del historial.' },
                    { number: 2, title: 'Identifica al cliente', description: 'Selecciona el cliente, la sucursal, la fecha y la moneda. Si ya tienes una reserva, pulsa Cargar desde Reserva / GDS para aprovechar sus datos.', image: 'invoices-new', caption: 'Revisa el cliente y el origen de la venta.' },
                    { number: 3, title: 'Comprueba los servicios', description: 'Revisa producto, proveedor, cantidades y precios. Comprueba los nombres y documentos de los pasajeros y completa los campos obligatorios del cliente.' },
                    { number: 4, title: 'Guarda y comprueba el resultado', description: 'Compara el resumen de cargos e impuestos con el total de la venta. Pulsa Guardar y busca el número asignado en el historial.', tip: 'Si se interrumpe la conexión, consulta primero el historial para evitar duplicar la venta.' }
                ]
            },
            {
                code: 'FAC-02',
                name: 'Importación Masiva desde Excel / GDS',
                summary: 'Carga de lotes de tiquetes y servicios procedentes de sistemas de reserva.',
                concept: 'Lee archivos de Excel estandarizados y genera automáticamente las cotizaciones y facturas en lote.',
                fields: [
                    { name: 'Archivo Excel', type: 'Selector Archivo', description: 'Archivo con la estructura de tiquetes o ventas a importar.' }
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Cargar el Archivo',
                        description: 'En Facturación > Importar Excel, arrastre el archivo de ventas.'
                    },
                    {
                        number: 2,
                        title: 'Validar y Procesar Lote',
                        description: 'Verifique la vista previa sin errores y presione "Procesar Lote". El sistema lee automáticamente variables adicionales del sistema (ej: AREAT:XYZZ12 bajo la columna Variables_Co / Variables_Codigos_Y_Valores), vinculándolas a la factura y transmitiéndolas a Zeus ERP.'
                    }
                ]
            }
        ]
    },
    {
        id: 'reservas', title: 'Reservas', iconName: 'BookOpen', category: 'Ventas',
        description: 'Consulta los servicios pendientes y prepara una factura para uno o varios pasajeros.',
        overview: 'Puedes comenzar en Reservas o agregar servicios a una factura que ya estés preparando.',
        procedures: [{
            code: 'FAC-03', name: 'Facturar reservas de varios pasajeros',
            summary: 'Busca por localizador, documento o tiquete y lleva los servicios elegidos a una sola factura.',
            concept: 'Ten a mano los documentos de los pasajeros y confirma a qué cliente se le debe cobrar.',
            fields: [
                { name: 'Localizador', type: 'Filtro', description: 'Código de la reserva, también llamado PNR.' },
                { name: 'Por facturar', type: 'Saldo', description: 'Valor de los servicios pendientes de la reserva. El total final puede incluir tarifas e impuestos adicionales.' }
            ],
            steps: [
                { number: 1, title: 'Busca los servicios pendientes', description: 'Abre Reservas. Si ya tienes una factura abierta, pulsa Cargar desde Reserva / GDS. Escribe el localizador o el documento y pulsa Buscar.' },
                { number: 2, title: 'Comprueba quién viaja', description: 'Despliega cada reserva. Compara el nombre, el documento y el número de tiquete. Marca solo los servicios que se cobrarán juntos.', image: 'reservas', caption: 'Comprueba los pasajeros seleccionados en la parte inferior.' },
                { number: 3, title: 'Confirma la selección', description: 'Si son pasajeros distintos, marca la confirmación solo después de revisar sus documentos. Pulsa Preparar factura o, si entraste desde Facturación, Agregar a factura.', tip: 'Si un mismo documento aparece con nombres distintos, corrige la reserva de origen y vuelve a buscarla. La casilla de confirmación no resuelve esa inconsistencia.' },
                { number: 4, title: 'Revisa el importe y guarda', description: 'Verifica el cliente, la sucursal, los productos y los proveedores. Compara el total con los tiquetes, las tarifas administrativas y el IVA que correspondan. Pulsa Guardar una sola vez.', image: 'invoices-new', caption: 'En la factura revisa el resumen de cargos antes de guardar.' },
                { number: 5, title: 'Verifica la factura', description: 'Anota el número que devuelve el sistema. Vuelve a Reservas y busca el localizador. Si quedan servicios por cobrar, selecciona Parcial. Si se incluyeron todos, selecciona Facturada.' }
            ],
            result: 'Cada servicio elegido queda asociado a la factura y deja de estar disponible para una nueva venta.',
            businessRules: ['Para combinar reservas, cada pasajero debe tener documento.', 'Un mismo tiquete no puede repetirse para el mismo pasajero.']
        }]
    },
    {
        id: 'contabilidad', title: 'Contabilidad', iconName: 'BookOpen', category: 'Administración',
        description: 'Configura la plantilla, revisa un asiento y resuelve errores de envío a KOREX.',
        overview: 'Distingue la factura de venta del comprobante que recibe KOREX Contabilidad.',
        procedures: [{
            code: 'CON-01', name: 'Revisar y confirmar un comprobante',
            summary: 'Comprueba la empresa, las cuentas y los importes antes de enviar la factura a KOREX.',
            concept: 'Necesitas permiso de envío y una factura asignada a KOREX Contabilidad.',
            fields: [{ name: 'Ver asiento', type: 'Botón', description: 'Muestra las líneas del comprobante y el historial de acciones.' }],
            steps: [
                { number: 1, title: 'Ubica la factura', description: 'Abre Contabilidad y localiza el número de factura. Comprueba el cliente, la fecha y el total. Pulsa Ver asiento.', image: 'contabilidad', caption: 'El estado de cada factura indica si requiere tu intervención.' },
                { number: 2, title: 'Compara los débitos y créditos', image: 'asiento', caption: 'Revisa cada línea y compara los dos totales al final del asiento. Las cuentas de esta imagen son ilustrativas.', description: 'Revisa las cuentas, los terceros y los centros de costos. Comprueba que el total de débitos sea igual al de créditos y que ambos coincidan con la factura.', tip: 'En una venta de $400.000 con dos tarifas de $52.800 e IVA de $10.032 por tarifa, el comprobante suma $525.664 en cada columna.' },
                { number: 3, title: 'Confirma el envío', description: 'Si figura Por confirmar, pulsa Confirmar y enviar. Lee la empresa, el tipo y el importe de la ventana de confirmación antes de aceptar.' },
                { number: 4, title: 'Verifica la respuesta', description: 'Busca el estado Contabilizado y el número de comprobante de KOREX. Si figura Recibido o Por conciliar, consulta el estado antes de intentar otro envío.' }
            ],
            result: 'La factura se identifica en la lista con su comprobante definitivo cuando KOREX confirma la contabilización.',
            businessRules: ['Recibido indica recepción del envío. Espera la confirmación definitiva antes de dar el proceso por terminado.']
        },{
            code: 'CON-02', name: 'Corregir un asiento y reenviarlo',
            summary: 'Distingue un error de datos de un envío cuya respuesta aún no ha llegado.',
            concept: 'Ten a mano el número de factura y el mensaje de KOREX.',
            fields: [{ name: 'Aplicar plantilla', type: 'Botón', description: 'Reemplaza las correcciones individuales por la configuración vigente.' }],
            steps: [
                { number: 1, title: 'Lee el estado y el detalle', image: 'contabilidad', caption: 'Busca el estado Requiere corrección y abre Ver asiento.', description: 'Entra en Contabilidad, busca la factura y pulsa Ver asiento. Lee el mensaje y localiza la línea afectada.' },
                { number: 2, title: 'Si requiere corrección, ajusta la línea', image: 'corregir', caption: 'En este ejemplo falta la cuenta del IVA. Valida la corrección antes de reenviar.', description: 'Selecciona la cuenta, el tercero o el centro de costos correcto. Pulsa Validar y guardar. Si no ves la opción, solicita ayuda al responsable contable.' },
                { number: 3, title: 'Reenvía solo el comprobante corregido', description: 'Comprueba nuevamente los totales y pulsa Validar y reenviar. Verifica el número devuelto por KOREX.' },
                { number: 4, title: 'Si está por conciliar, consulta primero', description: 'En lugar de reenviar, utiliza Consultar estado en KOREX. Si la respuesta no es concluyente, revisa con contabilidad si el registro ya existe.', tip: 'No crees una segunda factura para resolver un error contable.' }
            ],
            result: 'El historial conserva la respuesta de cada intento. Confirma que haya un único comprobante definitivo.',
            businessRules: ['Las correcciones del asiento solo afectan esa factura. Para futuras ventas, modifica la plantilla.']
        },{
            code: 'CON-03', name: 'Configurar la plantilla de facturación',
            summary: 'Selecciona empresa, tipo de comprobante, cuentas y centros de costos.',
            concept: 'Solicita al responsable contable la distribución aprobada para ventas, impuestos y cartera.',
            fields: [{ name: 'Modalidad', type: 'Selección', description: 'Confirmar antes de enviar permite revisar cada comprobante individualmente.' }],
            steps: [
                { number: 1, title: 'Selecciona el destino', description: 'En Contabilidad pulsa Configuración. Comprueba el identificador de la empresa y selecciona el tipo de comprobante.', image: 'plantilla', caption: 'Revisa la modalidad y la empresa antes de seleccionar las cuentas.' },
                { number: 2, title: 'Asigna las cuentas', description: 'Consulta el plan de cuentas desde cada campo. Define cartera y las reglas por producto e impuesto según las indicaciones de contabilidad.' },
                { number: 3, title: 'Guarda y verifica', description: 'Selecciona Confirmar antes de enviar y pulsa Guardar configuración. Revisa el asiento de la siguiente factura antes de autorizarlo.' }
            ],
            result: 'Las siguientes facturas usan la plantilla guardada.',
            businessRules: ['Solo los usuarios autorizados pueden cambiar esta configuración.']
        }]
    },
    {
        id: 'commissions', title: 'Comisiones', iconName: 'Receipt', category: 'Administración',
        description: 'Revisa las ventas y los valores antes de liquidar comisiones.',
        overview: 'Las condiciones de liquidación dependen de las reglas de la agencia.',
        procedures: [{
            code: 'COM-01', name: 'Revisar una liquidación de comisiones', summary: 'Identifica los documentos que entran en el cálculo.',
            concept: 'Confirma el período y la regla de comisión que corresponde al asesor.',
            fields: [{ name: 'Liquidar con Valor', type: 'Botón', description: 'Abre la revisión de la liquidación con importe.' }],
            steps: [
                { number: 1, title: 'Delimita la consulta', description: 'En Comisiones revisa el período y los filtros antes de elegir las facturas.' },
                { number: 2, title: 'Comprueba las ventas', description: 'Contrasta los importes y los porcentajes. Si falta una venta, revisa si la regla exige que la factura esté pagada.' },
                { number: 3, title: 'Revisa antes de liquidar', description: 'Selecciona los documentos y pulsa Liquidar con Valor. Comprueba el importe y el beneficiario antes de confirmar.' }
            ],
            result: 'Puedes comparar el total de la liquidación con las ventas seleccionadas.',
            businessRules: ['La liquidación en cero requiere autorización.']
        }]
    },
    {
        id: 'executions',
        title: 'Ejecución Interactiva de Procedimientos',
        iconName: 'PlaySquare',
        category: 'Herramientas de Consulta y Procesos',
        description: 'Manual de funcionamiento de la consola interactiva de consultas, filtros dinámicos y plantillas de pruebas.',
        overview: 'Permite a los administradores ejecutar consultas avanzadas y procesos del sistema mediante formularios interactivos construidos dinámicamente.',
        procedures: [
            {
                code: 'EJE-01',
                name: 'Consola de Ejecuciones y Consultas',
                summary: 'Ejecución interactiva de procedimientos con resultados en tabla y exportación.',
                concept: 'Construye automáticamente formularios con selectores de fecha, listas desplegables o cajas de texto según la consulta seleccionada.',
                fields: [
                    { name: 'Lista de Consultas', type: 'Desplegable', description: 'Lista de los procedimientos y reportes de consulta registrados.' },
                    { name: 'Filtros Dinámicos', type: 'Formulario Mixto', description: 'Campos de fecha, cliente o sucursal requeridos por la consulta.' },
                    { name: 'Botón Cargar Preset', type: 'Botón Acción', description: 'Carga filtros predeterminados para pruebas frecuentes.' }
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Seleccionar la Consulta',
                        description: 'En Ejecuciones > Procedimientos, escoja la consulta en la lista desplegable.'
                    },
                    {
                        number: 2,
                        title: 'Diligenciar Filtros y Ejecutar',
                        description: 'Complete los filtros requeridos y presione "Ejecutar".'
                    }
                ]
            }
        ]
    },
    {
        id: 'reports',
        title: 'Reportes y Diseñador de Informes',
        iconName: 'BarChart3',
        category: 'Analítica e Informes Gerenciales',
        description: 'Manual de funcionamiento del centro de informes estadísticos, producción por cliente y rentabilidad.',
        overview: 'Ofrece informes consolidados de ventas por asesor, rentabilidad por producto e indicadores comerciales con exportación a Excel corporativo.',
        procedures: [
            {
                code: 'REP-01',
                name: 'Informes Gerenciales y de Ventas',
                summary: 'Generación de reportes de producción con filtros por fechas y sucursales.',
                concept: 'Calcula totales de ventas, utilidad, comisiones y niveles de conversión comercial.',
                fields: [
                    { name: 'Tipo de Reporte', type: 'Selector', description: 'Elija entre Ventas por Vendedor, Producción por Cliente o Rentabilidad.' },
                    { name: 'Rango de Fechas', type: 'Fechas', description: 'Período de inicio y fin a consultar.' },
                    { name: 'Ver Reporte en Pantalla', type: 'Botón Primario (Azul)', description: 'Abre la vista previa documental en pantalla formateada con totales sumarizados e impresión directa/PDF.' },
                    { name: 'Copiar a Excel', type: 'Botón Secundario (Azul Claro)', description: 'Copia el resultado en formato TSV directamente al portapapeles para pegar en Excel.' },
                    { name: 'Descargar Excel (.xlsx)', type: 'Botón Éxito (Verde)', description: 'Exporta el informe estructurado a un libro de cálculo Microsoft Excel.' }
                ],
                steps: [
                    {
                        number: 1,
                        title: 'Seleccionar o Diseñar el Reporte',
                        description: 'En el centro de reportes (/dashboard/reports), elija una plantilla guardada o cree un reporte personalizado.'
                    },
                    {
                        number: 2,
                        title: 'Visualizar e Imprimir en Pantalla',
                        description: 'Tras aplicar los filtros, presione "Ver Reporte en Pantalla" para abrir la vista previa formal en documento imprimible con encabezado corporativo y totales sumarizados al pie de las columnas de valor.'
                    }
                ]
            }
        ]
    },
    {
        id: 'config',
        title: 'Configuración del Sistema y Maestros',
        iconName: 'Settings',
        category: 'Configuración Global',
        description: 'Manual de funcionamiento detallado para cada una de las 25 tablas maestras, parámetros, usuarios y módulos del sitio.',
        overview: 'El módulo de Configuración (/dashboard/settings) administra todas las tablas maestras de la plataforma. Cuenta con selector dinámico de ordenamiento y filtrado por estado (Activos primero, Inactivos primero, Solo Activos, Solo Inactivos) tanto en los controles principales como haciendo clic directo en el encabezado de la columna "Estado" de las tablas.',
        procedures: [
            {
                code:'MAE-32', name:'Asignar una clasificación contable a productos',
                summary:'Agrupa los productos que comparten el tratamiento y las cuentas aprobadas.',
                concept:'Confirma las cuentas con la persona responsable de contabilidad.',
                steps:[
                    {number:1,title:'Identifica la clasificación',description:'En Configuración abre Clasificaciones Contables. Comprueba si ya existe una clasificación adecuada.'},
                    {number:2,title:'Revisa las cuentas',description:'Pulsa «Nueva Clasificación» en el encabezado de Configuración o en el panel de plantillas. Ambos botones abren «Nueva Clasificación Contable». Indica el código, el nombre y el tratamiento. Revisa las cuentas de ingreso, costo y terceros antes de pulsar Guardar. Si pulsas Cancelar, al volver a abrir el formulario los campos estarán limpios.'},
                    {number:3,title:'Asocia los productos',description:'Elige la clasificación, filtra los productos y marca únicamente los correspondientes. Revisa el número junto a Asignar a seleccionados antes de pulsar el botón.'}
                ],
                result:'Comprueba la clasificación en cada producto seleccionado antes de registrar nuevas ventas.',
                example:['Dos productos de tarifa administrativa comparten el mismo tratamiento aprobado.','Busca la clasificación de tarifas y selecciona los dos productos. Comprueba que no se haya marcado ningún tiquete. Pulsa Asignar a seleccionados.','Vuelve a consultar ambos productos y revisa las cuentas propuestas en el siguiente asiento de prueba.'],
                faq:[['¿Puedo asignar varios productos a la vez?','Sí. Verifica la selección y la cantidad antes de confirmar. Los productos con tratamiento diferente deben quedar fuera del grupo.']]
            },
            {
                code:'MAE-30', name:'Revisar las tarifas administrativas',
                summary:'Comprueba los productos y valores aplicables a cada tipo de tiquete.',
                concept:'Ten a mano las tarifas aprobadas por la agencia.',
                steps:[
                    {number:1,title:'Abre Tarifa Admin',description:'En Configuración, localiza Tarifa Admin en el grupo de opciones.'},
                    {number:2,title:'Comprueba el trayecto',description:'Distingue solo ida de ida y vuelta. Para vuelos internacionales consulta los rangos aplicables.'},
                    {number:3,title:'Comprueba el producto y sus impuestos',description:'Revisa el producto de tarifa y los impuestos asociados. Si tienes autorización, pulsa Guardar Cambios y verifica una factura de prueba.'}
                ],result:'El desglose debe incluir las tarifas que correspondan sin duplicar el tiquete.'
            },
            {
                code:'MAE-31', name:'Probar una regla de productos automáticos',
                summary:'Comprueba en qué operaciones se agrega un servicio adicional.',
                concept:'Identifica el producto de origen y el que se debe generar.',
                steps:[
                    {number:1,title:'Abre Productos Automáticos',description:'Selecciona la pestaña en Configuración y revisa las reglas existentes.'},
                    {number:2,title:'Delimita la regla',description:'Revisa las condiciones de aplicación y el producto adicional.'},
                    {number:3,title:'Simula la operación',description:'En Simular Generación Automática, pulsa Simular y revisa el resultado antes de pulsar Guardar Regla.'}
                ],result:'El producto adicional se genera solo en las operaciones previstas.'
            },
            {
                code: 'MAE-01',
                masterCode: 'User',
                name: 'Maestro de Usuarios y Control de Acceso',
                summary: 'Administración de cuentas de usuarios, credenciales, sucursales y roles de acceso.',
                concept: 'Define el registro de colaboradores de la agencia asignando su rol (SUPERADMINISTRADOR, ADMIN, VENDEDOR) para controlar la visibilidad de pantallas y permisos.',
                fields: [
                    { name: 'Nombre de Usuario', type: 'Texto', description: 'Nombre completo del colaborador.' },
                    { name: 'Correo Electrónico', type: 'Email', description: 'Usuario de ingreso a la plataforma.' },
                    { name: 'Rol Asignado', type: 'Selector', description: 'Nivel de acceso en la plataforma (SUPERADMINISTRADOR, ADMIN, VENDEDOR).' },
                    { name: 'Sucursal / Implant', type: 'Selector', description: 'Sucursal a la cual está vinculado el usuario.' },
                    { name: 'Edición de Reportes', type: 'Switch', description: 'Autoriza al usuario a modificar diseños de plantilla.' }
                ],
                steps: [
                    { number: 1, title: 'Abrir pestaña Usuarios', description: 'En Ajustes (/dashboard/settings), seleccione la pestaña "Usuarios".' },
                    { number: 2, title: 'Crear o Modificar', description: 'Haga clic en "+ Nuevo Usuario", complete el formulario con datos y rol, y guarde.' }
                ]
            },
            {
                code: 'MAE-02',
                masterCode: 'Branch',
                name: 'Maestro de Sucursales',
                summary: 'Registro de agencias físicas o virtuales, logos y datos de contacto para encabezados de cotización.',
                concept: 'Permite administrar las diferentes sucursales de la empresa para personalizar el logo, la plantilla HTML y la información legal impresos en los documentos.',
                fields: [
                    { name: 'Código Sucursal', type: 'Texto Único', description: 'Identificador corto de la sucursal.' },
                    { name: 'Nombre Sucursal', type: 'Texto', description: 'Nombre de la agencia o punto de atención.' },
                    { name: 'Logo Corporativo', type: 'Imagen', description: 'Logo que aparecerá en los PDF de cotizaciones de esta sucursal.' }
                ],
                steps: [
                    { number: 1, title: 'Gestión de Sucursal', description: 'Seleccione la pestaña "Sucursales", cargue el logo institucional y configure los datos de contacto.' }
                ]
            },
            {
                code: 'MAE-03',
                masterCode: 'Implant',
                name: 'Maestro de Implants',
                summary: 'Administración de oficinas implantadas en clientes corporativos.',
                concept: 'Gestiona los puntos de atención ubicados dentro de las instalaciones de clientes empresariales.',
                fields: [
                    { name: 'Nombre Implant', type: 'Texto', description: 'Denominación de la oficina implantada.' },
                    { name: 'Sucursal Padre', type: 'Selector', description: 'Sucursal a la que pertenece operativamente el implant.' }
                ],
                steps: [
                    { number: 1, title: 'Configurar Implant', description: 'En la pestaña "Implants", agregue o edite el punto corporativo asignando su sucursal.' }
                ]
            },
            {
                code: 'MAE-04',
                masterCode: 'Client',
                name: 'Maestro de Clientes',
                summary: 'Base de datos de clientes individuales y corporativos con NIT/Cédula, contactos y variables obligatorias independientes para Cotizaciones y Facturas.',
                concept: 'Almacena la información de los clientes para agilizar la emisión de cotizaciones y facturas contables. Permite configurar selectivamente qué variables adicionales (MasterVariable) son de carácter obligatorio al emitir Cotizaciones (casilla azul) o Facturas (casilla verde), tanto en formularios manuales como en importaciones masivas desde Excel.',
                fields: [
                    { name: 'Nombre / Razón Social', type: 'Texto', description: 'Nombre completo o razón social del cliente.' },
                    { name: 'Documento / NIT', type: 'Texto Único', description: 'Cédula o NIT único para facturación.' },
                    { name: 'Información de Contacto', type: 'Texto / Email', description: 'Teléfonos, dirección y correo electrónico de notificación.' },
                    { name: 'Plazo (Días)', type: 'Numérico', description: 'Días de plazo de crédito concedidos al cliente para el cálculo automático de la fecha de vencimiento en las facturas.' },
                    { name: 'Variables Adicionales Obligatorias (Cotización / Factura)', type: 'Doble Casilla de Selección', description: 'Permite seleccionar de forma independiente si cada variable adicional es obligatoria para Cotizaciones (check azul) y/o para Facturas (check verde).' }
                ],
                businessRules: [
                    'Si una variable está marcada como obligatoria para Cotización, ninguna cotización (manual o importada desde Excel) podrá guardarse si los productos no contienen dicha variable con un valor no vacío.',
                    'Si una variable está marcada como obligatoria para Factura, ninguna factura (manual o importada desde Excel) podrá emitirse si los productos no contienen dicha variable con un valor no vacío.',
                    'El sistema mantiene 100% de compatibilidad hacia atrás con registros de clientes anteriores que poseían la lista de variables en formato legado.'
                ],
                steps: [
                    { number: 1, title: 'Registrar o Editar Cliente', image: 'MAE-04', caption: 'En Clientes, comprueba primero si ya existe el documento.', description: 'En la pestaña "Clientes", presione "+ Nuevo Cliente" o el icono de editar en un cliente existente.' },
                    { number: 2, title: 'Configurar Variables Obligatorias', image: 'alta-04', caption: 'Revisa el formulario del cliente antes de confirmar el registro.', description: 'En la sección "Variables Adicionales Obligatorias", marque la columna "Cotización" (azul) y/o "Factura" (verde) según los requerimientos del cliente y presione Guardar.' }
                ]
            },
            {
                code: 'MAE-05',
                masterCode: 'Provider',
                name: 'Maestro de Proveedores',
                summary: 'Administración de proveedores de servicios turísticos, consolidadores y aerolíneas.',
                concept: 'Registra los proveedores con los cuales la agencia contrata servicios (consolidadores, mayoristas, aerolíneas). Permite asociar un Tipo de Proveedor y, para aerolíneas, ingresar el Código IATA y la Sigla (ej. AV) para homologación y asignación automática en la lectura de archivos GDS.',
                fields: [
                    { name: 'Código Proveedor', type: 'Texto', description: 'Código asignado al proveedor (ej. AMADEUS, AVIANCA).' },
                    { name: 'Nombre Proveedor', type: 'Texto', description: 'Razón social del proveedor o mayorista.' },
                    { name: 'Tipo de Proveedor', type: 'Selección Maestro', description: 'Tipo asignado desde el maestro de Tipos de Proveedor (ej. Aerolínea, Hotel, Mayorista).' },
                    { name: 'Código de Aerolínea', type: 'Texto (IATA)', description: 'Código numérico de aerolínea (ej. 134 para Avianca). Requerido si el tipo es Aerolínea.' },
                    { name: 'Sigla de Aerolínea', type: 'Texto (2 letras)', description: 'Sigla IATA de 2 letras de la aerolínea (ej. AV). Se valida contra el tiquete GDS (prestadoraCode) para enlazar el proveedor automáticamente.' }
                ],
                businessRules: [
                    'Si el Tipo de Proveedor tiene activa la casilla "¿Es Aerolínea?", el sistema desplegará automáticamente los campos Código de Aerolínea y Sigla.',
                    'Al importar reservas o tiquetes GDS, el procedimiento emparejará la sigla de la aerolínea con el campo Sigla del proveedor para asignar la relación automáticamente en BookingProductGDS.'
                ],
                steps: [
                    { number: 1, title: 'Administrar Proveedor', description: 'En la pestaña "Proveedores", haga clic en "+ Nuevo Proveedor", seleccione el Tipo de Proveedor e ingrese el código y la sigla si aplica.' }
                ]
            },
            {
                code: 'MAE-05B',
                masterCode: 'ProviderType',
                name: 'Maestro de Tipos de Proveedor',
                summary: 'Categorización parametrizable de los proveedores comerciales.',
                concept: 'Permite crear y clasificar los distintos tipos de proveedores (Aerolíneas, Hoteles, Mayoristas, Renta de Autos), marcando de manera específica cuáles tipos corresponden a Aerolíneas para habilitar sus atributos IATA.',
                fields: [
                    { name: 'Código', type: 'Texto Único', description: 'Identificador del tipo de proveedor (ej. AIRLINE, HOTEL).' },
                    { name: 'Nombre', type: 'Texto', description: 'Nombre descriptivo del tipo (ej. Aerolínea, Mayorista Internacional).' },
                    { name: '¿Es Aerolínea?', type: 'Booleano / Switch', description: 'Indicador que habilita dinámicamente el código y la sigla IATA en la ficha del proveedor.' }
                ],
                steps: [
                    { number: 1, title: 'Crear Tipo de Proveedor', description: 'En la pestaña "Tipos de Proveedor", presione "+ Nuevo Tipo de Proveedor", defina el código, nombre y active la casilla "¿Es Aerolínea?" si corresponde.' }
                ]
            },
            {
                code: 'MAE-06',
                masterCode: 'Prestadora',
                name: 'Maestro de Prestadoras y Hoteles',
                summary: 'Catálogo de hoteles, cadenas hoteleras y operadores locales de servicios.',
                concept: 'Permite asociar hoteles y prestadoras de servicios a los productos cotizados.',
                fields: [
                    { name: 'Nombre Prestadora', type: 'Texto', description: 'Nombre del hotel o prestadora turística.' },
                    { name: 'Código IATA / Ciudad', type: 'Texto', description: 'Ubicación geográfica o código de destino.' }
                ],
                steps: [
                    { number: 1, title: 'Cargar Prestadora', description: 'En la pestaña "Prestadoras", cree la ficha del hotel u operador.' }
                ]
            },
            {
                code: 'MAE-07',
                masterCode: 'Product',
                name: 'Maestro de Productos y Catálogo',
                summary: 'Catálogo de productos (vuelos, paquetes, seguros, hoteles) con precios base, tarifas y asignación específica de cargos e impuestos.',
                concept: 'Almacena los productos recurrentes que ofrece la agencia para ser añadidos rápidamente a las cotizaciones y definir los cargos/impuestos aplicables a cada uno.',
                fields: [
                    { name: 'Tipo de Producto', type: 'Selector', description: 'Vuelo, Hotel, Asistencia, Paquete, Tour.' },
                    { name: 'Descripción / Tarifa', type: 'Texto / Numérico', description: 'Detalle del servicio y costo de referencia.' },
                    { name: 'Cargos e Impuestos Asignados', type: 'Selección Múltiple', description: 'Permite seleccionar qué cargos/impuestos específicos aplican a este producto. Si no se selecciona ninguno, aplicarán todos por defecto.' }
                ],
                businessRules: [
                    'Si un producto tiene impuestos específicos asignados en el maestro de Productos, al cotizarlo/facturarlo solo se mostrarán esos impuestos seleccionados.',
                    'Si no se asignan impuestos a un producto, estará sujeto a los impuestos globales configurados.'
                ],
                steps: [
                    { number: 1, title: 'Configura el producto', description: 'En Productos, busca el código antes de pulsar Nuevo Producto.', image: 'MAE-07' },
                    { number: 2, title: 'Completa el formulario', description: 'Define el tipo de servicio, el código y la descripción. Revisa el precio base y los impuestos asociados.', image: 'alta-07', caption: 'Ejemplo de la pantalla de registro.' },
                    { number: 3, title: 'Verifica el registro', description: 'Pulsa Confirmar Registro. Busca nuevamente el código y comprueba que los datos sean correctos.' }
                ]
            },
            {
                code: 'MAE-08',
                masterCode: 'Seller',
                name: 'Maestro de Vendedores / Asesores',
                summary: 'Registro de asesores comerciales y vendedores para cálculo de producción y comisiones.',
                concept: 'Permite asignar el vendedor a cada cotización y liquidar sus métricas comerciales.',
                fields: [
                    { name: 'Nombre Vendedor', type: 'Texto', description: 'Nombre del asesor comercial.' },
                    { name: 'Correo / Código', type: 'Email / Texto', description: 'Correo del asesor e identificador interno.' }
                ],
                steps: [
                    { number: 1, title: 'Registrar Vendedor', description: 'En la pestaña "Vendedores", agregue al nuevo asesor comercial.' }
                ]
            },
            {
                code: 'MAE-09',
                masterCode: 'TicketPrinter',
                name: 'Maestro de Tiqueteadores',
                summary: 'Registro de asesores tiqueteadores responsables de la emisión de billetes aéreos.',
                concept: 'Identifica al tiqueteador que emitió la reserva o el boleto aéreo.',
                fields: [
                    { name: 'Nombre Tiqueteador', type: 'Texto', description: 'Nombre del emisor de tiquetes.' }
                ],
                steps: [
                    { number: 1, title: 'Configurar Tiqueteador', description: 'En la pestaña "Tiqueteadores", registre los usuarios emisores.' }
                ]
            },
            {
                code: 'MAE-10',
                masterCode: 'ChargeAndTax',
                name: 'Maestro de Cargos e Impuestos',
                summary: 'Configuración de impuestos (IVA, FEE, Tasas aeroportuarias) con ordenamiento prioritario de presentación.',
                concept: 'Define las reglas de impuestos y cargos administrativos de la agencia y su prioridad de visualización.',
                fields: [
                    { name: 'Nombre Impuesto', type: 'Texto', description: 'IVA 19%, FEE Agencia, Tasa Administrativa, OTR (Otros Impuestos).' },
                    { name: 'Orden (Prioridad)', type: 'Numérico', description: 'Permite definir un orden numérico (1, 2, 3...). Si no se especifica, TARIFA siempre aparece primero y los demás se ordenan alfabéticamente.' },
                    { name: 'Operación y Valor', type: 'Porcentaje / Costo Fijo / Ninguna', description: 'Porcentaje (%), Costo Fijo ($) o Ninguna (Digitar / Libre en Cotización), donde el valor se ingresa manualmente al cotizar.' }
                ],
                businessRules: [
                    'Si un cargo/impuesto cuenta con un orden definido (> 0), se respetará dicha prioridad en pantalla; de lo contrario, TARIFA saldrá de primero y los demás alfabéticamente.',
                    'Si un código de impuesto procedente de un tiquete/reserva GDS no cuenta con equivalencia asignada en la tabla EquivalencesInterfaces, se asignará y sumará automáticamente al impuesto con código "OTR" (Otros Impuestos).'
                ],
                steps: [
                    { number: 1, title: 'Identifica el cargo o impuesto', description: 'En Cargos e Impuestos, comprueba si ya existe el concepto y pulsa Nuevo Cargo/Impuesto para registrarlo.', image: 'MAE-10' },
                    { number: 2, title: 'Completa el formulario', description: 'Indica el código, el nombre y el tipo de cálculo. Comprueba si el valor corresponde a un porcentaje o a un importe fijo.', image: 'alta-10', caption: 'Ejemplo de la pantalla de registro.' },
                    { number: 3, title: 'Verifica el registro', description: 'Pulsa Confirmar Registro. Busca nuevamente el código y comprueba que los datos sean correctos.' }
                ]
            },
            {
                code: 'MAE-11',
                masterCode: 'Combo',
                name: 'Maestro de Combos y Paquetes',
                summary: 'Agrupación de múltiples productos en paquetes promocionales con cupos.',
                concept: 'Permite empaquetar vuelo + hotel + seguro bajo una tarifa combo preferencial.',
                fields: [
                    { name: 'Nombre Combo', type: 'Texto', description: 'Ej. Cancún Todo Incluido 5 Días.' },
                    { name: 'Cupos Disponibles', type: 'Numérico', description: 'Cantidad de cupos inventariados para el paquete.' }
                ],
                steps: [
                    { number: 1, title: 'Diseñar Combo', description: 'En la pestaña "Combos", cree el paquete y asocie los productos que lo integran.' }
                ]
            },
            {
                code: 'MAE-12',
                masterCode: 'Currency',
                name: 'Maestro de Monedas y Divisas',
                summary: 'Administración de divisas (COP, USD, EUR) y sus tasas de cambio operativas.',
                concept: 'Gestión multimoneda para realizar cotizaciones y facturas en moneda extranjera.',
                fields: [
                    { name: 'Código Moneda', type: 'Texto (3 letras)', description: 'COP, USD, EUR.' },
                    { name: 'Tasa de Cambio', type: 'Decimal', description: 'Valor de conversión respecto a la moneda base.' }
                ],
                steps: [
                    { number: 1, title: 'Actualizar Tasa', description: 'En la pestaña "Monedas", ajuste la tasa de cambio vigente.' }
                ]
            },
            {
                code: 'MAE-13',
                masterCode: 'CreditCard',
                name: 'Maestro de Tarjetas de Crédito',
                summary: 'Registro y validación de franquicias de tarjetas de crédito (Visa, Mastercard, Amex, Diners, etc.) asociadas a los pagos.',
                concept: 'Administra las franquicias de tarjetas de crédito y sus códigos de 2 letras (ej. VI, MC, AX, DC). Al ingresar referencias de pago con tarjeta en facturación (ej. VI0000000000007023), el sistema extrae automáticamente las 2 primeras letras como código de franquicia, las valida contra este maestro y asigna el ID de la tarjeta correspondiente.',
                fields: [
                    { name: 'Código Franquicia', type: 'Texto (2 letras)', description: 'VI (Visa), MC (Mastercard), AX (Amex), DC (Diners).' },
                    { name: 'Nombre Franquicia', type: 'Texto', description: 'Visa, Mastercard, Diners, Amex.' }
                ],
                steps: [
                    { number: 1, title: 'Administrar Franquicia', description: 'En la pestaña "Tarjetas de Crédito", administre las franquicias y sus códigos asignados.' },
                    { number: 2, title: 'Validación en Pagos', description: 'En el modal de formas de pago de facturación, la referencia tipo "VI0000000000007023" separará automáticamente el código "VI" para seleccionar la tarjeta de crédito y el número "0000000000007023".' }
                ]
            },
            {
                code: 'MAE-14',
                masterCode: 'Payment',
                name: 'Maestro de Formas de Pago',
                summary: 'Configuración de modalidades de pago (Efectivo, Transferencia, Crédito).',
                concept: 'Especifica las alternativas de recaudación disponibles en facturación.',
                fields: [
                    { name: 'Nombre Medio', type: 'Texto', description: 'Efectivo, Consignación, Crédito 30 días.' }
                ],
                steps: [
                    { number: 1, title: 'Configurar Medio', description: 'En la pestaña "Formas de Pago", administre las opciones activas.' }
                ]
            },
            {
                code: 'MAE-14B',
                masterCode: 'InterfaceExtractParam',
                name: 'Parámetros de Extracción de Interfaces (PNR/GDS)',
                summary: 'Configuración dinámica de prefijos y constantes en archivos de interfaz (Amadeus, Sabre, Galileo) para extraer Cliente, Vendedor, Tiqueteador, Sucursal, Implante y Variables Adicionales del Sistema (ej. centro de costo, Fecha de Facturación).',
                concept: 'Permite definir prefijos constantes como RM*NC-, RM*VE-, RM*TK-, RM*SUC-, RM*IMP-, RM*CC- o seleccionar cualquier Variable Adicional (MasterVariable) para indicarle al sistema la ubicación exacta de los datos de facturación en el archivo PNR sin modificar código fuente. Al importar la reserva, las casillas de variables adicionales se marcarán y diligenciarán automáticamente.',
                fields: [
                    { name: 'Interfaz GDS', type: 'Selección', description: 'Sistema emisor del archivo (Amadeus, Sabre, Galileo, etc.).' },
                    { name: 'Campo o Variable Adicional', type: 'Selección / Botones', description: 'Campos fijos (Client, Seller, TicketPrinter, Branch, Implant) o cualquier Variable Adicional (ej. centro de costo).' },
                    { name: 'Prefijo en Archivo', type: 'Texto', description: 'Constante previa al valor deseado (ej. RM*NC- para Cliente, RM*CC- para Centro de Costo).' },
                    { name: 'Delimitador', type: 'Texto', description: 'Caracter separador de fin de campo (ej. - o /).' }
                ],
                steps: [
                    { number: 1, title: 'Acceder a Extracción Interfaces', description: 'En /dashboard/settings, haga clic en la pestaña "Extracción Interfaces".' },
                    { number: 2, title: 'Configurar Regla de Extracción', description: 'Seleccione la interfaz (ej. Amadeus), escoja un campo fijo o una Variable Adicional (ej. centro de costo) y defina su prefijo en el archivo (ej. RM*CC-).' },
                    { number: 3, title: 'Guardar y Procesar', description: 'Guarde la regla. Al importar reservas GDS en Facturación, las Variables Adicionales se autocompletarán de inmediato.' }
                ]
            },
            {
                code: 'MAE-15',
                masterCode: 'Countries',
                name: 'Maestro de Países',
                summary: 'Catálogo de países para la clasificación de destinos y clientes.',
                concept: 'Base geográfica de países para itinerarios y reportes de producción por destino.',
                fields: [
                    { name: 'Código País', type: 'Texto', description: 'Código ISO del país (ej. CO, US, ES).' },
                    { name: 'Nombre País', type: 'Texto', description: 'Nombre oficial del país.' }
                ],
                steps: [
                    { number: 1, title: 'Gestionar País', description: 'En la pestaña "Países", consulte o edite la lista geográfica.' }
                ]
            },
            {
                code: 'MAE-16',
                masterCode: 'Cities',
                name: 'Maestro de Ciudades',
                summary: 'Catálogo de ciudades vinculadas a sus respectivos países.',
                concept: 'Clasificación de destinos de viaje e infraestructuras turísticas.',
                fields: [
                    { name: 'Nombre Ciudad', type: 'Texto', description: 'Nombre de la ciudad de origen o destino.' }
                ],
                steps: [
                    { number: 1, title: 'Gestionar Ciudad', description: 'En la pestaña "Ciudades", adicione o edite ciudades del catálogo.' }
                ]
            },
            {
                code: 'MAE-17',
                masterCode: 'Airports',
                name: 'Maestro de Aeropuertos',
                summary: 'Catálogo de aeropuertos del mundo con sus códigos IATA.',
                concept: 'Utilizado en los itinerarios de vuelos de las cotizaciones (ej. BOG, MIA, MAD).',
                fields: [
                    { name: 'Código IATA', type: 'Texto (3 letras)', description: 'Código oficial del aeropuerto (ej. BOG).' },
                    { name: 'Nombre Aeropuerto', type: 'Texto', description: 'Nombre de la terminal aérea.' }
                ],
                steps: [
                    { number: 1, title: 'Gestionar Aeropuerto', description: 'En la pestaña "Aeropuertos", registre códigos IATA adicionales.' }
                ]
            },
            {
                code: 'MAE-18',
                masterCode: 'TicketType',
                name: 'Maestro de Tipos de Tiquete',
                summary: 'Clasificación de boletos aéreos (Nacional, Internacional, EMD, Fee).',
                concept: 'Define el tipo de emisión aérea para efectos de liquidación contable.',
                fields: [
                    { name: 'Nombre Tipo', type: 'Texto', description: 'Tiquete Nacional, Tiquete Internacional, EMD.' }
                ],
                steps: [
                    { number: 1, title: 'Configurar Tipo', description: 'En la pestaña "Tipos Tiquete", administre las categorías de boletos.' }
                ]
            },
            {
                code: 'MAE-19',
                masterCode: 'QuotationState',
                name: 'Maestro de Estados de Cotización',
                summary: 'Definición del flujo de estados (Nuevo, Aprobado, Facturado, Cancelado).',
                concept: 'Determina las etapas del ciclo de vida comercial de una propuesta.',
                fields: [
                    { name: 'Nombre Estado', type: 'Texto', description: 'Denominación del estado comercial.' }
                ],
                steps: [
                    { number: 1, title: 'Gestionar Estado', description: 'En la pestaña "Estados Cotiz.", consulte el flujo de aprobaciones.' }
                ]
            },
            {
                code: 'MAE-20',
                masterCode: 'QuotationFormat',
                name: 'Maestro de Formatos de Cotización',
                summary: 'Plantillas de diseño para la exportación de propuestas en PDF o Excel.',
                concept: 'Permite personalizar la presentación estética y logos de los presupuestos.',
                fields: [
                    { name: 'Nombre Plantilla', type: 'Texto', description: 'Formato Corporativo, Formato Ejecutivo.' }
                ],
                steps: [
                    { number: 1, title: 'Diseñar Formato', description: 'En la pestaña "Formatos Cotiz.", cargue plantillas HTML o Excel.' }
                ]
            },
            {
                code: 'MAE-21',
                masterCode: 'Equivalences',
                name: 'Maestro de Equivalencias de Interfaces',
                summary: 'Homologación de códigos entre sistemas GDS y contabilidad Zeus ERP.',
                concept: 'Permite traducir códigos de aerolíneas u hoteles de Amadeus/Sabre a los códigos del ERP.',
                fields: [
                    { name: 'Código Origen', type: 'Texto', description: 'Código en el sistema GDS.' },
                    { name: 'Código ERP', type: 'Texto', description: 'Código equivalente en Zeus ERP.' }
                ],
                steps: [
                    { number: 1, title: 'Mapear Equivalencia', description: 'En la pestaña "Equivalencias", asocie los códigos entre sistemas.' }
                ]
            },
            {
                code: 'MAE-22',
                masterCode: 'MasterVariable',
                name: 'Maestro de Variables Adicionales',
                summary: 'Campos personalizados obligatorios para clientes o productos específicos.',
                concept: 'Permite solicitar datos adicionales (Centro de Costos, Pasaje Frecuente) en la cotización.',
                fields: [
                    { name: 'Nombre Variable', type: 'Texto', description: 'Nombre del campo adicional requerido.' }
                ],
                steps: [
                    { number: 1, title: 'Crear Variable', description: 'En la pestaña "Variables Adic.", configure los campos personalizados.' }
                ]
            },
            {
                code: 'MAE-23',
                masterCode: 'SystemParameter',
                name: 'Maestro de Parámetros del Sistema',
                summary: 'Variables de configuración global organizadas en sub-pestañas categóricas (SQL Server, Tarifa Administrativa, Licencia y General).',
                concept: 'Administra configuraciones globales agrupadas dinámicamente en sub-pestañas: SQL Server (conexión y exportación automática Zeus ERP), Tarifa Administrativa (rangos y cobros), Licencia (NIT, Razón Social y claves cifradas) y General (tasa IATA, país, etc.).',
                fields: [
                    { name: 'Categorías (Sub-pestañas)', type: 'Navegación', description: 'Permite filtrar parámetros entre SQL Server, Tarifa Administrativa, Licencia, General y Todos.' },
                    { name: 'Código Parámetro', type: 'Texto', description: 'Identificador técnico único del parámetro.' },
                    { name: 'Nombre descriptivo', type: 'Texto', description: 'Nombre funcional del parámetro.' },
                    { name: 'Valor Parámetro', type: 'Texto / JSON', description: 'Valor activo o configuración en formato texto o JSON.' }
                ],
                steps: [
                    { number: 1, title: 'Filtrar por Categoría', description: 'Seleccione la sub-pestaña deseada ("SQL Server", "Tarifa Administrativa", "Licencia" o "General") para ubicar rápidamente la variable a modificar.' },
                    { number: 2, title: 'Ajustar Parámetro', description: 'Haga clic en el botón de edición para actualizar el valor global correspondiente.' }
                ]
            },
            {
                code: 'MAE-24',
                masterCode: 'SystemLog',
                name: 'Maestro de Logs del Sistema y Auditoría',
                summary: 'Historial de auditoría de eventos, inicios de sesión y cambios de datos.',
                concept: 'Registra los eventos realizados por los usuarios para efectos de seguridad e inspección.',
                fields: [
                    { name: 'Usuario / Acción', type: 'Texto', description: 'Colaborador que ejecutó la acción y descripción del evento.' }
                ],
                steps: [
                    { number: 1, title: 'Auditar Eventos', description: 'En la pestaña "Logs del Sistema", revise la bitácora de actividad.' }
                ]
            },
            {
                code: 'MAE-25',
                masterCode: 'SiteModules',
                name: 'Administración de Módulos del Sitio',
                summary: 'Interruptores para activar o desactivar menús y pestañas maestras.',
                concept: 'Permite habilitar o deshabilitar opciones del sistema en tiempo real. Las opciones desactivadas no aparecerán en la navegación ni en este manual.',
                fields: [
                    { name: 'Interruptor Módulo', type: 'Switch', description: 'Activa o desactiva la visibilidad del módulo o maestro.' }
                ],
                steps: [
                    { number: 1, title: 'Conmutar Módulo', description: 'En la pestaña "Módulos del Sitio", active o apague los módulos requeridos.' }
                ]
            },
            {
                code: 'MAE-26',
                masterCode: 'Role',
                name: 'Maestro de Roles y Control de Acceso (RBAC)',
                summary: 'Administración de roles personalizados, matriz de permisos por módulos, las 25 pestañas maestras y botones de acción.',
                concept: 'Permite definir perfiles de acceso granulares para los colaboradores de la agencia. Permite habilitar o deshabilitar módulos completos, pestañas maestras específicas y acciones como "Facturar / Enviar a Zeus", "Crear Cotización", "Exportar Excel" o "Ejecutar SPs". Detección e inclusión automática de nuevas funcionalidades creadas.',
                fields: [
                    { name: 'Nombre del Rol', type: 'Texto', description: 'Nombre identificador del perfil de acceso (ej. Asesor Comercial, Contador, Auxiliar).' },
                    { name: 'Descripción Funcional', type: 'Texto', description: 'Breve explicación del alcance del perfil.' },
                    { name: 'Pestaña Módulos Principales', type: 'Switches', description: 'Activa o desactiva pantallas principales (Cotizaciones, Facturación, Reportes, SPs, Ajustes).' },
                    { name: 'Pestaña Pestañas Maestras', type: 'Switches', description: 'Activa o desactiva individualmente la visibilidad de cualquiera de las 25 pestañas maestras de Ajustes.' },
                    { name: 'Pestaña Botones y Acciones', type: 'Switches Granulares', description: 'Autoriza o restringe la ejecución de acciones específicas como Facturar a Zeus, Editar o Duplicar.' }
                ],
                businessRules: [
                    'Los cambios aplicados a un rol surten efecto de forma inmediata para todos los usuarios vinculados al mismo.',
                    'Un rol no puede ser eliminado si posee usuarios asignados.'
                ],
                steps: [
                    { number: 1, title: 'Abrir pestaña Roles y Permisos', description: 'En Ajustes (/dashboard/settings), seleccione la pestaña "Roles y Permisos".' },
                    { number: 2, title: 'Crear o Editar Rol', description: 'Haga clic en "+ Crear Nuevo Rol", ingrese el nombre y configure la matriz de permisos deseada.' },
                    { number: 3, title: 'Asignar Rol a Usuario', description: 'En la pestaña "Usuarios", edite el colaborador deseado y asigne su nuevo rol en la lista desplegable.' }
                ]
            },
            {
                code: 'MAE-27',
                masterCode: 'DocumentResolution',
                name: 'Maestro de Resoluciones de Documentos',
                summary: 'Configuración de números de resolución DIAN/ERP por Sucursal e Implante con regla de resolución activa única.',
                concept: 'Permite registrar la autorización de numeración de la DIAN o del sistema ERP Zeus indicando la sucursal, implante opcional, número de resolución, prefijo, rangos autorizados (inicial/final) y fechas de vencimiento. Garantiza que solo pueda existir una resolución activa para la misma combinación de sucursal e implante.',
                fields: [
                    { name: 'Sucursal', type: 'Selección Obligatoria', description: 'Sucursal asignada a la resolución.' },
                    { name: 'Implante', type: 'Selección Opcional', description: 'Implante específico o global para todas las unidades.' },
                    { name: 'Número de Resolución', type: 'Texto', description: 'Número oficial otorgado por la DIAN o ERP.' },
                    { name: 'Rango de Numeración', type: 'Numérico', description: 'Numeración inicial y final autorizada.' },
                    { name: 'Prefijo y Vencimiento', type: 'Texto / Fechas', description: 'Prefijo oficial del documento y fecha límite de vigencia.' },
                    { name: 'Resolución Activa', type: 'Switch', description: 'Al activarla, desactiva automáticamente cualquier otra resolución previamente activa para la misma sucursal/implante.' }
                ],
                businessRules: [
                    'Solo puede haber una resolución marcada como activa por cada combinación de sucursal e implante.',
                    'Al registrar una nueva resolución activa, la base de datos desactiva de forma automática la anterior.'
                ],
                steps: [
                    { number: 1, title: 'Acceder a Resoluciones', description: 'En el menú Ajustes del sistema, haga clic en la pestaña "Resoluciones".' },
                    { number: 2, title: 'Registrar Resolución', description: 'Haga clic en "+ Nuevo", seleccione la sucursal, digite el número de resolución, rango y fecha de vencimiento.' }
                ]
            },
            {
                code: 'MAE-28',
                masterCode: 'TransactionConsecutive',
                name: 'Maestro de Consecutivos de Transacciones',
                summary: 'Control atómico del punto de inicio y secuencia de transacciones (Facturas, Notas Crédito, Cotizaciones).',
                concept: 'Permite definir en qué número inician las secuencias de transacciones (Factura, Nota Crédito, Cotización, etc.), asignando un prefijo predeterminado y manteniendo un incremento atómico y veloz libre de colisiones.',
                fields: [
                    { name: 'Tipo de Transacción', type: 'Texto (Código)', description: 'Identificador del tipo de documento (ej. INVOICE, CREDIT_NOTE, QUOTATION).' },
                    { name: 'Descripción', type: 'Texto', description: 'Nombre claro de la operación (ej. Facturación Electrónica de Venta).' },
                    { name: 'Prefijo y Número Inicial', type: 'Texto / Numérico', description: 'Prefijo predeterminado y número de partida de la secuencia.' },
                    { name: 'Consecutivo Actual', type: 'Numérico', description: 'Número de la siguiente transacción que será emitida por el sistema.' }
                ],
                businessRules: [
                    'La asignación de consecutivos utiliza la función fnObtenerSiguienteConsecutivo con bloqueo a nivel de fila para garantizar rendimiento máximo sin duplicados.'
                ],
                steps: [
                    { number: 1, title: 'Acceder a Consecutivos', description: 'En el menú Ajustes del sistema, seleccione la pestaña "Consecutivos".' },
                    { number: 2, title: 'Configurar Tipo de Transacción', description: 'Haga clic en "+ Nuevo", ingrese el código de transacción, descripción, prefijo y consecutivo de inicio.' }
                ]
            },
            {
                code: 'MAE-29',
                masterCode: 'ZeusTextConfiguration',
                name: 'Parametrización Dinámica de Textos para Zeus ERP (Descripción y Observaciones)',
                summary: 'Configuración dinámica del contenido enviado a Zeus ERP en la Descripción de Ítems (ds_descrip) y Observaciones (ds_observacion).',
                concept: 'Permite a cada empresa seleccionar qué campos de Korex se incorporan al enviar cotizaciones y facturas a Zeus ERP, definiendo su orden de aparición, etiquetas personalizadas (ej. Desde, Hasta, Aerolínea), separadores (ej. " - ", " | ") y visualizando una vista previa en tiempo real. Conserva 100% las observaciones originales y omite automáticamente campos sin información.',
                fields: [
                    { name: 'Descripción de Ítems', type: 'Configuración Dinámica', description: 'Selección de campos (Descripción Manual, Fechas, Proveedor, Prestador, Nacionalidad, Pasajero, Destino, Reserva), etiquetas y orden.' },
                    { name: 'Observaciones', type: 'Configuración Dinámica', description: 'Selección de datos complementarios a anexar a las observaciones existentes (Cotización, Factura, Pasajero, Proveedor, etc.).' },
                    { name: 'Separadores', type: 'Texto / Presets', description: 'Separador entre fragmentos (ej: " - ", " | ", ", ").' },
                    { name: 'Vista Previa en Vivo', type: 'Simulación en Tiempo Real', description: 'Muestra en pantalla el resultado exacto del texto que será recibido por Zeus ERP.' }
                ],
                businessRules: [
                    'Los campos sin información se omiten limpiamente sin generar etiquetas vacías ni separadores duplicados.',
                    'Las observaciones originales digitadas por el asesor siempre se conservan al inicio sin ser reemplazadas.',
                    'Las longitudes máximas son validadas automáticamente para cumplir con los esquemas de Zeus ERP (ds_descrip y ds_observacion).'
                ],
                steps: [
                    { number: 1, title: 'Acceder a Parámetros', description: 'En Configuración del Sistema, seleccione la pestaña "Parámetros" y luego la sub-pestaña "Exportación Zeus (Campos y Textos)".' },
                    { number: 2, title: 'Personalizar Campos y Etiquetas', description: 'Active o desactive los switches, modifique las etiquetas en los campos de texto, cambie el orden con las flechas y ajuste el separador deseado.' },
                    { number: 3, title: 'Verificar y Guardar', description: 'Revise la vista previa en vivo y haga clic en "Guardar Configuración".' }
                ]
            }
        ]
    },
    {
        id: 'sqlserver-deployment',
        title: 'Despliegue e Instalación SQL Server',
        iconName: 'Database',
        category: 'Infraestructura y Despliegue',
        description: 'Manual de procedimiento para la instalación, restauración de base de datos en blanco (.BAK), migración desde PostgreSQL y actualización en SQL Server.',
        overview: 'Este módulo guía el despliegue del sistema con Microsoft SQL Server. Cumple la regla estricta de que el instalador de la aplicación NUNCA ejecuta CREATE DATABASE ni requiere permisos de creación de base de datos. Entrega 6 componentes independientes incluyendo la base en blanco estructurada (.BAK) para clientes nuevos y las herramientas independientes de migración y auditoría de integridad.',
        procedures: [
            {
                code: 'SQL-01',
                name: 'Despliegue Inicial para Clientes Nuevos (Restauración .BAK)',
                summary: 'Restauración del backup en blanco Korex_SQLServer_Inicial_1.0.bak y validación con el instalador de la aplicación.',
                concept: 'El cliente o infraestructura restaura la base de datos estructurada en blanco en SQL Server y asigna un usuario con rol db_owner. Posteriormente ejecuta el instalador Korex_SQLServer_Setup.exe indicando los datos de conexión.',
                fields: [
                    { name: 'Archivo Backup (.BAK)', type: 'Archivo de Sistema', description: 'Korex_SQLServer_Inicial_1.0.bak con la estructura T-SQL completa y semillas sin datos de clientes.' },
                    { name: 'Servidor / Host', type: 'IP / Nombre Red', description: 'Nombre o IP del servidor SQL Server (ej. 192.168.1.50 o 127.0.0.1).' },
                    { name: 'Instancia', type: 'Texto', description: 'Nombre de la instancia de SQL Server (si aplica).' },
                    { name: 'Puerto', type: 'Numérico', description: 'Puerto de comunicación TCP/IP (por defecto 1433).' },
                    { name: 'Base de Datos', type: 'Texto', description: 'Nombre de la base de datos restaurada (ej. Korex_colaereo).' },
                    { name: 'Usuario / Clave', type: 'Credenciales SQL', description: 'Usuario de SQL Server con rol db_owner sobre la base de datos.' }
                ],
                businessRules: [
                    'El instalador NO ejecuta CREATE DATABASE ni requiere permisos administrativos de creación de base de datos.',
                    'La base de datos debe ser restaurada y configurada previamente en SQL Server antes de ejecutar el instalador.'
                ],
                steps: [
                    { number: 1, title: 'Copiar y Restaurar Backup .BAK', description: 'Copie Korex_SQLServer_Inicial_1.0.bak al servidor de SQL Server y restaure la base desde SSMS (RESTORE DATABASE).' },
                    { number: 2, title: 'Crear Usuario y Permisos', description: 'Cree el usuario korex_user en SQL Server con autenticación mixta y asígnele el rol db_owner en la base restaurada.' },
                    { number: 3, title: 'Ejecutar Instalador de la Aplicación', description: 'Ejecute Korex_SQLServer_Setup.exe, ingrese las credenciales de conexión y complete la validación del servicio.' }
                ]
            },
            {
                code: 'SQL-02',
                name: 'Migración y Auditoría de Datos Operativos (PostgreSQL -> SQL Server)',
                summary: 'Traslado independiente de información operacional desde PostgreSQL a SQL Server y auditoría de integridad.',
                concept: 'Herramienta de migración para clientes existentes que opera de forma secuencial conservando la concordancia de IDs con IDENTITY_INSERT ON y verificando 0 discrepancias de datos.',
                fields: [
                    { name: 'Ejecutable de Migración', type: 'Script Node.js / Batch', description: 'Ejecutar_Migracion_SQLServer.bat o node deploy/migrate_pg_to_sqlserver.js.' },
                    { name: 'Auditor de Integridad', type: 'Script Auditor', description: 'node deploy/validate_migration.js' }
                ],
                businessRules: [
                    'El migrador activa automáticamente IDENTITY_INSERT ON para preservar exactamente los mismos IDs de cotizaciones, facturas, clientes y usuarios.',
                    'El auditor de integridad compara tabla por tabla los conteos y sumatorias emitiendo un reporte de MATCH PERFECTO.'
                ],
                steps: [
                    { number: 1, title: 'Restaurar Base en Blanco', description: 'Restaure el backup Korex_SQLServer_Inicial_1.0.bak en el servidor de destino SQL Server.' },
                    { number: 2, title: 'Ejecutar Migrador con 1 Clic', description: 'Ejecute el script Ejecutar_Migracion_SQLServer.bat en el servidor para trasladar la información operacional y correr el auditor de integridad.' },
                    { number: 3, title: 'Configurar Aplicación', description: 'Ejecute el instalador o actualizador de la aplicación apuntando a la base de datos SQL Server recién migrada.' }
                ]
            },
            {
                code: 'SQL-03',
                name: 'Actualización Idempotente para Clientes en Producción (ActualizadorSERVER.sql)',
                summary: 'Aplicación segura de actualizaciones de esquema, tablas, semillas y procedimientos sin borrar datos de clientes.',
                concept: 'Permite actualizar clientes existentes que ya corren sobre SQL Server hacia nuevas versiones de la plataforma mediante un script T-SQL 100% idempotente (ActualizadorSERVER.sql).',
                fields: [
                    { name: 'Script Actualizador T-SQL', type: 'Archivo SQL', description: 'ActualizadorSERVER.sql con alteraciones DDL seguras e inyección de nuevos SPs.' },
                    { name: 'Ejecutor de Actualizaciones', type: 'Script / Ejecutable', description: 'GenerarActualizadorSqlServer.bat o node deploy/update_db_sqlserver.js.' }
                ],
                businessRules: [
                    'El actualizador T-SQL verifica la existencia de cada columna, tabla o parámetro (IF NOT EXISTS) antes de crearlo.',
                    'Los procedimientos almacenados se reemplazan limpiamente sin alterar ni eliminar registros contables ni datos operativos.'
                ],
                steps: [
                    { number: 1, title: 'Generar Paquete Actualizador', description: 'Ejecute GenerarActualizadorSqlServer.bat para compilar el script ActualizadorSERVER.sql y verificar la suite.' },
                    { number: 2, title: 'Ejecutar Actualización en Producción', description: 'Corra node deploy/update_db_sqlserver.js o el ejecutable entregado indicando las credenciales de la base SQL Server en producción.' }
                ]
            }
        ]
    },
    {
        id: 'diagnostics',
        title: 'Trazabilidad y Diagnóstico del Sistema',
        iconName: 'Activity',
        category: 'Administración y Soporte',
        description: 'Módulo transversal de auditoría técnica, diagnóstico de errores e inspección paso a paso de transacciones y procedimientos almacenados.',
        overview: 'El módulo de Trazabilidad y Diagnóstico permite registrar y reconstruir con precisión de milisegundos todo el recorrido de una transacción o proceso en el sistema (Usuario ➔ Pantalla ➔ Acción ➔ Proceso ➔ SP/API ➔ Parámetros Enmascarados ➔ Resultado/Error). Genera un código único por transacción (TRC-YYYYMMDD-XXXXXX) para agilizar el soporte técnico y la resolución de incidencias.',
        procedures: [
            {
                code: 'TRC-01',
                name: 'Configuración del Nivel de Trazabilidad Activo',
                summary: 'Activación y selección del nivel de detalle de auditoría sin reiniciar la aplicación.',
                concept: 'Permite configurar dinámicamente el nivel de registro (OFF, BASIC, DETAILED, DIAGNOSTIC) para controlar el volumen de I/O y profundizar el diagnóstico en casos de soporte.',
                fields: [
                    { name: 'OFF (Desactivado)', type: 'Modo por Defecto', description: 'Desactiva el registro detallado para garantizar 0 sobrecarga en producción.' },
                    { name: 'BASIC', type: 'Modo Básico', description: 'Registra únicamente errores no capturados y transacciones fallidas.' },
                    { name: 'DETAILED', type: 'Modo Detallado', description: 'Registra acciones de usuario, llamadas a APIs y SPs principales.' },
                    { name: 'DIAGNOSTIC', type: 'Modo Diagnóstico Profundo', description: 'Registra la traza interna paso a paso con duraciones en ms y metadatos.' }
                ],
                businessRules: [
                    'El enmascaramiento automático protege contraseñas, tokens y datos sensibles sustituyéndolos por ***MASKED***.',
                    'El soporte multibase garantiza el mismo comportamiento en PostgreSQL y SQL Server.'
                ],
                steps: [
                    { number: 1, title: 'Acceder a Trazabilidad y Diagnóstico', description: 'Ingrese al menú lateral -> Trazabilidad y Diagnóstico.' },
                    { number: 2, title: 'Seleccionar Nivel de Trazabilidad', description: 'Haga clic en la tarjeta del nivel deseado (ej. DIAGNOSTIC para investigar una falla).' }
                ]
            },
            {
                code: 'TRC-02',
                name: 'Inspección de Línea de Tiempo e Informe de Diagnóstico',
                summary: 'Búsqueda por código TRC-..., reconstrucción cronológica e inspección técnica de eventos.',
                concept: 'Permite consultar el recorrido completo de una transacción paso a paso e inspeccionar los parámetros de entrada, mensajes de error y stack traces.',
                fields: [
                    { name: 'Código de Traza (TRC-...)', type: 'Texto / Identificador', description: 'Identificador único entregado por el sistema o reporte de error.' },
                    { name: 'Filtro por Módulo', type: 'Texto', description: 'Filtra sesiones por módulo (ej. Cotizaciones, Facturación).' },
                    { name: 'Exportar Informe (.json)', type: 'Archivo Descargable', description: 'Genera un reporte técnico de diagnóstico en formato JSON para el equipo de soporte.' }
                ],
                businessRules: [
                    'La vista de línea de tiempo muestra la hora exacta y duración en milisegundos de cada paso del proceso.',
                    'Al presionar Exportar Informe, se descargará un archivo JSON consolidado con el resumen y todos los eventos técnicos.'
                ],
                steps: [
                    { number: 1, title: 'Buscar Código de Traza', description: 'Ingrese el código TRC-... en el buscador superior y presione Enter.' },
                    { number: 2, title: 'Abrir Inspección Técnica', description: 'Haga clic en el botón Inspeccionar de la sesión deseada para abrir la línea de tiempo.' },
                    { number: 3, title: 'Descargar Informe', description: 'Haga clic en Exportar Informe (.json) para adjuntar la evidencia técnica al ticket de soporte.' }
                ]
            }
        ]
    },
    {
        id: 'zeus-variables-integration',
        title: 'Integración de Variables Adicionales con Zeus ERP',
        iconName: 'Layers',
        category: 'Integraciones y Exportación ERP',
        description: 'Manual de funcionamiento para la homologación y transferencia automática de variables adicionales y datos dinámicos hacia Zeus ERP.',
        overview: 'Permite que todas las variables dinámicas parametrizadas en AgenciasNew/Korex (como AREAT, centros de costo, solicitantes, proyectos u otros datos adicionales) se transmitan automáticamente a Zeus ERP durante la exportación de facturas y cotizaciones, insertándose en VariableDatosMaestro y quedando visibles inmediatamente en la ventana de "Datos Adicionales" de Zeus ERP.',
        procedures: [
            {
                code: 'VAR-01',
                name: 'Parametrización y Homologación de Variables Adicionales',
                summary: 'Configuración de variables en Korex para su emparejamiento automático con el catálogo de Zeus ERP.',
                concept: 'El sistema empareja las variables por código, nombre o descripción contra dbo.VariableDefinicion en Zeus ERP, asignando el maestro correspondiente (IDEN=37 Facturación Servicios, IDEN=35 Tiquetes).',
                fields: [
                    { name: 'Código de Variable', type: 'Texto / Clave', description: 'Código identificador de la variable (ej. AREAT).' },
                    { name: 'Nombre / Descripción', type: 'Texto', description: 'Etiqueta o nombre de la variable adicional.' },
                    { name: 'Valor Asignado', type: 'Texto / Número / Fecha', description: 'Valor capturado en el producto de factura o cotización.' }
                ],
                businessRules: [
                    'Si la variable existe en VariableDefinicion de Zeus ERP, se asocia automáticamente al maestro y se inserta en VariableDatosMaestro con su tipo de dato (Varchar, Numeric, Date).',
                    'Para servicios, el CódigoMaestro corresponde al consecutivo de variables adicionales (cd_Consecutivo_VariablesAdicionales) generado en Fac_Servicios.',
                    'Para tiquetes, el CódigoMaestro corresponde al número del tiquete (cd_tiquete) generado en Tiquetes.'
                ],
                steps: [
                    { number: 1, title: 'Registrar Variables en Korex', description: 'Defina las variables adicionales requeridas en el maestro de variables y asígnelas a los productos de la cotización o factura.' },
                    { number: 2, title: 'Exportar Factura a Zeus ERP', description: 'Al presionar "Enviar a Zeus ERP", el proceso empaqueta las variables en el XML y ejecuta spFacturacionesCrear.' },
                    { number: 3, title: 'Consultar en Zeus ERP', description: 'Abra la factura o servicio en Zeus ERP y haga clic en "Datos Adicionales" para verificar los valores sincronizados.' }
                ]
            }
        ]
    },
    {
        id: 'performance-protection',
        title: 'Monitoreo Autónomo y Protección del Rendimiento',
        iconName: 'Activity',
        category: 'Diagnóstico, Rendimiento y Mantenimiento',
        description: 'Manual de funcionamiento del motor de análisis de rendimiento, telemetría de consultas y SPs, índices faltantes y líneas base.',
        overview: 'El módulo y motor de Rendimiento de Korex evalúa de manera continua y proactiva el comportamiento de las bases de datos (PostgreSQL y SQL Server), identificando cuellos de botella, índices faltantes mediante catálogos/DMVs, acumulación de dead tuples o páginas no usadas, y variaciones respecto a la línea base histórica (.performance_baseline.json). Cuenta con 4 modos operacionales (monitor, recommend, optimize, maintenance) con política estricta de no realizar cambios destructivos desatendidos.',
        procedures: [
            {
                code: 'PERF-01',
                name: 'Ejecución del Análisis y Diagnóstico de Rendimiento',
                summary: 'Generación del diagnóstico de volumen, tiempos de SPs y recomendaciones de optimización.',
                concept: 'El motor mide las duraciones reales de las consultas más frecuentes, analiza los índices activos y faltantes, y emite un reporte interactivo clasificado por impacto.',
                fields: [
                    { name: 'Motor Objetivo', type: 'PostgreSQL / SQL Server', description: 'Motor de base de datos a analizar con aislamiento estricto.' },
                    { name: 'Modo de Operación', type: 'monitor | recommend | optimize | maintenance', description: 'Nivel de intervención del motor (solo lectura, recomendaciones o refresco de estadísticas).' },
                    { name: 'Reporte HTML Sanitizado', type: 'Archivo en Diagnosticos/', description: 'Informe interactivo con métricas de tablas, SPs e índices sin exponer credenciales.' }
                ],
                businessRules: [
                    'Queda estrictamente prohibido ejecutar operaciones destructivas (DROP INDEX/DROP TABLE) de forma automática.',
                    'El modo maintenance únicamente ejecuta tareas seguras como ANALYZE o sp_updatestats.',
                    'Los reportes generados están 100% sanitizados y libres de contraseñas o secretos de conexión.'
                ],
                steps: [
                    { number: 1, title: 'Ejecutar Suite o Motor', description: 'Ejecute node scripts/korex_performance_engine.js --engine=postgres --mode=recommend o mediante el wrapper PowerShell deploy/Korex_Performance_Engine.ps1.' },
                    { number: 2, title: 'Revisar Informe en Diagnósticos', description: 'Abra el archivo HTML generado en la carpeta Diagnosticos/ para evaluar las oportunidades de mejora y tiempos de ejecución.' },
                    { number: 3, title: 'Aplicar Mantenimiento Seguro', description: 'Para actualizar estadísticas desactualizadas, ejecute el motor con el parámetro --mode=maintenance.' }
                ]
            }
        ]
    },
    {
        id: 'execution-fallback',
        title: 'Estrategia de Ejecución y Fallback (Service + Task Scheduler)',
        iconName: 'Server',
        category: 'Infraestructura, Servicios y Contingencia',
        description: 'Manual de funcionamiento de la arquitectura dual de ejecución de Korex mediante Windows Service o Windows Task Scheduler.',
        overview: 'Korex no depende exclusivamente de los Servicios de Windows. Cuando las directivas corporativas de seguridad o restricciones de permisos bloquean la creación o el inicio del servicio, el instalador activa automáticamente Windows Task Scheduler (tarea programada ONSTART con privilegios elevados) para arrancar el servidor Next.js Standalone, manteniendo IIS + ARR como reverse proxy y preservando el mecanismo activo en todas las actualizaciones posteriores.',
        procedures: [
            {
                code: 'EXEC-01',
                name: 'Gestión y Diagnóstico de Mecanismos de Ejecución',
                summary: 'Inspección del mecanismo activo (WINDOWS_SERVICE o TASK_SCHEDULER) y administración de contingencias.',
                concept: 'Permite identificar qué mecanismo está controlando el proceso backend de Korex y ejecutar tareas de inicio, detención, reinicio o cambio controlado sin alterar las bases de datos ni el proxy IIS.',
                fields: [
                    { name: 'Mecanismo Activo', type: 'WINDOWS_SERVICE / TASK_SCHEDULER', description: 'Mecanismo registrado en .env y activo en el sistema operativo.' },
                    { name: 'Nombre de Tarea / Servicio', type: 'Texto Identificador', description: 'Korex_NextJS / Korex SQLServer - Startup.' },
                    { name: 'Puerto Backend', type: 'Puerto TCP (3001)', description: 'Puerto interno donde escucha Node.js para recibir el tráfico de IIS (ARR).' }
                ],
                businessRules: [
                    'Si el Servicio de Windows es bloqueado por políticas corporativas, el instalador pasa automáticamente a Task Scheduler sin declarar error fatal.',
                    'El actualizador conserva obligatoriamente el mecanismo activo sin forzar conversiones innecesarias.',
                    'Queda estrictamente prohibido intentar evadir políticas de seguridad desactivando antivirus o firewalls.'
                ],
                steps: [
                    { number: 1, title: 'Consultar Estado del Mecanismo', description: 'Ejecute powershell -File deploy/task_scheduler_manager.ps1 -Action Status para verificar la tarea programada o consulte services.msc.' },
                    { number: 2, title: 'Ejecutar Diagnóstico Completo', description: 'Ejecute powershell -File deploy/Korex_Diagnostics_Engine.ps1 -Mode Diagnostico para obtener el reporte HTML con el PID y estado de red.' },
                    { number: 3, title: 'Reiniciar el Backend', description: 'Utilice el comando -Action Restart en task_scheduler_manager.ps1 o Restart-Service según el mecanismo activo.' }
                ]
            }
        ]
    },
    {
        id: 'master-skill-governance',
        title: 'Gobernanza y Reglas Maestras (Skill Maestro ID: 74163)',
        iconName: 'ShieldCheck',
        category: 'Gobernanza, Aislamiento y Arquitectura',
        description: 'Manual de directrices maestras de desarrollo, instalación, actualización, aislamiento estricto y protección del entorno .env.',
        overview: 'El SKILL MAESTRO KOREX (ID: 74163) es el marco regulatorio central del sistema. Define la inviolabilidad absoluta del archivo .env en paquetes e instaladores, la creación de configuración desde cero en instalaciones nuevas, la preservación intocable de credenciales en actualizaciones, la parametrización limpia de integraciones externas (Zeus ERP) y el aislamiento total entre motores PostgreSQL y SQL Server.',
        procedures: [
            {
                code: 'GOV-01',
                name: 'Protección Inviolable del Entorno (.env) y Despliegue Limpio',
                summary: 'Garantía de que ningún paquete instalador contenga credenciales de desarrollo y que los actualizadores no alteren el .env del cliente.',
                concept: 'Asegura que los paquetes de distribución (RELEASE_KOREX y setups Inno Setup) nunca transporten variables de entorno locales de los desarrolladores, y que los actualizadores conserven intacta la configuración de producción del cliente.',
                fields: [
                    { name: 'DATABASE_PROVIDER', type: 'postgresql / sqlserver', description: 'Motor de base de datos activo y aislado.' },
                    { name: 'BaseSQLServer / ServidorSQLServer', type: 'Parámetros del Sistema', description: 'Parámetros de conexión a Zeus ERP sembrados vacíos para evitar conexiones prematuras.' },
                    { name: 'EnviarFacturasAutoSQLserver', type: '0 / 1', description: 'Parámetro de exportación automática sembrado en 0 (desactivado) por defecto.' }
                ],
                businessRules: [
                    'RELEASE_KOREX y los archivos .iss deben excluir estrictamente cualquier archivo .env.',
                    'El actualizador se detiene de inmediato si no encuentra el .env existente y nunca inyecta credenciales fallback por defecto.',
                    'Los procesos internos de Korex (importaciones, cotizaciones) nunca intentan conectar a Zeus ERP si no han sido expresamente parametrizados.'
                ],
                steps: [
                    { number: 1, title: 'Validar Suite Maestra', description: 'Ejecute node scripts/validate_master_skill_suite.js para auditar la inviolabilidad del .env y las reglas de aislamiento.' },
                    { number: 2, title: 'Generar Empaquetado Sanitizado', description: 'Ejecute powershell -File deploy/Generar_Empaquetado.ps1 para compilar y purgar archivos .env del paquete final.' },
                    { number: 3, title: 'Compilar Instaladores y Actualizadores', description: 'Ejecute GenerarSetupSqlServer.bat / GenerarActualizadorSqlServer.bat para producir los ejecutables finales verificados.' }
                ]
            }
        ]
    },
    {
        id: 'password-encryption-governance',
        title: 'Encriptación de Contraseñas SQL y Zeus ERP',
        iconName: 'Lock',
        category: 'Seguridad, Criptografía y Conectividad',
        description: 'Manual de funcionamiento del sistema de encriptación de contraseñas AES-256 en archivos .env y parámetros de conexión a Zeus ERP.',
        overview: 'Korex protege todas las credenciales de bases de datos mediante encriptación reversible AES-256 (tokens ENC(...)). Las conexiones a PostgreSQL y SQL Server desencriptan automáticamente las cadenas de conexión en memoria sin exponer claves en texto plano. La protección de la clave de Zeus ERP se gobierna mediante el parámetro general EncriptarClaves, permitiendo alternar el modo con sincronización automática.',
        procedures: [
            {
                code: 'SEC-01',
                name: 'Gestión y Cifrado de Contraseñas de Base de Datos y Zeus ERP',
                summary: 'Administración del parámetro EncriptarClaves y cifrado de contraseñas en .env y parámetros del sistema.',
                concept: 'Permite mantener la confidencialidad de las contraseñas de producción tanto en servidores locales como remotos, protegiendo las credenciales ante accesos no autorizados a archivos de configuración o tablas de base de datos.',
                fields: [
                    { name: 'EncriptarClaves', type: '0: Desactivado / 1: Activado', description: 'Parámetro general que determina si la contraseña de Zeus ERP se almacena cifrada en la base de datos.' },
                    { name: 'ClaveSQLServer', type: 'Texto / Token ENC(...)', description: 'Contraseña para la conexión externa de exportación a Zeus ERP.' },
                    { name: 'Token ENC(...)', type: 'Formato Criptográfico', description: 'Estructura ENC(vector_iv:texto_cifrado) procesada por el motor criptográfico AES-256.' }
                ],
                businessRules: [
                    'Si una contraseña en .env o en base de datos contiene formato ENC(...), el sistema la desencripta de forma transparente al conectar.',
                    'Al activar EncriptarClaves = 1, la contraseña de Zeus ERP se cifra automáticamente.',
                    'Al desactivar EncriptarClaves = 0, la contraseña de Zeus ERP se almacena en texto plano.',
                    'Las utilidades de línea de comandos (node scripts/encrypt_password.js) permiten cifrar contraseñas de forma desatendida.'
                ],
                steps: [
                    { number: 1, title: 'Activar Encriptación General', description: 'En Parámetros del Sistema, edite el parámetro EncriptarClaves y asigne el valor 1.' },
                    { number: 2, title: 'Cifrar Archivo .ENV Local', description: 'Ejecute node scripts/encrypt_password.js --env para convertir las contraseñas en texto plano a tokens ENC(...).' },
                    { number: 3, title: 'Validar Conectividad', description: 'Pruebe la conexión en /api/test-sqlserver o ejecute node scripts/validate_password_encryption_suite.js.' }
                ]
            }
        ]
    },
    {
        id: 'quotation-attachments-and-audit',
        title: 'Carga Masiva de Adjuntos y Auditoría de Cambios en Cotizaciones',
        iconName: 'History',
        category: 'Operaciones Comerciales y Auditoría',
        description: 'Manual de uso para la subida múltiple de archivos, descarga individual o comprimida en ZIP y consulta detallada del snapshot de cambios por versión en Cotizaciones.',
        overview: 'El sistema permite gestionar de forma masiva los archivos adjuntos (PDFs, imágenes, hojas de cálculo) vinculados a una cotización, con opciones para subir múltiples archivos simultáneamente y descargarlos de forma selectiva o en un paquete .ZIP consolidado. Adicionalmente, cada modificación genera una instantánea completa (metadata) en el historial de estados, registrando el usuario, fecha/hora y habilitando un visor comparativo para consultar el detalle exacto de productos, pasajeros y tarifas de cada versión.',
        procedures: [
            {
                code: 'COT-ATT-01',
                name: 'Gestión y Descarga en Lote de Archivos Adjuntos',
                summary: 'Carga y descarga múltiple/ZIP de documentos de soporte en cotizaciones.',
                concept: 'Permite anexar múltiples soportes (vouchers, contratos, itinerarios) en un solo paso y descargarlos individualmente o empaquetados en un archivo comprimido .ZIP con barra de progreso.',
                fields: [
                    { name: 'Subir Archivos', type: 'Carga Múltiple (input multiple)', description: 'Permite seleccionar varios archivos a la vez para cargarlos al expediente.' },
                    { name: 'Descargar Todo (ZIP)', type: 'Botón de Acción', description: 'Empaqueta todos los adjuntos de la cotización en un archivo .ZIP generado en el navegador.' },
                    { name: 'Descargar Seleccionados (ZIP)', type: 'Botón de Acción', description: 'Empaqueta y descarga únicamente los archivos seleccionados mediante casillas de verificación.' }
                ],
                businessRules: [
                    'Los archivos adjuntados se vinculan de manera persistente a la cotización mediante la API /api/quotations/[id]/attachments.',
                    'La descarga en lote utiliza compresión del lado del cliente (JSZip), optimizando la transferencia de red y tiempos de respuesta.'
                ],
                steps: [
                    { number: 1, title: 'Abrir Sección de Adjuntos', description: 'En el formulario de cotización, desplácese hasta la sección inferior "Archivos Adjuntos".' },
                    { number: 2, title: 'Cargar Múltiples Archivos', description: 'Haga clic en "+ Subir Archivos" y elija uno o varios documentos. Se mostrará el progreso de subida en tiempo real.' },
                    { number: 3, title: 'Descargar en Lote', description: 'Haga clic en "Descargar Todo (ZIP)" o seleccione los archivos deseados y haga clic en "Descargar Seleccionados (ZIP)".' }
                ]
            },
            {
                code: 'COT-AUD-02',
                name: 'Auditoría y Consulta de Modificaciones por Versión',
                summary: 'Inspección visual y técnica de las modificaciones históricas de la cotización.',
                concept: 'Cada vez que una cotización es editada o cambia de estado, se captura una instantánea completa (JSON snapshot) guardando el usuario responsable, timestamp y los valores exactos de cada ítem, producto, servicio manual y totalizador.',
                fields: [
                    { name: 'Pestaña Historial', type: 'Pestaña en Información General', description: 'Muestra la cronología de creaciones y modificaciones ordenadas descendentemente.' },
                    { name: 'Usuario que Modificó', type: 'Identificador', description: 'Nombre o código del usuario que realizó la acción.' },
                    { name: 'Consultar Detalle', type: 'Botón / Modal de Auditoría', description: 'Abre el modal de detalle histórico con desglose visual de productos y visor técnico JSON con opción de copiar.' }
                ],
                businessRules: [
                    'El historial captura snapshots tanto en PostgreSQL (jsonb) como en SQL Server (NVARCHAR(MAX)).',
                    'El modal de detalle histórico permite revisar el desglose original de productos, precios de venta, costos y pasajeros registrados en ese momento específico.'
                ],
                steps: [
                    { number: 1, title: 'Acceder a la Pestaña Historial', description: 'En el formulario de cotización, seleccione la pestaña "Historial de Estados y Cambios".' },
                    { number: 2, title: 'Consultar una Versión', description: 'Ubique la fila deseada y haga clic en el botón "Consultar Detalle".' },
                    { number: 3, title: 'Revisar o Copiar Datos', description: 'Explore el resumen visual de productos y tarifas, o cambie a la pestaña "Auditoría Técnica JSON" para copiar el snapshot completo.' }
                ]
            }
        ]
    },
    {
        id: 'invoices-export-protection',
        title: 'Control y Protección contra Duplicidad en Exportación de Facturas',
        iconName: 'ShieldAlert',
        category: 'Operaciones Comerciales y Facturación',
        description: 'Manual de control y salvaguarda contra duplicación en la exportación de facturas hacia Zeus ERP.',
        overview: 'El módulo de Facturación incorpora un mecanismo de protección visual y a nivel de servidor que impide la selección múltiple o reenvío accidental de facturas que ya han sido emitidas y sincronizadas exitosamente en Zeus ERP (estado EXPORTED / consecutivo generado).',
        procedures: [
            {
                code: 'FAC-EXP-01',
                name: 'Bloqueo de Selección y Exportación de Facturas Procesadas',
                summary: 'Protección visual y de backend para evitar reenvíos duplicados a Zeus ERP.',
                concept: 'Garantiza la integridad contable y operativa impidiendo que facturas que ya cuentan con número consecutivo o estado EXPORTED sean marcadas en las listas de selección masiva.',
                fields: [
                    { name: 'Casilla de Selección (Checkbox)', type: 'Control de Interfaz', description: 'Deshabilitada automáticamente para facturas ya exportadas con tooltip explicativo.' },
                    { name: 'Seleccionar Todos (Cabecera)', type: 'Control de Lote', description: 'Selecciona exclusivamente las facturas pendientes por exportar, omitiendo las ya procesadas.' },
                    { name: 'Insignia de Estado', type: 'Distintivo Visual', description: 'Identifica con verde esmeralda las facturas en estado EXPORTED / ENVIADO y su consecutivo asignado.' }
                ],
                businessRules: [
                    'Toda factura con estado EXPORTED o con consecutivo asignado se bloquea para nueva selección.',
                    'El endpoint /api/invoices/export valida y filtra en el servidor cualquier ID previamente procesado, emitiendo una notificación clara si se intenta re-exportar.'
                ],
                steps: [
                    { number: 1, title: 'Visualizar Lista de Facturas', description: 'Ingrese a /dashboard/invoices o /dashboard/invoices/history.' },
                    { number: 2, title: 'Seleccionar Facturas Pendientes', description: 'Haga clic en las casillas activas o use la casilla de cabecera para marcar solo las pendientes.' },
                    { number: 3, title: 'Enviar a Zeus ERP', description: 'Haga clic en "Enviar a Zeus ERP". Al finalizar, las facturas procesadas quedarán automáticamente protegidas contra re-envíos.' }
                ]
            },
            {
                code: 'FAC-EXP-02',
                name: 'Procesamiento en Lote de Alto Rendimiento hacia Zeus ERP',
                summary: 'Optimización de throughput, inserción en bloque (set-based) y reutilización de conexiones.',
                concept: 'El motor de exportación procesa lotes de facturas de forma optimizada ejecutando generación de XML unificada, inserciones set-based en FacturaProveedor y lectura directa sin bloqueos (NOLOCK) en maestros de Zeus ERP, completando lotes de 10 facturas en menos de 20 segundos.',
                fields: [
                    { name: 'Exportación Masiva', type: 'Proceso Batch', description: 'Envía hasta múltiples facturas simultáneamente en un único payload XML optimizado.' },
                    { name: 'Tiempos de Respuesta', type: 'Indicador de Rendimiento', description: 'Procesamiento promedio de ~1.7s a 2s por factura contable completa.' }
                ],
                businessRules: [
                    'Las consultas de enriquecimiento en clientes, vendedores, sucursales e impuestos utilizan lecturas no bloqueantes WITH (NOLOCK).',
                    'Las inserciones a FacturaProveedor se realizan por conjunto de datos (set-based) eliminando el costo de cursores iterativos.',
                    'La actualización del estado de las facturas en Korex se realiza en una sola transacción reutilizando el pool de conexión.'
                ],
                steps: [
                    { number: 1, title: 'Selección de Múltiples Facturas', description: 'Marque las facturas deseadas (ej. 10 facturas) en la tabla de facturación.' },
                    { number: 2, title: 'Ejecutar Exportación', description: 'Haga clic en "Enviar a Zeus ERP". El sistema mostrará la barra de progreso y confirmará la generación de cada consecutivo contable.' }
                ]
            },
            {
                code: 'FAC-EXP-03',
                name: 'Filtros Avanzados, Herramientas Excel y Estandarización Visual',
                summary: 'Módulo unificado de 9 filtros, ordenamiento dinámico y exportación a Excel en Facturas y Cotizaciones.',
                concept: 'Provee una cuadrícula completa de 9 criterios de búsqueda avanzada (Referencia, Reserva, Pasajero, Cliente, Vendedor, Estado, Rango de Fechas y Monto Total), ordenamiento bidireccional por consecutivo e integración con herramientas rápidas de copiado al portapapeles y descarga de hojas de cálculo .xlsx.',
                fields: [
                    { name: 'Cuadrícula de Filtros (9 Criterios)', type: 'Panel de Búsqueda', description: 'Permite filtrar facturas por referencia/ID, código de reserva, pasajero, cliente, vendedor, estado, fecha desde/hasta y monto exacto.' },
                    { name: 'Copiar a Excel', type: 'Botón de Acción Rápida', description: 'Copia las facturas filtradas en formato TSV/HTML para pegarlas directamente en hojas de Excel con Ctrl+V.' },
                    { name: 'Excel (.xlsx)', type: 'Descarga de Archivo', description: 'Genera y descarga un archivo .xlsx estructurado con la información operacional y contable.' }
                ],
                businessRules: [
                    'El diseño visual, paleta de colores (azul primario, verde esmeralda para plantillas y morado para portapapeles) y botones de acción están 100% estandarizados entre Cotizaciones y Facturas.',
                    'El ordenamiento por Referencia / ID permite alternar de forma ascendente y descendente haciendo clic en la cabecera.'
                ],
                steps: [
                    { number: 1, title: 'Aplicar Filtros', description: 'Complete uno o varios campos en el panel "FILTROS DE BÚSQUEDA" y haga clic en "Buscar".' },
                    { number: 2, title: 'Exportar o Copiar', description: 'Utilice "Copiar a Excel" para transferir al portapapeles o "Excel (.xlsx)" para descargar el archivo completo.' },
                    { number: 3, title: 'Limpiar', description: 'Haga clic en "Limpiar" para restablecer todos los filtros a su estado inicial.' }
                ]
            }
        ]
    }
];

export const MANUAL_MODULES: ManualModule[] = chapters.map(chapter => ({
    ...chapter,
    procedures: chapter.procedures.map(procedure => ({ ...procedure, ...lesson(chapter.id, procedure) })),
}));



