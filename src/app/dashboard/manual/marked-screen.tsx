// Coordinates use the original screenshot at 600 units of width.
type Mark = [number,number,number,number,string]
const marks:Record<string,Mark[]>={
 'prequotations':[[427,37,480,37,'Crea una solicitud.'],[103,92,103,102,'Busca una solicitud existente.']],
 'solicitud':[[93,93,139,93,'Elige la sucursal.'],[510,143,458,143,'Selecciona un cliente o escribe su nombre.'],[87,252,140,252,'Indica al asesor qué debe tener en cuenta.']],
 'quotations-history':[[348,23,384,23,'Descarga el formato si vas a importar.'],[551,61,551,34,'Crea una cotización.'],[470,110,503,110,'Consulta el historial con los filtros elegidos.']],
 'quotations-new':[[25,212,61,212,'Selecciona el cliente.'],[26,254,60,254,'Comprueba la sucursal.'],[554,107,538,107,'Guarda después de revisar los servicios.']],
 'invoices-history':[[186,37,219,37,'Busca por número o cliente.'],[487,77,487,47,'Abre las reservas pendientes.'],[550,79,550,49,'Inicia una factura.']],
 'invoices-new':[[277,59,277,86,'Carga una reserva si ya existe.'],[28,198,61,198,'Comprueba el cliente.'],[566,99,539,99,'Guarda después de revisar los totales.']],
 reservas:[[302,38,302,60,'Filtra por pasajero o documento.'],[561,101,515,101,'Ejecuta la búsqueda.'],[38,239,31,202,'Marca los servicios que vas a facturar.'],[36,293,25,332,'Confirma solo si corresponden los dos pasajeros.'],[545,302,545,338,'Prepara la factura.']],
 contabilidad:[[76,63,76,88,'Busca por factura, cliente o documento.'],[343,234,343,199,'Distingue los errores de los pendientes.'],[569,126,549,144,'Abre el asiento de la fila correcta.']],
 plantilla:[[82,83,82,108,'Selecciona la modalidad de envío.'],[320,80,320,108,'Comprueba el tipo de comprobante.'],[547,215,547,191,'Agrega reglas por concepto.'],[151,267,151,237,'Guarda la plantilla.']],
 asiento:[[36,124,58,124,'Verifica el tipo de comprobante.'],[462,297,491,267,'Compara los totales de ambas columnas.'],[561,360,521,332,'Confirma el envío si todo coincide.']],
 corregir:[[24,149,55,149,'Lee el motivo del rechazo.'],[179,285,179,262,'Completa la cuenta que falta.'],[423,365,423,341,'Valida y guarda el cambio.'],[529,365,515,340,'Reenvía después de validar.']],
 'alta-04':[[141,121,191,121,'Escribe el documento.'],[141,167,191,167,'Confirma la razón social.'],[460,358,409,358,'Confirma el registro.']],
 'alta-07':[[140,120,191,120,'Asigna un código único.'],[143,164,191,164,'Selecciona el tipo de servicio.'],[454,359,408,359,'Confirma el registro.']],
 'alta-10':[[137,173,189,173,'Selecciona el tipo de cargo.'],[456,220,410,220,'Indica el valor que corresponda a la operación.'],[458,358,408,358,'Guarda el concepto.']],
 reports:[[516,88,516,60,'Inicia el diseño del reporte.'],[341,44,363,44,'Para varios documentos, consulta la opción por lote.']],
 commissions:[[60,139,60,117,'Delimita el período.'],[550,136,550,116,'Aplica los filtros.'],[185,229,185,196,'Comprueba los documentos incluidos.']],
 diagnostics:[[303,74,303,106,'Comprueba el nivel de detalle activo.'],[120,186,120,199,'Busca la traza por código.'],[390,239,390,226,'Consulta los estados disponibles.']],
 executions:[[334,101,298,101,'Selecciona la consulta autorizada.'],[452,37,498,37,'Registra una consulta solo si tienes autorización.']],
 settings:[[409,91,503,91,'Revisa la licencia de la agencia antes de renovarla.']],
}
const positions:Record<string,[number,number]>={
'01':[71,253],'02':[530,208],'03':[72,185],'04':[347,140],'05':[255,208],'05B':[346,231],'06':[72,208],'07':[163,208],'08':[255,253],'09':[530,231],'10':[163,140],'11':[438,140],'12':[347,185],'13':[255,231],'14':[438,163],'14B':[346,163],'15':[438,185],'16':[255,140],'17':[71,140],'18':[438,231],'19':[255,163],'20':[530,163],'21':[163,163],'22':[163,253],'23':[530,185],'24':[163,185],'25':[255,185],'26':[438,208],'27':[347,208],'28':[530,140],'29':[530,185]
}
for(const [id,[x,y]] of Object.entries(positions)){
 marks['MAE-'+id]=[[x,y>195?y+39:y-39,x,y>195?y+11:y-11,'Localiza la pestaña resaltada en Configuración.']]
}
marks['MAE-30']=[[70,275,70,242,'Elige Tarifa Admin en el menú de Configuración.']]
marks['MAE-31']=[[163,275,163,242,'Elige Productos Automáticos en el menú de Configuración.']]
export const diagrams: Record<string,string[]> = {
 'GUI-01': ["Ayuda en la pantalla","Buscar en el manual","Volver al formulario"],
 'LIC-01': ["Contrato","Vigencia","Certificado"],
 'MAE-32': ["Clasificación de tarifas","Cuentas asociadas","Asignar a seleccionados"],
 'SQL-01': ["Respaldo de origen","Base de destino","Aplicativo"],
 'SQL-02': ["Origen en PostgreSQL","Destino en SQL Server","Control de resultados"],
 'SQL-03': ["Preparar el paquete","Aplicar en una copia","Repetir y comparar"],
 'VAR-01': ["Variable en KOREX","Catálogo de referencia","Revisión previa"],
 'PERF-01': ["Medición inicial","Diagnóstico","Nueva medición"],
 'EXEC-01': ["Tarea programada","Informe de diagnóstico","Comprobación final"],
 'GOV-01': ["Entorno local","Carpeta de entrega","Prueba aislada"],
 'SEC-01': ["Parámetro del sistema","Configuración local","Conexión de prueba"],
}
for(const [code, labels] of Object.entries(diagrams)) {
 marks[code]=labels.map((label,i):Mark=>[30,91+72*i,81,91+72*i,label])
}
// Las capturas complementan el esquema en el paso que se realiza dentro del aplicativo.
export const captures: Record<string, { step: number; height: number; caption: string; marks: Mark[] }> = {
  'GUI-01': {
    step: 2, height: 286,
    caption: 'El índice del Manual Operativo permite buscar por tarea o por módulo.',
    marks: [
      [440,13,482,13,"Abre la ayuda de la pantalla."],
      [348,71,348,89,"Escribe la tarea que quieres consultar."],
      [259,177,217,180,"Elige un módulo para limitar los resultados."],
    ],
  },
  'VAR-01': {
    step: 1, height: 557.14,
    caption: 'Configuración → Variables Adic. → Nueva Variable. El código permite identificar la correspondencia.',
    marks: [
      [53,212,101,212,"Indica el código acordado."],
      [547,298,499,298,"Escribe un nombre que identifique el dato."],
      [56,368,103,368,"Marca esta opción solo si aplica a todos los clientes."],
    ],
  },
  'EXEC-01': {
    step: 3, height: 390.18,
    caption: 'Al terminar el reinicio autorizado, abre la dirección del aplicativo y verifica el acceso.',
    marks: [
      [26,204,72,204,"Usa el correo de una cuenta autorizada."],
      [350,267,306,267,"Introduce la contraseña sin compartirla."],
      [28,313,72,313,"Inicia sesión y comprueba que abre el menú."],
    ],
  },
  'PERF-01': {
    step: 2, height: 349.38,
    caption: 'Trazabilidad y Diagnóstico permite contrastar un evento con el informe de rendimiento. No cambies el nivel de registro para consultar.',
    marks: [
      [460,130,500,130,"Comprueba qué nivel de trazabilidad está activo."],
      [78,207,78,233,"Si tienes un código de traza, búscalo aquí."],
      [456,281,456,307,"Consulta el tiempo del evento en milisegundos."],
    ],
  },
  'MAE-32': {
    step: 2, height: 478.32,
    caption: 'Configuración → Clasificaciones Contables. Los botones «Nueva Clasificación» del encabezado y del panel de plantillas abren este mismo formulario.',
    marks: [
      [34,155,69,155,"Identifica la clasificación con un código."],
      [506,105,506,134,"Comprueba el tratamiento aprobado."],
      [31,300,69,300,"Revisa las cuentas de ingreso, costo y terceros antes de guardar."],
    ],
  },
  'LIC-01': {
    step: 2, height: 136.82,
    caption: 'Referencia para el proveedor. En Configuración se consulta la licencia actual antes de generar el certificado fuera del aplicativo.',
    marks: [
      [157,74,157,100,"Localiza la licencia de funcionamiento de la agencia."],
      [274,78,237,104,"Revisa el estado y la fecha de vencimiento. La nueva vigencia depende del contrato."],
    ],
  },
  'SQL-01': {
    step: 3, height: 284,
    caption: 'Después de instalar, comprueba el motor activo y abre Configuración. La restauración del respaldo se realiza en SQL Server.',
    marks: [
      [63,16,63,33,"Confirma que el motor activo indica SQL Server."],
      [122,225,97,225,"Abre Configuración con una cuenta autorizada."],
      [175,20,175,41,"Verifica que se muestre el panel del sistema."],
    ],
  },
  'SQL-03': {
    step: 2, height: 240.25,
    caption: 'Control posterior a la actualización. Consulta un producto conocido y contrasta sus datos con la copia de prueba.',
    marks: [
      [92,88,117,111,"Abre Productos en Configuración."],
      [62,189,62,210,"Busca por nombre o código."],
      [507,186,507,208,"Incluye los inactivos si necesitas comparar el catálogo completo."],
    ],
  },
  'SEC-01': {
    step: 1, height: 331.94,
    caption: 'Configuración → Parámetros. Busca EncriptarClaves antes de modificar su valor. Las filas con datos están ocultas.',
    marks: [
      [465,60,492,80,"Abre Parámetros."],
      [239,237,210,237,"Selecciona Todos los Parámetros."],
      [135,298,110,274,"Busca EncriptarClaves y comprueba el resultado con el administrador."],
    ],
  },
  'GOV-01': {
    step: 3, height: 218.73,
    caption: 'Después de instalar, compara el destino de la licencia con el registrado antes de actualizar. No introduzcas una clave para esta comprobación.',
    marks: [
      [62,17,62,33,"Comprueba el motor activo en la barra lateral."],
      [305,137,267,137,"Revisa el motor y la base de destino de la licencia."],
      [503,109,538,109,"Cierra el panel con Ocultar sin modificar la licencia."],
    ],
  },
  'SQL-02': {
    step: 3, height: 153,
    caption: 'Después de migrar, consulta documentos de muestra en el historial y compáralos con los originales. No selecciones Exportar.',
    marks: [
      [63,17,63,33,"Verifica que estás en el motor de destino."],
      [118,138,97,138,"Abre Facturación y consulta el historial."],
      [270,48,270,69,"Busca por ID o cliente para comparar el documento."],
    ],
  },
}
for (const [code, capture] of Object.entries(captures)) marks['app-' + code] = capture.marks

export function imageSource(file?:string) {
 if(!file) return undefined
 const key=['MAE-30','MAE-31'].includes(file)?'MAE-07':file
 return '/manual/'+key+(diagrams[file]?'.svg':'.webp')
}
export function annotations(file:string){return marks[file]||[]}

export function MarkedScreen({file,caption,visible,zoom}:{file:string;caption:string;visible:boolean;zoom?:'fit'|'full'}){
 const height = file.startsWith('app-') ? captures[file.slice(4)].height : diagrams[file]?283:file.startsWith('MAE-')?387:file==='plantilla'?370:
 ['solicitud','asiento','corregir','reservas','alta-04','alta-07','alta-10'].includes(file)?409:283
 return <span className="relative mx-auto block" style={{width:zoom==='full'?'1380px':zoom==='fit'?'min(94vw, '+(78*600/height)+'dvh)':'100%',maxWidth:zoom?undefined:470*600/height}}>
 <img src={imageSource(file)} alt={caption} className="block h-auto w-full"/>
 {visible&&<svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox={'0 0 600 '+height} preserveAspectRatio="none">
 {annotations(file).map(([x,y,tx,ty],i)=>{
 const angle=Math.atan2(ty-y,tx-x)*180/Math.PI
 return <g key={i} fill="#be123c" stroke="white" strokeWidth="1.5">
 <path d={`M${x} ${y} L${tx} ${ty}`} strokeWidth={5}/>
 <path d={`M${x} ${y} L${tx} ${ty}`} stroke="#be123c" strokeWidth={2.6}/>
 <path transform={`translate(${tx} ${ty}) rotate(${angle})`} d="M1 0L-9 -5L-9 5Z" strokeLinejoin="round"/>
 <circle cx={x} cy={y} r="10"/>
 <text x={x} y={y+4} textAnchor="middle" fontSize={12} fontWeight={800} stroke="none" fill="white">{i+1}</text>
 </g>
 })}
 </svg>}
 </span>
}

