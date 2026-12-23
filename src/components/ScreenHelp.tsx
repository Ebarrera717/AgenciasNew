'use client'

import { CircleHelp, ExternalLink } from 'lucide-react'
import { usePathname } from 'next/navigation'

const routes: Record<string,string> = {
  prequotations:'PRE-01', quotations:'COT-01', invoices:'FAC-01', reservas:'FAC-03',
  reports:'REP-01', executions:'EJE-01', commissions:'COM-01', diagnostics:'TRC-02',
}
const tabs: Record<string,string> = {
 'clasificaciones-contables':'32',
 usuarios:'01',sucursales:'02',implants:'03',clientes:'04',proveedores:'05','tipos-proveedores':'05B',
 prestadoras:'06',productos:'07',vendedores:'08',tiqueteadores:'09',impuestos:'10',combos:'11',
 monedas:'12','tarjetas-credito':'13','formas-pago':'14','extraccion-interfaces':'14B',paises:'15',
 ciudades:'16',aeropuertos:'17','tipos-tiquetes':'18','estados-cotizacion':'19','formatos-cotizacion':'20',
 equivalencias:'21',variables:'22',parametros:'23',logs:'24','modulos-sitio':'25',roles:'26',
 'resoluciones-documentos':'27','consecutivos-transacciones':'28','tarifa-administrativa':'30','productos-automaticos':'31',
}

export default function ScreenHelp({tab,guide}:{tab?:string;guide?:string}){
 const path=usePathname()
 const [, , section, action]=path.split('/')
 if(!guide && !tab && ['settings','contabilidad'].includes(section))return null
 const code=guide || (tab ? (tab==='diagnostico'?'TRC-01':tabs[tab]?'MAE-'+tabs[tab]:'GUI-01')
 : section==='quotations' && (action==='new'||path.endsWith('/edit'))?'COT-02'
 : routes[section]||'GUI-01')
 return <div className="flex justify-end px-4 pt-3 print:hidden">
 <a href={'/dashboard/manual#'+code} target="_blank" rel="noopener noreferrer"
 title="Abrir la guía en otra pestaña"
 className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">
 <CircleHelp size={17} aria-hidden/>¿Cómo utilizar esta pantalla?<ExternalLink size={14} aria-hidden/>
 <span className="sr-only">Se abre en otra pestaña</span></a></div>
}
