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
export function annotations(file:string){return marks[file]||[]}

export function MarkedScreen({file,caption,visible,zoom}:{file:string;caption:string;visible:boolean;zoom?:'fit'|'full'}){
 const height = file.startsWith('MAE-')?387:file==='plantilla'?370:
 ['solicitud','asiento','corregir','reservas','alta-04','alta-07','alta-10'].includes(file)?409:283
 return <span className="relative mx-auto block" style={{width:zoom==='full'?'1380px':zoom==='fit'?'min(94vw, '+(78*600/height)+'dvh)':'100%',maxWidth:zoom?undefined:470*600/height}}>
 <img src={'/manual/'+(['MAE-30','MAE-31'].includes(file)?'MAE-07':file)+'.webp'} alt={caption} className="block h-auto w-full"/>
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

