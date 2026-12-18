'use client'

import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
    TrendingUp, RefreshCw, CheckCircle2, DollarSign,
    Mail, FileText, Settings2, Users, History,
    RotateCcw, Edit3, Plus, ShieldCheck, AlertCircle, Search, Layers, Sliders, ChevronDown, Download, FileSpreadsheet
} from 'lucide-react'

type TabKey = 'consulta' | 'pagos' | 'reglas_generales' | 'clasificaciones' | 'vendedores' | 'historico'

interface DynamicTotalItem {
    groupKey: string
    label: string
    count: number
    fare: number
    commission: number
}

interface CatalogPickItem {
    code: string
    name: string
    searchExtra?: string
    hideCode?: boolean
}

function SearchableMultiPicker({
    valueCsv,
    onChangeCsv,
    items,
    emptyLabel = 'Buscar por código, sigla o nombre...',
    includeAllSpecial = false
}: {
    valueCsv: string
    onChangeCsv: (val: string) => void
    items: CatalogPickItem[]
    emptyLabel?: string
    includeAllSpecial?: boolean
}) {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const onDocClick = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        document.addEventListener('mousedown', onDocClick)
        return () => document.removeEventListener('mousedown', onDocClick)
    }, [])

    const selected = valueCsv ? valueCsv.split(',').map(s => s.trim()).filter(Boolean) : []
    const isAllSelected = selected.some(c => c.toUpperCase() === 'TODAS')
    const effectiveItems = includeAllSpecial
        ? [
            { code: 'TODAS', name: 'TODAS LAS AEROLÍNEAS (solo operaciones con aerolínea)', searchExtra: 'TODAS AEROLINEAS TIQUETES' },
            ...items
        ]
        : items

    const toggle = (code: string) => {
        if (code.toUpperCase() === 'TODAS') {
            if (isAllSelected) onChangeCsv('')
            else onChangeCsv('TODAS')
            return
        }
        const clean = selected.filter(c => c.toUpperCase() !== 'TODAS')
        if (clean.includes(code)) onChangeCsv(clean.filter(c => c !== code).join(','))
        else onChangeCsv([...clean, code].join(','))
    }

    const q = query.trim().toLowerCase()
    const filtered = !q
        ? effectiveItems
        : effectiveItems.filter(it =>
            it.code.toLowerCase().includes(q) ||
            it.name.toLowerCase().includes(q) ||
            (it.searchExtra || '').toLowerCase().includes(q)
        )

    return (
        <div ref={containerRef} className="relative space-y-1">
            <button
                type="button"
                onClick={() => setOpen(prev => !prev)}
                className="w-full border rounded-lg px-2.5 py-1.5 text-xs bg-white flex items-center justify-between gap-2 text-left hover:border-slate-400"
            >
                <span className="truncate text-slate-700">
                    {isAllSelected
                        ? 'Todas las Aerolíneas (solo con aerolínea)'
                        : (selected.length > 0 ? `${selected.length} seleccionada(s)` : emptyLabel)}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {open && (
                <div className="absolute left-0 top-full z-50 mt-1 w-full min-w-[290px] bg-white border border-slate-300 rounded-lg shadow-xl overflow-hidden">
                    <div className="p-2 border-b bg-slate-50 flex items-center gap-1.5">
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                            type="text"
                            autoFocus
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Buscar por código, sigla o nombre..."
                            className="w-full text-xs bg-white border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                        {filtered.length === 0 ? (
                            <div className="p-3 text-xs text-slate-400 text-center">Sin coincidencias</div>
                        ) : filtered.map(item => {
                            const isSelected = selected.includes(item.code)
                            return (
                                <button
                                    key={item.code}
                                    type="button"
                                    onClick={() => toggle(item.code)}
                                    className={`w-full px-2.5 py-1.5 text-xs text-left flex items-center justify-between gap-2 hover:bg-indigo-50 ${
                                        isSelected ? 'bg-indigo-50/80 font-semibold text-indigo-800' : 'text-slate-700'
                                    }`}
                                >
                                    <span className="truncate">{item.hideCode ? item.name : `${item.code} - ${item.name}`}</span>
                                    {isSelected && <span className="text-indigo-600 font-bold shrink-0">✓</span>}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}

            {selected.length > 0 && (
                <div className="flex flex-wrap gap-1">
                    {selected.map(code => {
                        const found = items.find(i => i.code === code)
                        const chipLabel = found?.hideCode
                            ? (found.name.split(' - ')[0] || found.name)
                            : `${code}${found?.name ? ` (${found.name.split(' - ')[0]})` : ''}`
                        return (
                            <span key={code} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[11px] font-medium" title={found?.name || code}>
                                {chipLabel}
                                <button type="button" onClick={() => toggle(code)} className="hover:text-rose-600 font-bold">×</button>
                            </span>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default function CommissionsPage() {
    const [activeTab, setActiveTab] = useState<TabKey>('consulta')
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
    const [accessDeniedMsg, setAccessDeniedMsg] = useState<string | null>(null)

    const [config, setConfig] = useState<{ sourceOrigin: 'ZEUS' | 'KOREX'; portfolioPolicy: 'ONLY_PAID' | 'ALLOW_PENDING' }>({
        sourceOrigin: 'ZEUS',
        portfolioPolicy: 'ONLY_PAID'
    })
    const [classifications, setClassifications] = useState<any[]>([])
    const [sellers, setSellers] = useState<any[]>([])
    const [rules, setRules] = useState<any[]>([])

    // Consulta & Liquidación (fusionada)
    const [operations, setOperations] = useState<any[]>([])
    const [paidInvoices, setPaidInvoices] = useState<any[]>([])
    const [portfolioInvoices, setPortfolioInvoices] = useState<any[]>([])
    const [dynamicTotals, setDynamicTotals] = useState<DynamicTotalItem[]>([])
    const [canEditPercent, setCanEditPercent] = useState<boolean>(false)
    const [activeSellerTab, setActiveSellerTab] = useState<string>('ALL')
    const [paidInvoiceSortDir, setPaidInvoiceSortDir] = useState<'asc' | 'desc'>('asc')
    const [selectedOps, setSelectedOps] = useState<number[]>([])
    const [filters, setFilters] = useState({
        sellerId: '',
        classificationId: '',
        dateFrom: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        dateTo: new Date().toISOString().slice(0, 10),
        invoiceNumber: '',
        ticket: '',
        provider: '',
        airline: '',
        route: '',
        zeusConcept: '',
        portfolioStatus: '',
        liquidationStatus: '',
        liquidationPeriod: ''
    })

    const [liquidations, setLiquidations] = useState<any[]>([])
    const [payments, setPayments] = useState<any[]>([])
    const [auditData, setAuditData] = useState<any>({ auditLogs: [], adjustments: [], reversals: [], emailLogs: [] })
    const [pageSize, setPageSize] = useState<number>(25)
    const [paidPage, setPaidPage] = useState<number>(1)
    const [portfolioPage, setPortfolioPage] = useState<number>(1)

    // Modals de Liquidación / Reversión / Ajuste / Pago / Correo / Cambio % Manual
    const [editPercentModal, setEditPercentModal] = useState<{ open: boolean; op: any | null; newPercent: string; reason: string }>({
        open: false, op: null, newPercent: '', reason: ''
    })
    const [liqModal, setLiqModal] = useState<{ open: boolean; isZero: boolean }>({ open: false, isZero: false })
    const [liqForm, setLiqForm] = useState({
        periodType: 'MENSUAL',
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
        periodEnd: new Date().toISOString().slice(0, 10),
        periodLabel: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
        zeroReason: '',
        observations: ''
    })
    const [reverseModal, setReverseModal] = useState<{ open: boolean; liq: any | null; reason: string }>({ open: false, liq: null, reason: '' })
    const [adjustModal, setAdjustModal] = useState<{ open: boolean; detail: any | null; newPercent: string; newAmount: string; reason: string }>({
        open: false, detail: null, newPercent: '', newAmount: '', reason: ''
    })
    const [payModal, setPayModal] = useState<{
        open: boolean; liq: any | null; amount: string; paymentMethod: string; reference: string; notes: string; paymentDate: string
    }>({ open: false, liq: null, amount: '', paymentMethod: 'TRANSFERENCIA', reference: '', notes: '', paymentDate: new Date().toISOString().slice(0, 10) })
    const [emailModal, setEmailModal] = useState<{ open: boolean; liq: any | null; recipientEmail: string; attachmentType: 'EXCEL' | 'PDF' }>({
        open: false, liq: null, recipientEmail: '', attachmentType: 'EXCEL'
    })

    // Forms separados: Reglas Generales, Clasificaciones (+ sus reglas), Vendedores (+ sus reglas)
    const [classForm, setClassForm] = useState({ code: '', name: '', description: '' })
    const [selectedClassForRules, setSelectedClassForRules] = useState<any | null>(null)
    const [selectedSellerForRules, setSelectedSellerForRules] = useState<any | null>(null)
    const [sellerSearch, setSellerSearch] = useState('')
    const [sellerEmailEdits, setSellerEmailEdits] = useState<Record<number, string>>({})

    const emptyRuleDraft = {
        id: null as number | null,
        name: '',
        airlineCode: '',
        airlineNationality: 'TODAS',
        zeusConceptCode: '',
        serviceCategory: 'TODAS',
        originCountry: 'COLOMBIA',
        originCity: '',
        destinationCity: '',
        routePattern: '',
        fareClass: 'TODAS',
        commissionPercent: '0',
        liquidationPolicy: 'ONLY_PAID',
        validFrom: new Date().toISOString().slice(0, 10),
        validTo: '',
        isActive: true
    }
    const ruleToDraft = (r: any) => ({
        id: Number(r.id),
        name: r.name || '',
        airlineCode: r.airlineCode || '',
        airlineNationality: r.airlineNationality || 'TODAS',
        zeusConceptCode: r.zeusConceptCode || '',
        serviceCategory: r.serviceCategory || 'TODAS',
        originCountry: r.originCountry ?? '',
        originCity: r.originCity || '',
        destinationCity: r.destinationCity || '',
        routePattern: r.routePattern || '',
        fareClass: r.fareClass || 'TODAS',
        commissionPercent: String(r.commissionPercent ?? 0),
        liquidationPolicy: r.liquidationPolicy || 'ONLY_PAID',
        validFrom: r.validFrom ? new Date(r.validFrom).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        validTo: r.validTo ? new Date(r.validTo).toISOString().slice(0, 10) : '',
        isActive: r.isActive !== undefined ? Boolean(r.isActive) : true
    })
    const [generalRuleForm, setGeneralRuleForm] = useState({ ...emptyRuleDraft })
    const [scopedRuleForm, setScopedRuleForm] = useState({ ...emptyRuleDraft, isSpecificCombo: false })
    const [airlines, setAirlines] = useState<CatalogPickItem[]>([])
    const [concepts, setConcepts] = useState<{ code: string; name: string }[]>([])
    const [sellerToAddId, setSellerToAddId] = useState<string>('')

    const toggleConceptToken = (currentCsv: string, code: string) => {
        const list = currentCsv ? currentCsv.split(',').map(s => s.trim()).filter(Boolean) : []
        if (list.includes(code)) return list.filter(c => c !== code).join(',')
        return [...list, code].join(',')
    }

    const notify = (type: 'ok' | 'err', text: string) => {
        setMessage({ type, text })
        setTimeout(() => setMessage(null), 6000)
    }

    const loadCatalogs = useCallback(async () => {
        try {
            const [cfgRes, clsRes, selRes, rulRes, catRes] = await Promise.all([
                fetch('/api/commissions/config'),
                fetch('/api/commissions/classifications'),
                fetch('/api/commissions/sellers'),
                fetch('/api/commissions/rules?includeInactive=true'),
                fetch('/api/commissions/catalogs')
            ])
            if (cfgRes.ok) setConfig(await cfgRes.json())
            if (clsRes.ok) setClassifications(await clsRes.json())
            if (selRes.ok) {
                const sList = await selRes.json()
                setSellers(sList)
                const em: Record<number, string> = {}
                for (const s of sList) em[s.id] = s.email || ''
                setSellerEmailEdits(em)
            }
            if (rulRes.ok) {
                const d = await rulRes.json()
                setRules(d.rules || [])
            }
            if (catRes.ok) {
                const cData = await catRes.json()
                setAirlines(cData.airlines || [])
                setConcepts(cData.concepts || [])
            }
        } catch (e) {
            console.error(e)
        }
    }, [])

    const loadOperations = useCallback(async (sync = false) => {
        setLoading(true)
        try {
            const qs = new URLSearchParams()
            if (sync) qs.set('sync', 'true')
            Object.entries(filters).forEach(([k, v]) => { if (v) qs.set(k, v) })
            const res = await fetch(`/api/commissions/operations?${qs.toString()}`)
            const rawText = await res.text()
            let data: any = {}
            try {
                data = rawText ? JSON.parse(rawText) : {}
            } catch {
                throw new Error(`Respuesta inesperada del servidor (HTTP ${res.status}).`)
            }
            if (res.status === 403) {
                setAccessDeniedMsg(data.message || 'No tiene habilitado el acceso al módulo de Comisiones.')
                setOperations([])
                setPaidInvoices([])
                setPortfolioInvoices([])
                setDynamicTotals([])
                return
            }
            if (!res.ok) throw new Error(data.message || 'Error consultando comisiones')
            setAccessDeniedMsg(null)
            setOperations(data.operations || [])
            setPaidInvoices(data.paidInvoices || [])
            setPortfolioInvoices(data.portfolioInvoices || [])
            setDynamicTotals(data.dynamicTotals || [])
            setCanEditPercent(Boolean(data.canEditPercent))
            if ((data.operations || []).length > 0) {
                const firstOp = data.operations[0]
                const firstKey = String(firstOp.sellerId || firstOp.sellerCode || 'SIN_VENDEDOR')
                setActiveSellerTab(prev => {
                    if (prev !== 'ALL' && (data.operations || []).some((o: any) => String(o.sellerId || o.sellerCode || 'SIN_VENDEDOR') === prev)) {
                        return prev
                    }
                    return firstKey
                })
            } else {
                setActiveSellerTab('ALL')
            }
            if (data.config) setConfig(data.config)
            if (sync && data.syncInfo && !data.syncInfo.error) {
                notify('ok', `Sincronización completada desde ${data.config?.sourceOrigin}: ${data.syncInfo.synced} movimientos evaluados.`)
            } else if (sync && data.syncInfo?.error) {
                notify('err', `Advertencia al sincronizar fuente: ${data.syncInfo.error}`)
            }
        } catch (e: any) {
            const msg = String(e?.message || '')
            if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('networkerror')) {
                notify('err', 'No se pudo conectar con el servidor o la operación excedió el tiempo de espera. Verifique que el servicio esté activo e intente nuevamente.')
            } else {
                notify('err', msg || 'Error consultando comisiones')
            }
        } finally {
            setLoading(false)
        }
    }, [filters])

    const getServiceLabel = (op: any) => {
        const opTxt = `${op.serviceTypeName || ''} ${op.routeDescription || ''} ${op.ticketOrService || ''}`.toUpperCase()
        const isFee = op.serviceCategory === 'FEE' || opTxt.includes('FEE')
        if (op.serviceCategory === 'TIQUETE' && !isFee) return 'Tiquetes'
        const svcName = isFee
            ? (op.serviceTypeName && op.serviceTypeName.toUpperCase().includes('FEE') ? op.serviceTypeName : 'FEE POR SERVICIOS')
            : (op.serviceTypeName || op.serviceCategory || 'Servicios')
        return op.zeusConceptCode && !String(svcName).toUpperCase().startsWith(String(op.zeusConceptCode).toUpperCase())
            ? `${op.zeusConceptCode} / ${svcName}`
            : svcName
    }

    const computeDynamicTotals = (rows: any[]): DynamicTotalItem[] => {
        const map = new Map<string, DynamicTotalItem>()
        for (const op of rows) {
            const label = getServiceLabel(op)
            const key = label.toUpperCase()
            const prev = map.get(key) || { groupKey: key, label, count: 0, fare: 0, commission: 0 }
            prev.count += 1
            prev.fare += Number(op.fareAmount || 0)
            prev.commission += Number(op.commissionAmount || 0)
            map.set(key, prev)
        }
        return Array.from(map.values()).sort((a, b) => b.commission - a.commission || b.fare - a.fare)
    }

    const handleSaveManualPercent = async () => {
        if (!editPercentModal.op) return
        try {
            const res = await fetch(`/api/commissions/operations/${editPercentModal.op.id}/percent`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    newPercent: Number(editPercentModal.newPercent),
                    reason: editPercentModal.reason
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', data.message)
            setEditPercentModal({ open: false, op: null, newPercent: '', reason: '' })
            loadOperations(false)
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleExportExcel = async (rows: any[], sellerHeader: { code: string; name: string }) => {
        if (rows.length === 0) return notify('err', 'No hay registros para exportar a Excel.')
        const XLSX = await import('xlsx')
        const printDate = new Date().toLocaleString()
        const wb = XLSX.utils.book_new()

        const detailHeader = [
            ['REPORTE DE COMISIONES POR VENDEDORES'],
            [`Fechas del Filtro: ${filters.dateFrom || '-'} al ${filters.dateTo || '-'}`],
            [`Vendedor: ${sellerHeader.code ? `${sellerHeader.code} - ` : ''}${sellerHeader.name}`],
            [`Fecha de Impresión: ${printDate}`],
            [],
            ['Factura', 'Fecha', 'Tiquete / Servicio', 'Servicio / Concepto', 'Pasajero', 'Proveedor', 'Ruta', 'Cód. Vendedor', 'Vendedor', 'Valor Tarifa', '% Com.', 'Valor Vendedor', 'Saldo Cartera', 'Estado Cartera', 'Estado Liq.', 'Período']
        ]
        const detailRows = rows.map(op => [
            op.invoiceNumber,
            new Date(op.invoiceDate).toLocaleDateString(),
            op.ticketOrService || '',
            getServiceLabel(op),
            op.passengerName || '',
            op.providerName || '',
            op.routeDescription || `${op.originCity || ''} - ${op.destinationCity || ''}`,
            op.sellerCode || '',
            op.sellerName || '',
            Number(op.fareAmount || 0),
            Number(op.appliedPercent || 0),
            Number(op.commissionAmount || 0),
            Number(op.pendingBalance || 0),
            op.portfolioStatus || '',
            op.liquidationStatus || '',
            op.liquidationPeriod || ''
        ])
        const ws1 = XLSX.utils.aoa_to_sheet([...detailHeader, ...detailRows])
        XLSX.utils.book_append_sheet(wb, ws1, 'Comisiones')

        const grpTotals = computeDynamicTotals(rows)
        const grpHeader = [
            ['AGRUPACIÓN POR SERVICIO / CONCEPTO'],
            [`Fechas del Filtro: ${filters.dateFrom || '-'} al ${filters.dateTo || '-'}`],
            [`Vendedor: ${sellerHeader.code ? `${sellerHeader.code} - ` : ''}${sellerHeader.name}`],
            [`Fecha de Impresión: ${printDate}`],
            [],
            ['Servicio / Concepto', 'Movimientos', 'Base Tarifa', 'Comisión Total']
        ]
        const grpRows = grpTotals.map(g => [g.label, g.count, g.fare, g.commission])
        const ws2 = XLSX.utils.aoa_to_sheet([...grpHeader, ...grpRows])
        XLSX.utils.book_append_sheet(wb, ws2, 'Agrupación Servicios')

        const safeName = (sellerHeader.code || sellerHeader.name || 'todos').replace(/[^a-zA-Z0-9_-]/g, '_')
        XLSX.writeFile(wb, `Comisiones_${safeName}_${filters.dateFrom}_${filters.dateTo}.xlsx`)
    }

    const handleExportPdf = async (rows: any[], sellerHeader: { code: string; name: string }) => {
        if (rows.length === 0) return notify('err', 'No hay registros para exportar a PDF.')
        const { default: jsPDF } = await import('jspdf')
        const { default: autoTable } = await import('jspdf-autotable')
        const printDate = new Date().toLocaleString()
        const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })

        doc.setFontSize(13)
        doc.text('KOREX - REPORTE DE COMISIONES POR VENDEDORES', 40, 36)
        doc.setFontSize(9)
        doc.text(`Fechas del Filtro: ${filters.dateFrom || '-'} al ${filters.dateTo || '-'}`, 40, 54)
        doc.text(`Vendedor: ${sellerHeader.code ? `${sellerHeader.code} - ` : ''}${sellerHeader.name}`, 40, 68)
        doc.text(`Fecha de Impresión: ${printDate}`, 40, 82)

        const grpTotals = computeDynamicTotals(rows)
        autoTable(doc, {
            startY: 96,
            head: [['Agrupación Servicio / Concepto', 'Movimientos', 'Base Tarifa', 'Comisión Total']],
            body: grpTotals.map(g => [
                g.label,
                String(g.count),
                `$${Number(g.fare).toLocaleString()}`,
                `$${Number(g.commission).toLocaleString()}`
            ]),
            styles: { fontSize: 8 },
            headStyles: { fillColor: [67, 56, 202] }
        })

        const nextY = ((doc as any).lastAutoTable?.finalY || 140) + 14
        autoTable(doc, {
            startY: nextY,
            head: [['Factura', 'Fecha', 'Tiquete/Servicio', 'Servicio/Concepto', 'Pasajero', 'Proveedor', 'Tarifa', '%', 'Comisión', 'Saldo', 'Estado']],
            body: rows.map(op => [
                op.invoiceNumber,
                new Date(op.invoiceDate).toLocaleDateString(),
                String(op.ticketOrService || '').slice(0, 24),
                getServiceLabel(op),
                String(op.passengerName || '-').slice(0, 20),
                String(op.providerName || '-').slice(0, 22),
                `$${Number(op.fareAmount || 0).toLocaleString()}`,
                `${Number(op.appliedPercent || 0)}%`,
                `$${Number(op.commissionAmount || 0).toLocaleString()}`,
                `$${Number(op.pendingBalance || 0).toLocaleString()}`,
                op.liquidationStatus || ''
            ]),
            styles: { fontSize: 7 },
            headStyles: { fillColor: [30, 41, 59] }
        })

        const safeName = (sellerHeader.code || sellerHeader.name || 'todos').replace(/[^a-zA-Z0-9_-]/g, '_')
        doc.save(`Comisiones_${safeName}_${filters.dateFrom}_${filters.dateTo}.pdf`)
    }

    const loadLiquidations = useCallback(async () => {
        const res = await fetch('/api/commissions/liquidations')
        if (res.ok) setLiquidations(await res.json())
    }, [])

    const loadPayments = useCallback(async () => {
        const res = await fetch('/api/commissions/payments')
        if (res.ok) {
            const d = await res.json()
            setPayments(d.payments || [])
        }
    }, [])

    const loadAudit = useCallback(async () => {
        const res = await fetch('/api/commissions/audit')
        if (res.ok) setAuditData(await res.json())
    }, [])

    const didInitRef = useRef(false)
    useEffect(() => {
        if (didInitRef.current) return
        didInitRef.current = true
        loadCatalogs()
        loadOperations(false)
        loadLiquidations()
    }, [loadCatalogs, loadOperations, loadLiquidations])

    useEffect(() => {
        if (activeTab === 'pagos') { loadLiquidations(); loadPayments() }
        if (activeTab === 'historico') loadAudit()
    }, [activeTab, loadLiquidations, loadPayments, loadAudit])

    const toggleOp = (id: number) => {
        setSelectedOps(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
    }

    const handleLiquidate = async () => {
        if (selectedOps.length === 0) return notify('err', 'Seleccione al menos una operación.')
        const firstOp = operations.find(o => o.id === selectedOps[0])
        try {
            const res = await fetch('/api/commissions/liquidations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sourceSystem: config.sourceOrigin,
                    sellerId: firstOp?.sellerId || null,
                    sellerCode: firstOp?.sellerCode || null,
                    sellerName: firstOp?.sellerName || 'VENDEDOR',
                    periodType: liqForm.periodType,
                    periodStart: liqForm.periodStart,
                    periodEnd: liqForm.periodEnd,
                    periodLabel: liqForm.periodLabel,
                    operationIds: selectedOps,
                    isZero: liqModal.isZero,
                    zeroReason: liqForm.zeroReason,
                    observations: liqForm.observations
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', `Liquidación ${data.liquidationNumber} generada exitosamente.`)
            setLiqModal({ open: false, isZero: false })
            setSelectedOps([])
            loadOperations(false)
            loadLiquidations()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleReverse = async () => {
        if (!reverseModal.liq) return
        try {
            const res = await fetch(`/api/commissions/liquidations/${reverseModal.liq.id}/reverse`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: reverseModal.reason })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', `Reversión ${data.reversalNumber} generada. Operaciones habilitadas para nueva liquidación.`)
            setReverseModal({ open: false, liq: null, reason: '' })
            loadLiquidations()
            loadOperations(false)
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleAdjust = async () => {
        if (!adjustModal.detail) return
        try {
            const res = await fetch(`/api/commissions/liquidations/${adjustModal.detail.liquidationId}/adjust`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    liquidationDetailId: adjustModal.detail.id,
                    newPercent: Number(adjustModal.newPercent),
                    newAmount: Number(adjustModal.newAmount),
                    reason: adjustModal.reason
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', data.message)
            setAdjustModal({ open: false, detail: null, newPercent: '', newAmount: '', reason: '' })
            loadLiquidations()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handlePayment = async () => {
        if (!payModal.liq) return
        try {
            const res = await fetch('/api/commissions/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    liquidationId: payModal.liq.id,
                    paymentDate: payModal.paymentDate,
                    amount: Number(payModal.amount),
                    paymentMethod: payModal.paymentMethod,
                    reference: payModal.reference,
                    notes: payModal.notes
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', `Pago ${data.paymentNumber} registrado exitosamente.`)
            setPayModal({ ...payModal, open: false, liq: null, amount: '', reference: '', notes: '' })
            loadLiquidations()
            loadPayments()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleSendEmail = async () => {
        if (!emailModal.liq) return
        try {
            const res = await fetch('/api/commissions/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    liquidationId: emailModal.liq.id,
                    recipientEmail: emailModal.recipientEmail,
                    attachmentType: emailModal.attachmentType
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', data.message || 'Envío procesado.')
            setEmailModal({ ...emailModal, open: false, liq: null })
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleSaveConfig = async (sourceOrigin: 'ZEUS' | 'KOREX', portfolioPolicy: 'ONLY_PAID' | 'ALLOW_PENDING') => {
        try {
            const res = await fetch('/api/commissions/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sourceOrigin, portfolioPolicy })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            setConfig(data)
            notify('ok', 'Configuración del módulo actualizada.')
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleCreateClassification = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const res = await fetch('/api/commissions/classifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(classForm)
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', 'Clasificación guardada.')
            setClassForm({ code: '', name: '', description: '' })
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleSaveGeneralRule = async (e: React.FormEvent) => {
        e.preventDefault()
        const isEdit = Boolean(generalRuleForm.id)
        try {
            const res = await fetch('/api/commissions/rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...generalRuleForm, priorityLevel: 5, sellerId: null, classificationId: null })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', isEdit ? 'Regla general actualizada exitosamente.' : 'Regla general guardada exitosamente.')
            setGeneralRuleForm({ ...emptyRuleDraft })
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleSaveScopedRule = async (e: React.FormEvent, scope: 'CLASSIFICATION' | 'SELLER') => {
        e.preventDefault()
        const isEdit = Boolean(scopedRuleForm.id)
        const hasCombo = Boolean((scopedRuleForm.airlineCode && scopedRuleForm.airlineCode !== 'TODAS') || scopedRuleForm.routePattern || (scopedRuleForm.fareClass && scopedRuleForm.fareClass !== 'TODAS'))
        const priorityLevel = scope === 'SELLER' ? (hasCombo ? 1 : 2) : (hasCombo ? 3 : 4)
        try {
            const res = await fetch('/api/commissions/rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...scopedRuleForm,
                    priorityLevel,
                    sellerId: scope === 'SELLER' ? selectedSellerForRules?.id : null,
                    classificationId: scope === 'CLASSIFICATION' ? selectedClassForRules?.id : null
                })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', `Regla de ${scope === 'SELLER' ? 'vendedor' : 'clasificación'} ${isEdit ? 'actualizada' : 'guardada'} exitosamente.`)
            setScopedRuleForm({ ...emptyRuleDraft, isSpecificCombo: false })
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleToggleRuleActive = async (rule: any) => {
        try {
            const res = await fetch('/api/commissions/rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...rule, isActive: !rule.isActive, reason: rule.isActive ? 'Desactivación de regla' : 'Reactivación de regla' })
            })
            if (!res.ok) throw new Error('Error actualizando estado de regla')
            notify('ok', `Regla ${rule.isActive ? 'desactivada' : 'activada'}.`)
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleUpdateSeller = async (sellerId: number, classificationId: string, email: string) => {
        try {
            const res = await fetch('/api/commissions/sellers', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: sellerId, classificationId: classificationId || null, email })
            })
            if (!res.ok) throw new Error('Error actualizando vendedor')
            notify('ok', 'Vendedor actualizado.')
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const renderOperationTable = (
        title: string,
        rows: any[],
        badgeClass: string,
        currentPage: number,
        setPage: React.Dispatch<React.SetStateAction<number>>,
        invoiceSort?: { dir: 'asc' | 'desc'; onToggle: () => void }
    ) => {
        const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
        const safePage = Math.min(currentPage, totalPages)
        const startIdx = (safePage - 1) * pageSize
        const paginatedRows = rows.slice(startIdx, startIdx + pageSize)
        const selectableIds = rows
            .filter(op => op.liquidationStatus !== 'LIQUIDADA_VALOR' && op.liquidationStatus !== 'LIQUIDADA_CERO')
            .map(op => op.id)
        const allSelected = selectableIds.length > 0 && selectableIds.every(id => selectedOps.includes(id))

        const toggleAllTable = () => {
            if (selectableIds.length === 0) return
            setSelectedOps(prev =>
                allSelected
                    ? prev.filter(id => !selectableIds.includes(id))
                    : Array.from(new Set([...prev, ...selectableIds]))
            )
        }

        return (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass}`}>{title}</span>
                        <span className="text-xs text-slate-500">{rows.length} movimiento(s) totales</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                        <span>Mostrar:</span>
                        <select
                            value={pageSize}
                            onChange={e => { setPageSize(Number(e.target.value)); setPaidPage(1); setPortfolioPage(1) }}
                            className="border rounded px-2 py-1 bg-white text-xs"
                        >
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        <span>Página {safePage} de {totalPages}</span>
                        <button
                            disabled={safePage <= 1}
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            className="px-2.5 py-1 border rounded bg-white hover:bg-slate-100 disabled:opacity-40"
                        >
                            Anterior
                        </button>
                        <button
                            disabled={safePage >= totalPages}
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            className="px-2.5 py-1 border rounded bg-white hover:bg-slate-100 disabled:opacity-40"
                        >
                            Siguiente
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50/70 text-slate-600 uppercase border-b border-slate-200">
                            <tr>
                                <th className="p-3 w-8">
                                    <input
                                        type="checkbox"
                                        disabled={selectableIds.length === 0}
                                        checked={allSelected}
                                        onChange={toggleAllTable}
                                        title={allSelected ? 'Desmarcar todos los pendientes' : 'Marcar todos los pendientes'}
                                        className="rounded border-slate-300 cursor-pointer"
                                    />
                                </th>
                                <th className="p-3">
                                    {invoiceSort ? (
                                        <button
                                            type="button"
                                            onClick={invoiceSort.onToggle}
                                            className="inline-flex items-center gap-1 font-semibold hover:text-indigo-700 cursor-pointer"
                                            title="Ordenar por número de factura"
                                        >
                                            Factura <span>{invoiceSort.dir === 'asc' ? '↑' : '↓'}</span>
                                        </button>
                                    ) : 'Factura'}
                                </th>
                                <th className="p-3">Fecha</th>
                                <th className="p-3">Tiquete / Servicio</th>
                                <th className="p-3">Servicio / Concepto</th>
                                <th className="p-3">Pasajero</th>
                                <th className="p-3">Proveedor</th>
                                <th className="p-3">Ruta</th>
                                <th className="p-3">Vendedor</th>
                                <th className="p-3 text-right">Valor Tarifa</th>
                                <th className="p-3 text-right">% Com.</th>
                                <th className="p-3 text-right">Valor Vendedor</th>
                                <th className="p-3 text-right">Saldo Cartera</th>
                                <th className="p-3">Estado Liq.</th>
                                <th className="p-3">Período</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paginatedRows.length === 0 ? (
                                <tr><td colSpan={15} className="p-6 text-center text-slate-400">No hay registros en este grupo con los filtros actuales.</td></tr>
                            ) : paginatedRows.map(op => {
                                const isLiquidated = op.liquidationStatus === 'LIQUIDADA_VALOR' || op.liquidationStatus === 'LIQUIDADA_CERO'
                                return (
                                    <tr key={op.id} className="hover:bg-slate-50/80">
                                        <td className="p-3">
                                            <input
                                                type="checkbox"
                                                disabled={isLiquidated}
                                                checked={selectedOps.includes(op.id)}
                                                onChange={() => toggleOp(op.id)}
                                                className="rounded border-slate-300"
                                            />
                                        </td>
                                        <td className="p-3 font-medium text-slate-800">{op.invoiceNumber}</td>
                                        <td className="p-3 text-slate-600">{new Date(op.invoiceDate).toLocaleDateString()}</td>
                                        <td className="p-3 text-slate-700 max-w-[180px] truncate" title={op.ticketOrService}>{op.ticketOrService}</td>
                                        <td className="p-3">
                                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                                                {getServiceLabel(op)}
                                            </span>
                                        </td>
                                        <td className="p-3 text-slate-600">{op.passengerName || '-'}</td>
                                        <td className="p-3 text-slate-600">{op.providerName || '-'}</td>
                                        <td className="p-3 text-slate-600">{op.routeDescription || `${op.originCity || ''} - ${op.destinationCity || ''}`}</td>
                                        <td className="p-3 text-slate-700">{op.sellerName || op.sellerCode || '-'}</td>
                                        <td className="p-3 text-right font-mono">${Number(op.fareAmount || 0).toLocaleString()}</td>
                                        <td className="p-3 text-right font-mono">
                                            <span className="inline-flex items-center gap-1 justify-end">
                                                {Number(op.appliedPercent || 0)}%
                                                {canEditPercent && op.liquidationStatus === 'PENDIENTE' && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditPercentModal({ open: true, op, newPercent: String(Number(op.appliedPercent || 0)), reason: '' })}
                                                        className="text-indigo-600 hover:text-indigo-800 p-0.5 rounded"
                                                        title="Cambiar % de comisión manualmente (con auditoría)"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </span>
                                        </td>
                                        <td className="p-3 text-right font-mono font-semibold text-emerald-700">${Number(op.commissionAmount || 0).toLocaleString()}</td>
                                        <td className="p-3 text-right font-mono text-amber-700">${Number(op.pendingBalance || 0).toLocaleString()}</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                                op.liquidationStatus === 'LIQUIDADA_VALOR' ? 'bg-emerald-100 text-emerald-800' :
                                                op.liquidationStatus === 'LIQUIDADA_CERO' ? 'bg-slate-200 text-slate-700' :
                                                op.liquidationStatus === 'REVERSADA' ? 'bg-rose-100 text-rose-700' :
                                                'bg-amber-100 text-amber-800'
                                            }`}>
                                                {op.liquidationStatus}
                                            </span>
                                        </td>
                                        <td className="p-3 text-slate-500">{op.liquidationPeriod || '-'}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        )
    }

    const renderMultiPicker = (
        valueCsv: string,
        onChangeCsv: (val: string) => void,
        items: { code: string; name: string }[],
        emptyLabel = '+ Agregar...',
        showCode = true
    ) => {
        const selected = valueCsv ? valueCsv.split(',').map(s => s.trim()).filter(Boolean) : []
        return (
            <div className="space-y-1">
                <select
                    value=""
                    onChange={e => {
                        if (e.target.value) onChangeCsv(toggleConceptToken(valueCsv, e.target.value))
                    }}
                    className="w-full border rounded-lg px-2.5 py-1.5 text-xs bg-white"
                >
                    <option value="">{emptyLabel}</option>
                    {items.map(item => (
                        <option key={item.code} value={item.code}>
                            {showCode ? `${item.code} - ${item.name}` : item.name}
                        </option>
                    ))}
                </select>
                {selected.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                        {selected.map(code => {
                            const found = items.find(i => i.code === code)
                            const chipText = showCode ? code : (found ? found.name : code)
                            return (
                                <span key={code} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[11px] font-medium" title={found?.name || code}>
                                    {chipText.length > 20 ? `${chipText.slice(0, 20)}…` : chipText}
                                    <button type="button" onClick={() => onChangeCsv(toggleConceptToken(valueCsv, code))} className="hover:text-rose-600 font-bold">×</button>
                                </span>
                            )
                        })}
                    </div>
                )}
            </div>
        )
    }

    const renderAirlineMultiPicker = (valueCsv: string, onChangeCsv: (val: string) => void, emptyLabel = 'Aerolínea(s) (Todas)...', includeAllSpecial = false) => (
        <SearchableMultiPicker valueCsv={valueCsv} onChangeCsv={onChangeCsv} items={airlines} emptyLabel={emptyLabel} includeAllSpecial={includeAllSpecial} />
    )

    const renderConceptMultiPicker = (valueCsv: string, onChangeCsv: (val: string) => void, emptyLabel = '+ Agregar concepto...') =>
        renderMultiPicker(valueCsv, onChangeCsv, concepts, emptyLabel, true)

    const generalRules = rules.filter(r => r.priorityLevel === 5 && !r.sellerId && !r.classificationId)
    const classRules = selectedClassForRules ? rules.filter(r => r.classificationId === selectedClassForRules.id) : []
    const sellerRules = selectedSellerForRules ? rules.filter(r => r.sellerId === selectedSellerForRules.id) : []
    const filteredSellers = sellers.filter(s =>
        !sellerSearch ||
        (s.name || '').toLowerCase().includes(sellerSearch.toLowerCase()) ||
        (s.code || '').toLowerCase().includes(sellerSearch.toLowerCase())
    )

    if (accessDeniedMsg) {
        return (
            <div className="p-6 max-w-2xl mx-auto mt-12">
                <div className="bg-white border border-rose-200 rounded-2xl p-8 shadow-sm text-center space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                        <AlertCircle className="w-7 h-7" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">Acceso Restringido</h2>
                    <p className="text-sm text-slate-600">{accessDeniedMsg}</p>
                    <div className="pt-2">
                        <a
                            href="/dashboard"
                            className="inline-flex items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition"
                        >
                            Volver al Inicio
                        </a>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="p-6 max-w-[1600px] mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
                        <TrendingUp className="w-7 h-7 text-indigo-600" />
                        Comisiones por Vendedores
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Fuente Activa: <strong className="text-indigo-700">{config.sourceOrigin}</strong> | Política de Cartera: <strong className="text-slate-700">{config.portfolioPolicy === 'ONLY_PAID' ? 'Solo Facturas Pagadas' : 'Permite Liquidación en Cartera'}</strong>
                    </p>
                </div>

                <button
                    onClick={() => loadOperations(true)}
                    disabled={loading}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Sincronizar {config.sourceOrigin}
                </button>
            </div>

            {message && (
                <div className={`p-3.5 rounded-lg border text-sm flex items-center gap-2 ${
                    message.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                    {message.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{message.text}</span>
                </div>
            )}

            {/* Navigation Tabs - Simplificadas y Claras */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
                {[
                    { key: 'consulta', label: 'Consulta y Liquidación', icon: Search },
                    { key: 'pagos', label: 'Pagos a Vendedores', icon: DollarSign },
                    { key: 'reglas_generales', label: 'Reglas Generales', icon: Sliders },
                    { key: 'clasificaciones', label: 'Clasificaciones', icon: Layers },
                    { key: 'vendedores', label: 'Vendedores', icon: Users },
                    { key: 'historico', label: 'Histórico y Auditoría', icon: History }
                ].map(t => {
                    const Icon = t.icon
                    return (
                        <button
                            key={t.key}
                            onClick={() => {
                                const nextTab = t.key as TabKey
                                setActiveTab(nextTab)
                                if (nextTab === 'consulta' && activeTab !== 'consulta') {
                                    loadOperations(false)
                                }
                            }}
                            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition ${
                                activeTab === t.key
                                    ? 'bg-indigo-600 text-white shadow-sm'
                                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                            }`}
                        >
                            <Icon className="w-4 h-4" />
                            {t.label}
                        </button>
                    )
                })}
            </div>

            {/* TAB 1: CONSULTA Y LIQUIDACIÓN INTEGRADA */}
            {activeTab === 'consulta' && (() => {
                const sellerMap = new Map<string, { key: string; sellerCode: string; sellerName: string; paid: any[]; portfolio: any[]; all: any[] }>()
                for (const op of operations) {
                    const key = String(op.sellerId || op.sellerCode || 'SIN_VENDEDOR')
                    const cur = sellerMap.get(key) || {
                        key,
                        sellerCode: op.sellerCode || '-',
                        sellerName: op.sellerName || op.sellerCode || 'Sin Vendedor',
                        paid: [] as any[],
                        portfolio: [] as any[],
                        all: [] as any[]
                    }
                    cur.all.push(op)
                    if (op.portfolioStatus === 'PAGADA') cur.paid.push(op)
                    else cur.portfolio.push(op)
                    sellerMap.set(key, cur)
                }
                const sortPaidByInvoice = (list: any[]) => [...list].sort((a, b) => {
                    const cmp = String(a.invoiceNumber || '').localeCompare(String(b.invoiceNumber || ''), undefined, { numeric: true, sensitivity: 'base' })
                    if (cmp !== 0) return paidInvoiceSortDir === 'asc' ? cmp : -cmp
                    return Number(a.id || 0) - Number(b.id || 0)
                })
                const sellerGroups = Array.from(sellerMap.values())
                    .map(g => ({ ...g, paid: sortPaidByInvoice(g.paid) }))
                    .sort((a, b) => a.sellerName.localeCompare(b.sellerName))
                const activeGroup = activeSellerTab === 'ALL'
                    ? { key: 'ALL', sellerCode: 'TODOS', sellerName: 'Todos los Vendedores', paid: sortPaidByInvoice(paidInvoices), portfolio: portfolioInvoices, all: operations }
                    : (sellerMap.get(activeSellerTab)
                        ? { ...sellerMap.get(activeSellerTab)!, paid: sortPaidByInvoice(sellerMap.get(activeSellerTab)!.paid) }
                        : (sellerGroups[0] || { key: 'ALL', sellerCode: '-', sellerName: 'Sin resultados', paid: [], portfolio: [], all: [] }))

                return (
                <div className="space-y-5">
                    {/* Filtros */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        <input type="date" value={filters.dateFrom} onChange={e => setFilters({ ...filters, dateFrom: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" title="Fecha inicial" />
                        <input type="date" value={filters.dateTo} onChange={e => setFilters({ ...filters, dateTo: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" title="Fecha final" />
                        <SearchableMultiPicker
                            valueCsv={filters.sellerId}
                            onChangeCsv={val => setFilters({ ...filters, sellerId: val })}
                            items={sellers.map(s => ({
                                code: String(s.id),
                                name: s.code ? `${s.code} - ${s.name}` : s.name,
                                searchExtra: `${s.code || ''} ${s.name || ''}`,
                                hideCode: true
                            }))}
                            emptyLabel="Vendedor(es) (Todos)..."
                        />
                        {renderMultiPicker(
                            filters.classificationId,
                            val => setFilters({ ...filters, classificationId: val }),
                            classifications.map(c => ({ code: String(c.id), name: c.name })),
                            'Clasificación(es) (Todas)...',
                            false
                        )}
                        <input placeholder="No. Factura" value={filters.invoiceNumber} onChange={e => setFilters({ ...filters, invoiceNumber: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs h-fit" />
                        <input placeholder="Tiquete / Servicio" value={filters.ticket} onChange={e => setFilters({ ...filters, ticket: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs h-fit" />
                        <input placeholder="Proveedor" value={filters.provider} onChange={e => setFilters({ ...filters, provider: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs h-fit" />
                        {renderAirlineMultiPicker(filters.airline, val => setFilters({ ...filters, airline: val }), 'Aerolínea(s) (Todas)...')}
                        <input placeholder="Ruta" value={filters.route} onChange={e => setFilters({ ...filters, route: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        {renderConceptMultiPicker(filters.zeusConcept, val => setFilters({ ...filters, zeusConcept: val }), config.sourceOrigin === 'ZEUS' ? 'Concepto(s) Zeus...' : 'Producto(s) Korex...')}
                        <select value={filters.liquidationStatus} onChange={e => setFilters({ ...filters, liquidationStatus: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs">
                            <option value="">Estado Liquidación (Todos)</option>
                            <option value="PENDIENTE">Pendiente</option>
                            <option value="LIQUIDADA_VALOR">Liquidada con valor</option>
                            <option value="LIQUIDADA_CERO">Liquidada en cero</option>
                            <option value="REVERSADA">Reversada</option>
                        </select>
                        <button onClick={() => { setPaidPage(1); setPortfolioPage(1); loadOperations(false) }} className="bg-slate-800 hover:bg-slate-900 text-white rounded-lg px-3 py-1.5 text-xs font-medium h-fit">
                            Aplicar Filtros
                        </button>
                    </div>

                    {/* Barra Integral de Liquidación y Exportación */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/80 border border-indigo-200 rounded-xl px-4 py-3">
                        <span className="text-sm text-indigo-900 font-medium">
                            {selectedOps.length} operación(es) seleccionada(s) para liquidar en este movimiento
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={activeGroup.all.length === 0}
                                onClick={() => handleExportExcel(activeGroup.all, { code: activeGroup.sellerCode, name: activeGroup.sellerName })}
                                className="px-3 py-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                                Exportar Excel
                            </button>
                            <button
                                type="button"
                                disabled={activeGroup.all.length === 0}
                                onClick={() => handleExportPdf(activeGroup.all, { code: activeGroup.sellerCode, name: activeGroup.sellerName })}
                                className="px-3 py-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
                            >
                                <Download className="w-3.5 h-3.5" />
                                Exportar PDF
                            </button>
                            <button
                                disabled={selectedOps.length === 0}
                                onClick={() => setLiqModal({ open: true, isZero: false })}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-40"
                            >
                                Liquidar con Valor
                            </button>
                            <button
                                disabled={selectedOps.length === 0}
                                onClick={() => setLiqModal({ open: true, isZero: true })}
                                className="px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold disabled:opacity-40"
                            >
                                Liquidar en Cero (Autorizado)
                            </button>
                        </div>
                    </div>

                    {/* Pestañas por Vendedor */}
                    {sellerGroups.length > 0 && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
                                {sellerGroups.map(sg => (
                                    <button
                                        key={sg.key}
                                        type="button"
                                        onClick={() => { setActiveSellerTab(sg.key); setPaidPage(1); setPortfolioPage(1) }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                            activeGroup.key === sg.key
                                                ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                        {sg.sellerCode !== '-' ? `${sg.sellerCode} - ` : ''}{sg.sellerName} ({sg.all.length})
                                    </button>
                                ))}
                                {sellerGroups.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => { setActiveSellerTab('ALL'); setPaidPage(1); setPortfolioPage(1) }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                                            activeGroup.key === 'ALL'
                                                ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                        }`}
                                    >
                                        Todos ({operations.length})
                                    </button>
                                )}
                            </div>

                            {/* Encabezado del Vendedor Activo */}
                            <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
                                <div className="flex flex-wrap items-center gap-4">
                                    <span><strong className="text-slate-500">Código Vendedor:</strong> <span className="font-semibold text-slate-800">{activeGroup.sellerCode}</span></span>
                                    <span><strong className="text-slate-500">Vendedor:</strong> <span className="font-semibold text-indigo-700">{activeGroup.sellerName}</span></span>
                                </div>
                                <div className="text-slate-500">
                                    Filtro: <strong>{filters.dateFrom || '-'}</strong> al <strong>{filters.dateTo || '-'}</strong> | Movimientos: <strong>{activeGroup.all.length}</strong>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Grupos A y B del Vendedor Activo */}
                    {renderOperationTable('A. Facturas Pagadas', activeGroup.paid, 'bg-emerald-100 text-emerald-800', paidPage, setPaidPage, {
                        dir: paidInvoiceSortDir,
                        onToggle: () => {
                            setPaidInvoiceSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
                            setPaidPage(1)
                        }
                    })}
                    {renderOperationTable('B. Facturas en Cartera (Saldo Pendiente)', activeGroup.portfolio, 'bg-amber-100 text-amber-800', portfolioPage, setPortfolioPage)}

                    {/* Sección Integrada de Liquidaciones Generadas, Ajustes y Reversiones */}
                    <div className="pt-4 border-t border-slate-200 space-y-3">
                        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-indigo-600" />
                            Documentos de Liquidación Generados ({liquidations.length})
                        </h2>
                        {liquidations.length === 0 ? (
                            <div className="bg-white p-6 rounded-xl border text-center text-slate-400 text-xs">
                                Aún no se han generado documentos de liquidación. Seleccione operaciones arriba para liquidar.
                            </div>
                        ) : liquidations.map(liq => (
                            <div key={liq.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-800">{liq.liquidationNumber}</span>
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                                liq.status === 'ACTIVA' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                            }`}>{liq.status}</span>
                                            {liq.isZeroLiquidation && <span className="px-2 py-0.5 rounded-full text-xs bg-slate-200 text-slate-700">En Cero</span>}
                                            <span className="px-2 py-0.5 rounded-full text-xs bg-indigo-50 text-indigo-700">Pago: {liq.paymentStatus}</span>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1">
                                            Vendedor: <strong>{liq.sellerName}</strong> | Período: <strong>{liq.periodLabel}</strong> ({liq.periodType}) | Tarifa: ${Number(liq.totalFare).toLocaleString()} | Comisión: <strong>${Number(liq.totalCommission).toLocaleString()}</strong> | Pendiente: <strong>${Number(liq.pendingPayment).toLocaleString()}</strong>
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {liq.status === 'ACTIVA' && !liq.isZeroLiquidation && Number(liq.pendingPayment) > 0 && (
                                            <button
                                                onClick={() => setPayModal({ ...payModal, open: true, liq, amount: String(liq.pendingPayment) })}
                                                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium flex items-center gap-1"
                                            >
                                                <DollarSign className="w-3.5 h-3.5" /> Registrar Pago
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setEmailModal({ open: true, liq, recipientEmail: '', attachmentType: 'EXCEL' })}
                                            className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium flex items-center gap-1"
                                        >
                                            <Mail className="w-3.5 h-3.5" /> Enviar Correo
                                        </button>
                                        {liq.status === 'ACTIVA' && Number(liq.totalPaid) === 0 && (
                                            <button
                                                onClick={() => setReverseModal({ open: true, liq, reason: '' })}
                                                className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-medium flex items-center gap-1"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" /> Reversar
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {liq.details && liq.details.length > 0 && (
                                    <div className="overflow-x-auto border-t border-slate-100 pt-2">
                                        <table className="w-full text-xs text-left">
                                            <thead className="text-slate-500">
                                                <tr>
                                                    <th className="py-1 pr-3">Factura</th>
                                                    <th className="py-1 pr-3">Tiquete / Servicio</th>
                                                    <th className="py-1 pr-3">Categoría</th>
                                                    <th className="py-1 pr-3 text-right">Tarifa</th>
                                                    <th className="py-1 pr-3 text-right">%</th>
                                                    <th className="py-1 pr-3 text-right">Comisión</th>
                                                    <th className="py-1">Acción</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {liq.details.map((d: any) => (
                                                    <tr key={d.id}>
                                                        <td className="py-1.5 pr-3 font-medium">{d.invoiceNumber}</td>
                                                        <td className="py-1.5 pr-3">{d.ticketOrService}</td>
                                                        <td className="py-1.5 pr-3">{d.serviceCategory}</td>
                                                        <td className="py-1.5 pr-3 text-right">${Number(d.fareAmount).toLocaleString()}</td>
                                                        <td className="py-1.5 pr-3 text-right">{d.appliedPercent}%</td>
                                                        <td className="py-1.5 pr-3 text-right font-semibold">${Number(d.commissionAmount).toLocaleString()}</td>
                                                        <td className="py-1.5">
                                                            {liq.status === 'ACTIVA' && Number(liq.totalPaid) === 0 && (
                                                                <button
                                                                    onClick={() => setAdjustModal({
                                                                        open: true,
                                                                        detail: d,
                                                                        newPercent: String(d.appliedPercent),
                                                                        newAmount: String(d.commissionAmount),
                                                                        reason: ''
                                                                    })}
                                                                    className="text-indigo-600 hover:underline flex items-center gap-1"
                                                                >
                                                                    <Edit3 className="w-3 h-3" /> Ajustar
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
                )
            })()}

            {/* TAB 2: PAGOS */}
            {activeTab === 'pagos' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 bg-slate-50 border-b font-semibold text-sm text-slate-700">Histórico de Pagos a Vendedores</div>
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                            <tr>
                                <th className="p-3">Comprobante</th>
                                <th className="p-3">Liquidación</th>
                                <th className="p-3">Fecha Pago</th>
                                <th className="p-3">Medio</th>
                                <th className="p-3">Referencia</th>
                                <th className="p-3 text-right">Valor Pagado</th>
                                <th className="p-3">Notas</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {payments.length === 0 ? (
                                <tr><td colSpan={7} className="p-6 text-center text-slate-400">No hay pagos registrados.</td></tr>
                            ) : payments.map(p => (
                                <tr key={p.id}>
                                    <td className="p-3 font-medium">{p.paymentNumber}</td>
                                    <td className="p-3">{p.liquidation?.liquidationNumber || p.liquidationId}</td>
                                    <td className="p-3">{new Date(p.paymentDate).toLocaleDateString()}</td>
                                    <td className="p-3">{p.paymentMethod}</td>
                                    <td className="p-3">{p.reference || '-'}</td>
                                    <td className="p-3 text-right font-semibold text-emerald-700">${Number(p.amount).toLocaleString()}</td>
                                    <td className="p-3 text-slate-500">{p.notes || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* TAB 3: REGLAS GENERALES (SEPARADA Y CLARA) */}
            {activeTab === 'reglas_generales' && (
                <div className="space-y-6">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                            <Settings2 className="w-4 h-4 text-indigo-600" />
                            Parámetros Generales del Módulo
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">Fuente de Datos de Ventas</label>
                                <select
                                    value={config.sourceOrigin}
                                    onChange={e => handleSaveConfig(e.target.value as 'ZEUS' | 'KOREX', config.portfolioPolicy)}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                >
                                    <option value="ZEUS">Zeus ERP (Solo Lectura)</option>
                                    <option value="KOREX">Korex (Facturación Interna)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">Política Global de Cartera</label>
                                <select
                                    value={config.portfolioPolicy}
                                    onChange={e => handleSaveConfig(config.sourceOrigin, e.target.value as 'ONLY_PAID' | 'ALLOW_PENDING')}
                                    className="w-full border rounded-lg px-3 py-2 text-sm"
                                >
                                    <option value="ONLY_PAID">Liquidar solo Facturas Pagadas</option>
                                    <option value="ALLOW_PENDING">Permitir Liquidación Anticipada en Cartera</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="font-bold text-slate-800">
                                    {generalRuleForm.id ? `Editando Regla General: ${generalRuleForm.name}` : 'Nueva Regla General del Sistema (Nivel 5)'}
                                </h3>
                                <p className="text-xs text-slate-500">Aplica por defecto a cualquier vendedor cuando no exista una regla específica de vendedor ni de clasificación.</p>
                            </div>
                            {generalRuleForm.id && (
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                                    Modo Edición (ID #{generalRuleForm.id})
                                </span>
                            )}
                        </div>
                        <form onSubmit={handleSaveGeneralRule} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            <div className="sm:col-span-2">
                                <label className="block font-medium text-slate-600 mb-1">Nombre de la Regla *</label>
                                <input required placeholder="Ej. Tiquetes Nacionales Origen Colombia" value={generalRuleForm.name} onChange={e => setGeneralRuleForm({ ...generalRuleForm, name: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Porcentaje Comisión (%) *</label>
                                <input required type="number" step="0.01" value={generalRuleForm.commissionPercent} onChange={e => setGeneralRuleForm({ ...generalRuleForm, commissionPercent: e.target.value })} className="w-full border rounded-lg px-3 py-2 font-semibold" />
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">País Origen</label>
                                <input placeholder="COLOMBIA (o vacío = cualquiera)" value={generalRuleForm.originCountry} onChange={e => setGeneralRuleForm({ ...generalRuleForm, originCountry: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Aerolínea (Opcional)</label>
                                {renderAirlineMultiPicker(generalRuleForm.airlineCode, val => setGeneralRuleForm({ ...generalRuleForm, airlineCode: val }), 'No filtrar por aerolínea', true)}
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">{config.sourceOrigin === 'ZEUS' ? 'Concepto(s) Zeus (Opcional, múltiples)' : 'Producto(s) Korex (Opcional)'}</label>
                                {renderConceptMultiPicker(generalRuleForm.zeusConceptCode, val => setGeneralRuleForm({ ...generalRuleForm, zeusConceptCode: val }), 'No filtrar por concepto')}
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Ruta (Opcional)</label>
                                <input placeholder="Ej. BOG - MDE" value={generalRuleForm.routePattern} onChange={e => setGeneralRuleForm({ ...generalRuleForm, routePattern: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Clase Tarifaria (Opcional)</label>
                                <input placeholder="Ej. Y o TODAS" value={generalRuleForm.fareClass} onChange={e => setGeneralRuleForm({ ...generalRuleForm, fareClass: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Política Cartera</label>
                                <select value={generalRuleForm.liquidationPolicy} onChange={e => setGeneralRuleForm({ ...generalRuleForm, liquidationPolicy: e.target.value })} className="w-full border rounded-lg px-3 py-2">
                                    <option value="ONLY_PAID">Solo Factura Pagada</option>
                                    <option value="ANY_PORTFOLIO">Permite en Cartera</option>
                                </select>
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Vigencia Desde *</label>
                                <input required type="date" value={generalRuleForm.validFrom} onChange={e => setGeneralRuleForm({ ...generalRuleForm, validFrom: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Vigencia Hasta (Opcional)</label>
                                <input type="date" value={generalRuleForm.validTo} onChange={e => setGeneralRuleForm({ ...generalRuleForm, validTo: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <div className="flex items-end gap-2">
                                <button type="submit" className={`flex-1 ${generalRuleForm.id ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white rounded-lg px-4 py-2 font-semibold`}>
                                    {generalRuleForm.id ? 'Actualizar Regla' : 'Guardar Regla General'}
                                </button>
                                {generalRuleForm.id && (
                                    <button type="button" onClick={() => setGeneralRuleForm({ ...emptyRuleDraft })} className="bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg px-3 py-2 font-semibold">
                                        Cancelar
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-slate-800 mb-3">Reglas Generales Registradas ({generalRules.length})</h3>
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                                <tr>
                                    <th className="p-2.5">Nombre</th>
                                    <th className="p-2.5">Concepto(s)</th>
                                    <th className="p-2.5">Origen / Aerolínea / Ruta / Clase</th>
                                    <th className="p-2.5 text-right">%</th>
                                    <th className="p-2.5">Vigencia</th>
                                    <th className="p-2.5">Estado</th>
                                    <th className="p-2.5 text-center">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {generalRules.length === 0 ? (
                                    <tr><td colSpan={7} className="p-4 text-center text-slate-400">No hay reglas generales configuradas.</td></tr>
                                ) : generalRules.map(r => (
                                    <tr key={r.id} className={generalRuleForm.id === r.id ? 'bg-indigo-50/60' : ''}>
                                        <td className="p-2.5 font-medium">{r.name}</td>
                                        <td className="p-2.5">{r.zeusConceptCode || 'Todos'}</td>
                                        <td className="p-2.5">{[r.originCountry, r.airlineCode, r.routePattern, r.fareClass].filter(Boolean).join(' / ') || 'General'}</td>
                                        <td className="p-2.5 text-right font-bold text-emerald-700">{r.commissionPercent}%</td>
                                        <td className="p-2.5">{new Date(r.validFrom).toLocaleDateString()} - {r.validTo ? new Date(r.validTo).toLocaleDateString() : 'Indefinida'}</td>
                                        <td className="p-2.5">
                                            <button onClick={() => handleToggleRuleActive(r)} className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                                {r.isActive ? 'Activa' : 'Inactiva'}
                                            </button>
                                        </td>
                                        <td className="p-2.5 text-center">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setGeneralRuleForm(ruleToDraft(r))
                                                    window.scrollTo({ top: 0, behavior: 'smooth' })
                                                }}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium"
                                                title="Editar regla"
                                            >
                                                <Edit3 className="w-3.5 h-3.5" /> Editar
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* TAB 4: CLASIFICACIONES Y SUS REGLAS + VENDEDORES ASIGNADOS */}
            {activeTab === 'clasificaciones' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                        <h3 className="font-bold text-slate-800">Clasificaciones de Vendedores</h3>
                        <form onSubmit={handleCreateClassification} className="space-y-2.5 text-xs">
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block font-medium text-slate-600 mb-1">Código *</label>
                                    <input required placeholder="Ej. CORP" value={classForm.code} onChange={e => setClassForm({ ...classForm, code: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                                </div>
                                <div>
                                    <label className="block font-medium text-slate-600 mb-1">Nombre *</label>
                                    <input required placeholder="Ej. Corporativos" value={classForm.name} onChange={e => setClassForm({ ...classForm, name: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                                </div>
                            </div>
                            <div>
                                <label className="block font-medium text-slate-600 mb-1">Descripción (Opcional)</label>
                                <input placeholder="Descripción breve..." value={classForm.description} onChange={e => setClassForm({ ...classForm, description: e.target.value })} className="w-full border rounded-lg px-3 py-2" />
                            </div>
                            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-3 py-2 font-semibold flex items-center justify-center gap-1">
                                <Plus className="w-4 h-4" /> Crear Clasificación
                            </button>
                        </form>

                        <div className="divide-y divide-slate-100 border-t pt-2">
                            {classifications.map(c => (
                                <div key={c.id} className={`py-2.5 px-2 rounded-lg flex items-center justify-between ${selectedClassForRules?.id === c.id ? 'bg-indigo-50' : ''}`}>
                                    <div>
                                        <div className="font-semibold text-sm text-slate-800">{c.name} <span className="text-xs font-mono text-slate-500">({c.code})</span></div>
                                        {c.description && <div className="text-xs text-slate-500">{c.description}</div>}
                                    </div>
                                    <button
                                        onClick={() => { setSelectedClassForRules(c); setScopedRuleForm({ ...emptyRuleDraft, isSpecificCombo: false }); setSellerToAddId('') }}
                                        className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium"
                                    >
                                        Configurar
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-7 space-y-5">
                        {!selectedClassForRules ? (
                            <div className="bg-white p-12 rounded-xl border border-slate-200 shadow-sm text-center text-slate-400 text-sm">
                                Seleccione una clasificación a la izquierda y haga clic en <strong>Configurar</strong> para asignar vendedores y administrar sus reglas específicas (Niveles 3 y 4).
                            </div>
                        ) : (
                            <>
                                {/* Vendedores que pertenecen a esta clasificación */}
                                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                                    <h3 className="font-bold text-slate-800">Vendedores en la Clasificación: {selectedClassForRules.name}</h3>
                                    <div className="flex flex-wrap gap-2 items-start">
                                        <div className="flex-1 min-w-[220px]">
                                            <label className="block text-xs font-medium text-slate-600 mb-1">Agregar Vendedor(es) a esta Clasificación</label>
                                            {renderMultiPicker(
                                                sellerToAddId,
                                                setSellerToAddId,
                                                sellers
                                                    .filter(s => s.classificationId !== selectedClassForRules.id)
                                                    .map(s => ({ code: String(s.id), name: `${s.name} (${s.code || 'Sin código'})` })),
                                                'Seleccione uno o más vendedores...',
                                                false
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            disabled={!sellerToAddId}
                                            onClick={async () => {
                                                const ids = sellerToAddId.split(',').map(x => Number(x.trim())).filter(n => Number.isFinite(n) && n > 0)
                                                for (const sid of ids) {
                                                    const s = sellers.find(x => x.id === sid)
                                                    await handleUpdateSeller(sid, String(selectedClassForRules.id), s?.email || '')
                                                }
                                                setSellerToAddId('')
                                            }}
                                            className="mt-5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold disabled:opacity-40"
                                        >
                                            + Agregar Vendedor(es)
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-2 pt-1">
                                        {sellers.filter(s => s.classificationId === selectedClassForRules.id).length === 0 ? (
                                            <span className="text-xs text-slate-400">No hay vendedores asignados a esta clasificación aún.</span>
                                        ) : sellers.filter(s => s.classificationId === selectedClassForRules.id).map(s => (
                                            <span key={s.id} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-medium border">
                                                {s.name} ({s.code || '-'})
                                                <button
                                                    type="button"
                                                    onClick={() => handleUpdateSeller(s.id, '', s.email || '')}
                                                    className="text-rose-600 hover:text-rose-800 font-bold"
                                                    title="Quitar de esta clasificación"
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Reglas de esta clasificación */}
                                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                                    <div className="border-b pb-3">
                                        <h3 className="font-bold text-slate-800">Reglas de la Clasificación: {selectedClassForRules.name}</h3>
                                        <p className="text-xs text-slate-500">Aplican con prioridad superior a las Reglas Generales del Sistema.</p>
                                    </div>
                                    <form onSubmit={e => handleSaveScopedRule(e, 'CLASSIFICATION')} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                                        <div className="sm:col-span-2">
                                            <label className="block font-medium text-slate-600 mb-1">Nombre de la Regla *</label>
                                            <input required placeholder="Ej. Comisión Corporativa Avianca" value={scopedRuleForm.name} onChange={e => setScopedRuleForm({ ...scopedRuleForm, name: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">% Comisión *</label>
                                            <input required type="number" step="0.01" placeholder="Ej. 5" value={scopedRuleForm.commissionPercent} onChange={e => setScopedRuleForm({ ...scopedRuleForm, commissionPercent: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5 font-semibold" />
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">{config.sourceOrigin === 'ZEUS' ? 'Concepto(s) Zeus (Opcional)' : 'Producto(s) Korex (Opcional)'}</label>
                                            {renderConceptMultiPicker(scopedRuleForm.zeusConceptCode, val => setScopedRuleForm({ ...scopedRuleForm, zeusConceptCode: val }), 'No filtrar por concepto')}
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">Aerolínea (Opcional)</label>
                                            {renderAirlineMultiPicker(scopedRuleForm.airlineCode, val => setScopedRuleForm({ ...scopedRuleForm, airlineCode: val }), 'No filtrar por aerolínea', true)}
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">Ruta (Opcional)</label>
                                            <input placeholder="Ej. BOG - MDE" value={scopedRuleForm.routePattern} onChange={e => setScopedRuleForm({ ...scopedRuleForm, routePattern: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">Clase Tarifaria (Opcional)</label>
                                            <input placeholder="Ej. Y o TODAS" value={scopedRuleForm.fareClass} onChange={e => setScopedRuleForm({ ...scopedRuleForm, fareClass: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">Política de Cartera</label>
                                            <select value={scopedRuleForm.liquidationPolicy} onChange={e => setScopedRuleForm({ ...scopedRuleForm, liquidationPolicy: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5">
                                                <option value="ONLY_PAID">Solo Factura Pagada</option>
                                                <option value="ANY_PORTFOLIO">Permite en Cartera</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">Vigencia Desde *</label>
                                            <input required type="date" value={scopedRuleForm.validFrom} onChange={e => setScopedRuleForm({ ...scopedRuleForm, validFrom: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                        </div>
                                        <div>
                                            <label className="block font-medium text-slate-600 mb-1">Vigencia Hasta (Opcional)</label>
                                            <input type="date" value={scopedRuleForm.validTo} onChange={e => setScopedRuleForm({ ...scopedRuleForm, validTo: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                        </div>
                                        <div className="flex items-end gap-2">
                                            <button type="submit" className={`flex-1 ${scopedRuleForm.id ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white rounded-lg px-3 py-1.5 font-semibold`}>
                                                {scopedRuleForm.id ? 'Actualizar Regla' : 'Agregar Regla'}
                                            </button>
                                            {scopedRuleForm.id && (
                                                <button type="button" onClick={() => setScopedRuleForm({ ...emptyRuleDraft, isSpecificCombo: false })} className="bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold">
                                                    Cancelar
                                                </button>
                                            )}
                                        </div>
                                    </form>

                                <table className="w-full text-xs text-left border-t pt-2">
                                    <thead className="bg-slate-50 text-slate-600 uppercase">
                                        <tr>
                                            <th className="p-2">Nivel</th>
                                            <th className="p-2">Regla</th>
                                            <th className="p-2">Criterio</th>
                                            <th className="p-2 text-right">%</th>
                                            <th className="p-2">Vigencia</th>
                                            <th className="p-2">Estado</th>
                                            <th className="p-2 text-center">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {classRules.map(r => (
                                            <tr key={r.id} className={scopedRuleForm.id === r.id ? 'bg-indigo-50/60' : ''}>
                                                <td className="p-2">Nivel {r.priorityLevel}</td>
                                                <td className="p-2 font-medium">{r.name}</td>
                                                <td className="p-2">{[r.zeusConceptCode || r.serviceCategory, r.airlineCode, r.routePattern].filter(Boolean).join(' / ')}</td>
                                                <td className="p-2 text-right font-bold text-emerald-700">{r.commissionPercent}%</td>
                                                <td className="p-2">{new Date(r.validFrom).toLocaleDateString()}</td>
                                                <td className="p-2">
                                                    <button onClick={() => handleToggleRuleActive(r)} className={`px-2 py-0.5 rounded-full text-[11px] ${r.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                                        {r.isActive ? 'Activa' : 'Inactiva'}
                                                    </button>
                                                </td>
                                                <td className="p-2 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => setScopedRuleForm({ ...ruleToDraft(r), isSpecificCombo: false })}
                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium"
                                                        title="Editar regla"
                                                    >
                                                        <Edit3 className="w-3 h-3" /> Editar
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 5: VENDEDORES Y SUS REGLAS INDIVIDUALES */}
            {activeTab === 'vendedores' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-slate-800">Vendedores</h3>
                            <input
                                placeholder="Buscar vendedor..."
                                value={sellerSearch}
                                onChange={e => setSellerSearch(e.target.value)}
                                className="border rounded-lg px-2.5 py-1.5 text-xs w-48"
                            />
                        </div>
                        <div className="overflow-x-auto max-h-[520px]">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                                    <tr>
                                        <th className="p-2">Vendedor</th>
                                        <th className="p-2">Correo</th>
                                        <th className="p-2">Clasificación</th>
                                        <th className="p-2">Reglas</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredSellers.map(s => (
                                        <tr key={s.id} className={selectedSellerForRules?.id === s.id ? 'bg-indigo-50' : ''}>
                                            <td className="p-2">
                                                <div className="font-medium text-slate-800">{s.name}</div>
                                                <div className="text-[11px] font-mono text-slate-400">{s.code || '-'}</div>
                                            </td>
                                            <td className="p-2">
                                                <div className="flex gap-1">
                                                    <input
                                                        value={sellerEmailEdits[s.id] ?? ''}
                                                        onChange={e => setSellerEmailEdits({ ...sellerEmailEdits, [s.id]: e.target.value })}
                                                        onBlur={() => handleUpdateSeller(s.id, s.classificationId ? String(s.classificationId) : '', sellerEmailEdits[s.id] || '')}
                                                        placeholder="correo@dominio.com"
                                                        className="border rounded px-2 py-1 text-xs w-36"
                                                    />
                                                </div>
                                            </td>
                                            <td className="p-2">
                                                <select
                                                    value={s.classificationId || ''}
                                                    onChange={e => handleUpdateSeller(s.id, e.target.value, sellerEmailEdits[s.id] || '')}
                                                    className="border rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="">Individual</option>
                                                    {classifications.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                            </td>
                                            <td className="p-2">
                                                <button
                                                    onClick={() => { setSelectedSellerForRules(s); setScopedRuleForm({ ...emptyRuleDraft, isSpecificCombo: false }) }}
                                                    className="px-2.5 py-1 bg-indigo-600 text-white rounded text-[11px] font-medium"
                                                >
                                                    Reglas
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                        {!selectedSellerForRules ? (
                            <div className="py-12 text-center text-slate-400 text-sm">
                                Seleccione un vendedor y pulse <strong>Reglas</strong> para configurar sus porcentajes o excepciones individuales (Niveles 1 y 2).
                            </div>
                        ) : (
                            <>
                                <div className="border-b pb-3">
                                    <h3 className="font-bold text-slate-800">Reglas Particulares de: {selectedSellerForRules.name}</h3>
                                    <p className="text-xs text-slate-500">Máxima prioridad en el cálculo (Niveles 1 y 2), sobre cualquier clasificación o regla general.</p>
                                </div>
                                <form onSubmit={e => handleSaveScopedRule(e, 'SELLER')} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                                    <div className="sm:col-span-2">
                                        <label className="block font-medium text-slate-600 mb-1">Nombre de la Regla *</label>
                                        <input required placeholder="Ej. Avianca Tiquetes" value={scopedRuleForm.name} onChange={e => setScopedRuleForm({ ...scopedRuleForm, name: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">% Comisión *</label>
                                        <input required type="number" step="0.01" placeholder="Ej. 10" value={scopedRuleForm.commissionPercent} onChange={e => setScopedRuleForm({ ...scopedRuleForm, commissionPercent: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5 font-semibold" />
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">{config.sourceOrigin === 'ZEUS' ? 'Concepto(s) Zeus (Opcional)' : 'Producto(s) Korex (Opcional)'}</label>
                                        {renderConceptMultiPicker(scopedRuleForm.zeusConceptCode, val => setScopedRuleForm({ ...scopedRuleForm, zeusConceptCode: val }), 'No filtrar por concepto')}
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">Aerolínea (Opcional)</label>
                                        {renderAirlineMultiPicker(scopedRuleForm.airlineCode, val => setScopedRuleForm({ ...scopedRuleForm, airlineCode: val }), 'No filtrar por aerolínea', true)}
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">Ruta (Opcional)</label>
                                        <input placeholder="Ej. BOG - MDE" value={scopedRuleForm.routePattern} onChange={e => setScopedRuleForm({ ...scopedRuleForm, routePattern: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">Clase Tarifaria (Opcional)</label>
                                        <input placeholder="Ej. Y o TODAS" value={scopedRuleForm.fareClass} onChange={e => setScopedRuleForm({ ...scopedRuleForm, fareClass: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">Política de Cartera</label>
                                        <select value={scopedRuleForm.liquidationPolicy} onChange={e => setScopedRuleForm({ ...scopedRuleForm, liquidationPolicy: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5">
                                            <option value="ONLY_PAID">Solo Factura Pagada</option>
                                            <option value="ANY_PORTFOLIO">Permite en Cartera</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">Vigencia Desde *</label>
                                        <input required type="date" value={scopedRuleForm.validFrom} onChange={e => setScopedRuleForm({ ...scopedRuleForm, validFrom: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                    </div>
                                    <div>
                                        <label className="block font-medium text-slate-600 mb-1">Vigencia Hasta (Opcional)</label>
                                        <input type="date" value={scopedRuleForm.validTo} onChange={e => setScopedRuleForm({ ...scopedRuleForm, validTo: e.target.value })} className="w-full border rounded-lg px-2.5 py-1.5" />
                                    </div>
                                    <div className="flex items-end gap-2">
                                        <button type="submit" className={`flex-1 ${scopedRuleForm.id ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white rounded-lg px-3 py-1.5 font-semibold`}>
                                            {scopedRuleForm.id ? 'Actualizar Regla' : 'Guardar Regla'}
                                        </button>
                                        {scopedRuleForm.id && (
                                            <button type="button" onClick={() => setScopedRuleForm({ ...emptyRuleDraft, isSpecificCombo: false })} className="bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg px-2.5 py-1.5 font-semibold">
                                                Cancelar
                                            </button>
                                        )}
                                    </div>
                                </form>

                                <table className="w-full text-xs text-left border-t pt-2">
                                    <thead className="bg-slate-50 text-slate-600 uppercase">
                                        <tr>
                                            <th className="p-2">Nivel</th>
                                            <th className="p-2">Regla</th>
                                            <th className="p-2">Criterio</th>
                                            <th className="p-2 text-right">%</th>
                                            <th className="p-2">Estado</th>
                                            <th className="p-2 text-center">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {sellerRules.map(r => (
                                            <tr key={r.id} className={scopedRuleForm.id === r.id ? 'bg-indigo-50/60' : ''}>
                                                <td className="p-2">Nivel {r.priorityLevel}</td>
                                                <td className="p-2 font-medium">{r.name}</td>
                                                <td className="p-2">{[r.zeusConceptCode || r.serviceCategory, r.airlineCode, r.routePattern].filter(Boolean).join(' / ')}</td>
                                                <td className="p-2 text-right font-bold text-emerald-700">{r.commissionPercent}%</td>
                                                <td className="p-2">
                                                    <button onClick={() => handleToggleRuleActive(r)} className={`px-2 py-0.5 rounded-full text-[11px] ${r.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                                        {r.isActive ? 'Activa' : 'Inactiva'}
                                                    </button>
                                                </td>
                                                <td className="p-2 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => setScopedRuleForm({ ...ruleToDraft(r), isSpecificCombo: false })}
                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium"
                                                        title="Editar regla"
                                                    >
                                                        <Edit3 className="w-3 h-3" /> Editar
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* TAB 6: HISTÓRICO Y AUDITORÍA */}
            {activeTab === 'historico' && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3 bg-slate-50 border-b font-semibold text-sm text-slate-700 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-600" /> Auditoría de Operaciones ({auditData.auditLogs?.length || 0})
                    </div>
                    <div className="overflow-x-auto max-h-96">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                                <tr>
                                    <th className="p-2.5">Fecha</th>
                                    <th className="p-2.5">Usuario ID</th>
                                    <th className="p-2.5">Operación</th>
                                    <th className="p-2.5">Entidad</th>
                                    <th className="p-2.5">Motivo</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {(auditData.auditLogs || []).map((a: any) => (
                                    <tr key={a.id}>
                                        <td className="p-2.5">{new Date(a.createdAt).toLocaleString()}</td>
                                        <td className="p-2.5">{a.userId}</td>
                                        <td className="p-2.5 font-medium">{a.operation}</td>
                                        <td className="p-2.5">{a.entityType} ({a.entityId})</td>
                                        <td className="p-2.5 text-slate-500">{a.reason || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* MODAL LIQUIDAR */}
            {liqModal.open && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
                        <h3 className="font-bold text-lg text-slate-800">
                            {liqModal.isZero ? 'Liquidación en Cero (Autorizada)' : 'Generar Liquidación de Comisiones'}
                        </h3>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="block text-slate-600 mb-1">Tipo Período</label>
                                <select value={liqForm.periodType} onChange={e => setLiqForm({ ...liqForm, periodType: e.target.value })} className="w-full border rounded-lg p-2">
                                    <option value="SEMANAL">Semanal</option>
                                    <option value="QUINCENAL">Quincenal</option>
                                    <option value="MENSUAL">Mensual</option>
                                    <option value="PERSONALIZADO">Personalizado</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-slate-600 mb-1">Etiqueta Período</label>
                                <input value={liqForm.periodLabel} onChange={e => setLiqForm({ ...liqForm, periodLabel: e.target.value })} className="w-full border rounded-lg p-2" />
                            </div>
                            <div>
                                <label className="block text-slate-600 mb-1">Fecha Inicio</label>
                                <input type="date" value={liqForm.periodStart} onChange={e => setLiqForm({ ...liqForm, periodStart: e.target.value })} className="w-full border rounded-lg p-2" />
                            </div>
                            <div>
                                <label className="block text-slate-600 mb-1">Fecha Fin</label>
                                <input type="date" value={liqForm.periodEnd} onChange={e => setLiqForm({ ...liqForm, periodEnd: e.target.value })} className="w-full border rounded-lg p-2" />
                            </div>
                        </div>
                        {liqModal.isZero && (
                            <div>
                                <label className="block text-xs font-semibold text-rose-700 mb-1">Motivo Obligatorio de Liquidación en Cero *</label>
                                <textarea rows={3} value={liqForm.zeroReason} onChange={e => setLiqForm({ ...liqForm, zeroReason: e.target.value })} className="w-full border rounded-lg p-2 text-xs" placeholder="Explique el motivo..." />
                            </div>
                        )}
                        <div>
                            <label className="block text-xs text-slate-600 mb-1">Observaciones</label>
                            <input value={liqForm.observations} onChange={e => setLiqForm({ ...liqForm, observations: e.target.value })} className="w-full border rounded-lg p-2 text-xs" />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button onClick={() => setLiqModal({ open: false, isZero: false })} className="px-4 py-2 border rounded-lg text-xs">Cancelar</button>
                            <button onClick={handleLiquidate} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">Confirmar Liquidación</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL REVERSAR */}
            {reverseModal.open && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl">
                        <h3 className="font-bold text-lg text-rose-700">Reversar Liquidación {reverseModal.liq?.liquidationNumber}</h3>
                        <p className="text-xs text-slate-600">Se generará un documento independiente de reversión conservando intacta la liquidación original.</p>
                        <textarea rows={3} value={reverseModal.reason} onChange={e => setReverseModal({ ...reverseModal, reason: e.target.value })} className="w-full border rounded-lg p-2 text-xs" placeholder="Motivo obligatorio de reversión..." />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setReverseModal({ open: false, liq: null, reason: '' })} className="px-4 py-2 border rounded-lg text-xs">Cancelar</button>
                            <button onClick={handleReverse} className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold">Confirmar Reversión</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL AJUSTAR */}
            {adjustModal.open && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl">
                        <h3 className="font-bold text-lg text-slate-800">Ajustar Detalle de Liquidación</h3>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="block text-slate-600 mb-1">Nuevo % Comisión</label>
                                <input type="number" step="0.01" value={adjustModal.newPercent} onChange={e => setAdjustModal({ ...adjustModal, newPercent: e.target.value })} className="w-full border rounded-lg p-2" />
                            </div>
                            <div>
                                <label className="block text-slate-600 mb-1">Nuevo Valor Comisión</label>
                                <input type="number" step="0.01" value={adjustModal.newAmount} onChange={e => setAdjustModal({ ...adjustModal, newAmount: e.target.value })} className="w-full border rounded-lg p-2" />
                            </div>
                        </div>
                        <textarea rows={3} value={adjustModal.reason} onChange={e => setAdjustModal({ ...adjustModal, reason: e.target.value })} className="w-full border rounded-lg p-2 text-xs" placeholder="Justificación obligatoria del ajuste..." />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setAdjustModal({ open: false, detail: null, newPercent: '', newAmount: '', reason: '' })} className="px-4 py-2 border rounded-lg text-xs">Cancelar</button>
                            <button onClick={handleAdjust} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">Guardar Ajuste</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL PAGO */}
            {payModal.open && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl">
                        <h3 className="font-bold text-lg text-emerald-800">Registrar Pago - {payModal.liq?.liquidationNumber}</h3>
                        <p className="text-xs text-slate-500">Saldo pendiente actual: <strong>${Number(payModal.liq?.pendingPayment || 0).toLocaleString()}</strong></p>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <input type="date" value={payModal.paymentDate} onChange={e => setPayModal({ ...payModal, paymentDate: e.target.value })} className="border rounded-lg p-2" />
                            <input type="number" step="0.01" placeholder="Valor a pagar" value={payModal.amount} onChange={e => setPayModal({ ...payModal, amount: e.target.value })} className="border rounded-lg p-2" />
                            <input placeholder="Medio (TRANSFERENCIA)" value={payModal.paymentMethod} onChange={e => setPayModal({ ...payModal, paymentMethod: e.target.value })} className="border rounded-lg p-2" />
                            <input placeholder="Referencia / Comprobante" value={payModal.reference} onChange={e => setPayModal({ ...payModal, reference: e.target.value })} className="border rounded-lg p-2" />
                        </div>
                        <textarea rows={2} placeholder="Observaciones" value={payModal.notes} onChange={e => setPayModal({ ...payModal, notes: e.target.value })} className="w-full border rounded-lg p-2 text-xs" />
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setPayModal({ ...payModal, open: false })} className="px-4 py-2 border rounded-lg text-xs">Cancelar</button>
                            <button onClick={handlePayment} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold">Registrar Pago</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL EMAIL */}
            {emailModal.open && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl">
                        <h3 className="font-bold text-lg text-slate-800">Enviar Detalle de Comisiones</h3>
                        <input type="email" placeholder="Correo destinatario (opcional si el vendedor ya tiene)" value={emailModal.recipientEmail} onChange={e => setEmailModal({ ...emailModal, recipientEmail: e.target.value })} className="w-full border rounded-lg p-2 text-xs" />
                        <select value={emailModal.attachmentType} onChange={e => setEmailModal({ ...emailModal, attachmentType: e.target.value as 'EXCEL' | 'PDF' })} className="w-full border rounded-lg p-2 text-xs">
                            <option value="EXCEL">Adjuntar Excel (.xlsx)</option>
                            <option value="PDF">Adjuntar PDF (.pdf)</option>
                        </select>
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setEmailModal({ ...emailModal, open: false })} className="px-4 py-2 border rounded-lg text-xs">Cancelar</button>
                            <button onClick={handleSendEmail} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">Enviar Correo</button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL CAMBIO MANUAL % COMISIÓN */}
            {editPercentModal.open && editPercentModal.op && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 shadow-xl">
                        <h3 className="font-bold text-lg text-slate-800">Cambiar % de Comisión Manualmente</h3>
                        <p className="text-xs text-slate-500">
                            Factura <strong>{editPercentModal.op.invoiceNumber}</strong> | Tarifa: <strong>${Number(editPercentModal.op.fareAmount || 0).toLocaleString()}</strong> | % Actual: <strong>{Number(editPercentModal.op.appliedPercent || 0)}%</strong>
                        </p>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Nuevo % de Comisión *</label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                value={editPercentModal.newPercent}
                                onChange={e => setEditPercentModal({ ...editPercentModal, newPercent: e.target.value })}
                                className="w-full border rounded-lg p-2 text-xs"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">Motivo del Cambio (Obligatorio para Auditoría) *</label>
                            <textarea
                                rows={2}
                                placeholder="Explique el motivo del ajuste manual..."
                                value={editPercentModal.reason}
                                onChange={e => setEditPercentModal({ ...editPercentModal, reason: e.target.value })}
                                className="w-full border rounded-lg p-2 text-xs"
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setEditPercentModal({ open: false, op: null, newPercent: '', reason: '' })} className="px-4 py-2 border rounded-lg text-xs">Cancelar</button>
                            <button onClick={handleSaveManualPercent} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold">Guardar % y Registrar Log</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
