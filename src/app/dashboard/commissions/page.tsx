'use client'

import React, { useEffect, useState, useCallback } from 'react'
import {
    TrendingUp, RefreshCw, CheckCircle2, Clock, Ban, DollarSign,
    Mail, FileSpreadsheet, FileText, Settings2, Users, History,
    RotateCcw, Edit3, Plus, ShieldCheck, AlertCircle, Search
} from 'lucide-react'

type TabKey = 'consulta' | 'liquidaciones' | 'pagos' | 'parametrizacion' | 'historico'

export default function CommissionsPage() {
    const [activeTab, setActiveTab] = useState<TabKey>('consulta')
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

    // Config & catalogs
    const [config, setConfig] = useState<{ sourceOrigin: 'ZEUS' | 'KOREX'; portfolioPolicy: 'ONLY_PAID' | 'ALLOW_PENDING' }>({
        sourceOrigin: 'ZEUS',
        portfolioPolicy: 'ONLY_PAID'
    })
    const [classifications, setClassifications] = useState<any[]>([])
    const [sellers, setSellers] = useState<any[]>([])
    const [rules, setRules] = useState<any[]>([])
    const [ruleHistory, setRuleHistory] = useState<any[]>([])

    // Operations (Consulta)
    const [operations, setOperations] = useState<any[]>([])
    const [paidInvoices, setPaidInvoices] = useState<any[]>([])
    const [portfolioInvoices, setPortfolioInvoices] = useState<any[]>([])
    const [totalsByCategory, setTotalsByCategory] = useState<any>({
        TIQUETE: { count: 0, fare: 0, commission: 0 },
        QEE: { count: 0, fare: 0, commission: 0 },
        PROVEEDOR: { count: 0, fare: 0, commission: 0 },
        TARIFA_ADMIN: { count: 0, fare: 0, commission: 0 }
    })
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

    // Liquidations, Payments, Audit
    const [liquidations, setLiquidations] = useState<any[]>([])
    const [payments, setPayments] = useState<any[]>([])
    const [auditData, setAuditData] = useState<any>({ auditLogs: [], adjustments: [], reversals: [], emailLogs: [] })

    // Modals
    const [liqModal, setLiqModal] = useState<{ open: boolean; isZero: boolean }>({ open: false, isZero: false })
    const [liqForm, setLiqForm] = useState({
        periodType: 'MENSUAL',
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
        periodEnd: new Date().toISOString().slice(0, 10),
        periodLabel: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`,
        zeroReason: '',
        observations: ''
    })

    const [reverseModal, setReverseModal] = useState<{ open: boolean; liq: any | null; reason: string }>({
        open: false, liq: null, reason: ''
    })

    const [adjustModal, setAdjustModal] = useState<{
        open: boolean; detail: any | null; newPercent: string; newAmount: string; reason: string
    }>({ open: false, detail: null, newPercent: '', newAmount: '', reason: '' })

    const [payModal, setPayModal] = useState<{
        open: boolean; liq: any | null; amount: string; paymentMethod: string; reference: string; notes: string; paymentDate: string
    }>({
        open: false, liq: null, amount: '', paymentMethod: 'TRANSFERENCIA', reference: '', notes: '',
        paymentDate: new Date().toISOString().slice(0, 10)
    })

    const [emailModal, setEmailModal] = useState<{
        open: boolean; liq: any | null; recipientEmail: string; attachmentType: 'EXCEL' | 'PDF'
    }>({ open: false, liq: null, recipientEmail: '', attachmentType: 'EXCEL' })

    // Forms for Parametrización
    const [classForm, setClassForm] = useState({ code: '', name: '', description: '' })
    const [ruleForm, setRuleForm] = useState({
        name: '',
        priorityLevel: '5',
        sellerId: '',
        classificationId: '',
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
        validTo: ''
    })

    const notify = (type: 'ok' | 'err', text: string) => {
        setMessage({ type, text })
        setTimeout(() => setMessage(null), 6000)
    }

    const loadCatalogs = useCallback(async () => {
        try {
            const [cfgRes, clsRes, selRes, rulRes] = await Promise.all([
                fetch('/api/commissions/config'),
                fetch('/api/commissions/classifications'),
                fetch('/api/commissions/sellers'),
                fetch('/api/commissions/rules?includeInactive=true')
            ])
            if (cfgRes.ok) setConfig(await cfgRes.json())
            if (clsRes.ok) setClassifications(await clsRes.json())
            if (selRes.ok) setSellers(await selRes.json())
            if (rulRes.ok) {
                const d = await rulRes.json()
                setRules(d.rules || [])
                setRuleHistory(d.history || [])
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
            Object.entries(filters).forEach(([k, v]) => {
                if (v) qs.set(k, v)
            })
            const res = await fetch(`/api/commissions/operations?${qs.toString()}`)
            const data = await res.json()
            if (!res.ok) throw new Error(data.message || 'Error consultando comisiones')
            setOperations(data.operations || [])
            setPaidInvoices(data.paidInvoices || [])
            setPortfolioInvoices(data.portfolioInvoices || [])
            if (data.totalsByCategory) setTotalsByCategory(data.totalsByCategory)
            if (data.config) setConfig(data.config)
            if (sync && data.syncInfo && !data.syncInfo.error) {
                notify('ok', `Sincronización completada desde ${data.config?.sourceOrigin}: ${data.syncInfo.synced} movimientos evaluados.`)
            } else if (sync && data.syncInfo?.error) {
                notify('err', `Advertencia al sincronizar fuente: ${data.syncInfo.error}`)
            }
        } catch (e: any) {
            notify('err', e.message)
        } finally {
            setLoading(false)
        }
    }, [filters])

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

    useEffect(() => {
        loadCatalogs()
        loadOperations(false)
        loadLiquidations()
    }, [loadCatalogs, loadOperations, loadLiquidations])

    useEffect(() => {
        if (activeTab === 'liquidaciones') loadLiquidations()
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
            notify('ok', `Reversión ${data.reversalNumber} generada. Las operaciones quedaron habilitadas para nueva liquidación.`)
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

    const handleCreateRule = async (e: React.FormEvent) => {
        e.preventDefault()
        try {
            const res = await fetch('/api/commissions/rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ruleForm)
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.message)
            notify('ok', 'Regla de comisión creada exitosamente.')
            setRuleForm({ ...ruleForm, name: '', airlineCode: '', routePattern: '', commissionPercent: '0' })
            loadCatalogs()
        } catch (e: any) {
            notify('err', e.message)
        }
    }

    const handleUpdateSellerClass = async (sellerId: number, classificationId: string, email: string) => {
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

    const renderOperationTable = (title: string, rows: any[], badgeClass: string) => (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeClass}`}>{title}</span>
                    <span className="text-xs text-slate-500">{rows.length} movimiento(s)</span>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50/70 text-slate-600 uppercase border-b border-slate-200">
                        <tr>
                            <th className="p-3 w-8">Sel</th>
                            <th className="p-3">Factura</th>
                            <th className="p-3">Fecha</th>
                            <th className="p-3">Tiquete / Servicio</th>
                            <th className="p-3">Categoría</th>
                            <th className="p-3">Pasajero</th>
                            <th className="p-3">Proveedor</th>
                            <th className="p-3">Origen / Destino</th>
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
                        {rows.length === 0 ? (
                            <tr><td colSpan={15} className="p-6 text-center text-slate-400">No hay registros en este grupo con los filtros actuales.</td></tr>
                        ) : rows.map(op => {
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
                                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">{op.serviceCategory}</span>
                                    </td>
                                    <td className="p-3 text-slate-600">{op.passengerName || '-'}</td>
                                    <td className="p-3 text-slate-600">{op.providerName || '-'}</td>
                                    <td className="p-3 text-slate-600">{op.routeDescription || `${op.originCity || ''} - ${op.destinationCity || ''}`}</td>
                                    <td className="p-3 text-slate-700">{op.sellerName || op.sellerCode || '-'}</td>
                                    <td className="p-3 text-right font-mono">${Number(op.fareAmount || 0).toLocaleString()}</td>
                                    <td className="p-3 text-right font-mono">{Number(op.appliedPercent || 0)}%</td>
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

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => loadOperations(true)}
                        disabled={loading}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Sincronizar {config.sourceOrigin}
                    </button>
                </div>
            </div>

            {message && (
                <div className={`p-3.5 rounded-lg border text-sm flex items-center gap-2 ${
                    message.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                    {message.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{message.text}</span>
                </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
                {[
                    { key: 'consulta', label: 'Consulta de Comisiones', icon: Search },
                    { key: 'liquidaciones', label: 'Liquidaciones y Reversiones', icon: FileText },
                    { key: 'pagos', label: 'Pagos a Vendedores', icon: DollarSign },
                    { key: 'parametrizacion', label: 'Parametrización y Vendedores', icon: Settings2 },
                    { key: 'historico', label: 'Histórico y Auditoría', icon: History }
                ].map(t => {
                    const Icon = t.icon
                    return (
                        <button
                            key={t.key}
                            onClick={() => setActiveTab(t.key as TabKey)}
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

            {/* TAB 1: CONSULTA */}
            {activeTab === 'consulta' && (
                <div className="space-y-5">
                    {/* Totalizadores por Tipo de Servicio (Sección 11) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                            { key: 'TIQUETE', label: 'Tiquetes' },
                            { key: 'QEE', label: 'QEE (Categoría Independiente)' },
                            { key: 'PROVEEDOR', label: 'Proveedores / Servicios' },
                            { key: 'TARIFA_ADMIN', label: 'Tarifa Administrativa (TAO)' }
                        ].map(cat => {
                            const d = totalsByCategory[cat.key] || { count: 0, fare: 0, commission: 0 }
                            return (
                                <div key={cat.key} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                    <div className="text-xs font-semibold text-slate-500 uppercase">{cat.label}</div>
                                    <div className="mt-1 flex items-baseline justify-between">
                                        <span className="text-xl font-bold text-slate-800">${Number(d.commission).toLocaleString()}</span>
                                        <span className="text-xs text-slate-500">{d.count} mov.</span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-1">Base Tarifa: ${Number(d.fare).toLocaleString()}</div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Filtros (Sección 6.1) */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        <input type="date" value={filters.dateFrom} onChange={e => setFilters({ ...filters, dateFrom: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <input type="date" value={filters.dateTo} onChange={e => setFilters({ ...filters, dateTo: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <select value={filters.sellerId} onChange={e => setFilters({ ...filters, sellerId: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs">
                            <option value="">Todos los vendedores</option>
                            {sellers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <select value={filters.classificationId} onChange={e => setFilters({ ...filters, classificationId: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs">
                            <option value="">Todas las clasificaciones</option>
                            {classifications.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                        <input placeholder="No. Factura" value={filters.invoiceNumber} onChange={e => setFilters({ ...filters, invoiceNumber: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <input placeholder="Tiquete / Servicio" value={filters.ticket} onChange={e => setFilters({ ...filters, ticket: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <input placeholder="Proveedor" value={filters.provider} onChange={e => setFilters({ ...filters, provider: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <input placeholder="Aerolínea" value={filters.airline} onChange={e => setFilters({ ...filters, airline: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <input placeholder="Ruta" value={filters.route} onChange={e => setFilters({ ...filters, route: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <input placeholder="Concepto Zeus" value={filters.zeusConcept} onChange={e => setFilters({ ...filters, zeusConcept: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                        <select value={filters.liquidationStatus} onChange={e => setFilters({ ...filters, liquidationStatus: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs">
                            <option value="">Estado Liquidación (Todos)</option>
                            <option value="PENDIENTE">Pendiente</option>
                            <option value="LIQUIDADA_VALOR">Liquidada con valor</option>
                            <option value="LIQUIDADA_CERO">Liquidada en cero</option>
                            <option value="REVERSADA">Reversada</option>
                        </select>
                        <button onClick={() => loadOperations(false)} className="bg-slate-800 hover:bg-slate-900 text-white rounded-lg px-3 py-1.5 text-xs font-medium">
                            Aplicar Filtros
                        </button>
                    </div>

                    {/* Acciones de Liquidación */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/70 border border-indigo-200 rounded-xl px-4 py-3">
                        <span className="text-sm text-indigo-900 font-medium">
                            {selectedOps.length} operación(es) seleccionada(s) para liquidar
                        </span>
                        <div className="flex items-center gap-2">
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

                    {/* Organización obligatoria en 2 grupos (Sección 6.3) */}
                    {renderOperationTable('A. Facturas Pagadas', paidInvoices, 'bg-emerald-100 text-emerald-800')}
                    {renderOperationTable('B. Facturas en Cartera (Saldo Pendiente)', portfolioInvoices, 'bg-amber-100 text-amber-800')}
                </div>
            )}

            {/* TAB 2: LIQUIDACIONES */}
            {activeTab === 'liquidaciones' && (
                <div className="space-y-4">
                    {liquidations.length === 0 ? (
                        <div className="bg-white p-8 rounded-xl border text-center text-slate-400 text-sm">No hay documentos de liquidación generados.</div>
                    ) : liquidations.map(liq => (
                        <div key={liq.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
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
                                        Vendedor: <strong>{liq.sellerName}</strong> | Período: <strong>{liq.periodLabel}</strong> ({liq.periodType}) | Tarifa: ${Number(liq.totalFare).toLocaleString()} | Comisión: <strong>${Number(liq.totalCommission).toLocaleString()}</strong> | Pendiente Pago: <strong>${Number(liq.pendingPayment).toLocaleString()}</strong>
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
                                <div className="overflow-x-auto border-t border-slate-100 pt-3">
                                    <table className="w-full text-xs text-left">
                                        <thead className="text-slate-500">
                                            <tr>
                                                <th className="py-1.5 pr-3">Factura</th>
                                                <th className="py-1.5 pr-3">Tiquete / Servicio</th>
                                                <th className="py-1.5 pr-3">Categoría</th>
                                                <th className="py-1.5 pr-3 text-right">Tarifa</th>
                                                <th className="py-1.5 pr-3 text-right">%</th>
                                                <th className="py-1.5 pr-3 text-right">Comisión</th>
                                                <th className="py-1.5">Acción</th>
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
            )}

            {/* TAB 3: PAGOS */}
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

            {/* TAB 4: PARAMETRIZACIÓN Y VENDEDORES */}
            {activeTab === 'parametrizacion' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Configuración Fuente y Política */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                        <h3 className="font-bold text-slate-800">Configuración de Origen y Cartera</h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Fuente de Datos</label>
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
                                <label className="block text-xs font-medium text-slate-600 mb-1">Política de Cartera Global</label>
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

                        <hr />
                        <h4 className="font-semibold text-sm text-slate-700">Clasificaciones de Vendedores</h4>
                        <form onSubmit={handleCreateClassification} className="grid grid-cols-3 gap-2">
                            <input required placeholder="Código (ej. CORP)" value={classForm.code} onChange={e => setClassForm({ ...classForm, code: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                            <input required placeholder="Nombre (ej. Corporativos)" value={classForm.name} onChange={e => setClassForm({ ...classForm, name: e.target.value })} className="border rounded-lg px-2.5 py-1.5 text-xs" />
                            <button type="submit" className="bg-indigo-600 text-white rounded-lg px-3 py-1.5 text-xs font-medium flex items-center justify-center gap-1">
                                <Plus className="w-3.5 h-3.5" /> Crear
                            </button>
                        </form>
                        <div className="flex flex-wrap gap-2">
                            {classifications.map(c => (
                                <span key={c.id} className="px-3 py-1 bg-slate-100 rounded-full text-xs text-slate-700 font-medium">{c.code} - {c.name}</span>
                            ))}
                        </div>
                    </div>

                    {/* Nueva Regla de Comisión */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                        <h3 className="font-bold text-slate-800">Nueva Regla de Comisión (Jerarquía 1 a 5)</h3>
                        <form onSubmit={handleCreateRule} className="grid grid-cols-2 md:grid-cols-3 gap-2.5 text-xs">
                            <input required placeholder="Nombre de la regla" value={ruleForm.name} onChange={e => setRuleForm({ ...ruleForm, name: e.target.value })} className="border rounded-lg px-2.5 py-1.5 col-span-2" />
                            <select value={ruleForm.priorityLevel} onChange={e => setRuleForm({ ...ruleForm, priorityLevel: e.target.value })} className="border rounded-lg px-2.5 py-1.5">
                                <option value="1">1. Vendedor + Combinación</option>
                                <option value="2">2. Vendedor Específico</option>
                                <option value="3">3. Clasificación + Combinación</option>
                                <option value="4">4. Clasificación General</option>
                                <option value="5">5. Regla General Sistema</option>
                            </select>
                            <select value={ruleForm.sellerId} onChange={e => setRuleForm({ ...ruleForm, sellerId: e.target.value })} className="border rounded-lg px-2.5 py-1.5">
                                <option value="">(Opcional) Vendedor</option>
                                {sellers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                            <select value={ruleForm.classificationId} onChange={e => setRuleForm({ ...ruleForm, classificationId: e.target.value })} className="border rounded-lg px-2.5 py-1.5">
                                <option value="">(Opcional) Clasificación</option>
                                {classifications.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                            <select value={ruleForm.serviceCategory} onChange={e => setRuleForm({ ...ruleForm, serviceCategory: e.target.value })} className="border rounded-lg px-2.5 py-1.5">
                                <option value="TODAS">Categoría: Todas</option>
                                <option value="TIQUETE">TIQUETE</option>
                                <option value="QEE">QEE</option>
                                <option value="PROVEEDOR">PROVEEDOR</option>
                                <option value="TARIFA_ADMIN">TARIFA_ADMIN</option>
                            </select>
                            <input placeholder="Aerolínea (ej. AV)" value={ruleForm.airlineCode} onChange={e => setRuleForm({ ...ruleForm, airlineCode: e.target.value })} className="border rounded-lg px-2.5 py-1.5" />
                            <input placeholder="Ruta (ej. BOG - MDE)" value={ruleForm.routePattern} onChange={e => setRuleForm({ ...ruleForm, routePattern: e.target.value })} className="border rounded-lg px-2.5 py-1.5" />
                            <input placeholder="Clase (ej. Y o TODAS)" value={ruleForm.fareClass} onChange={e => setRuleForm({ ...ruleForm, fareClass: e.target.value })} className="border rounded-lg px-2.5 py-1.5" />
                            <input placeholder="País Origen (COLOMBIA)" value={ruleForm.originCountry} onChange={e => setRuleForm({ ...ruleForm, originCountry: e.target.value })} className="border rounded-lg px-2.5 py-1.5" />
                            <input required type="number" step="0.01" placeholder="% Comisión" value={ruleForm.commissionPercent} onChange={e => setRuleForm({ ...ruleForm, commissionPercent: e.target.value })} className="border rounded-lg px-2.5 py-1.5" />
                            <select value={ruleForm.liquidationPolicy} onChange={e => setRuleForm({ ...ruleForm, liquidationPolicy: e.target.value })} className="border rounded-lg px-2.5 py-1.5">
                                <option value="ONLY_PAID">Solo Factura Pagada</option>
                                <option value="ANY_PORTFOLIO">Permite en Cartera</option>
                            </select>
                            <input required type="date" value={ruleForm.validFrom} onChange={e => setRuleForm({ ...ruleForm, validFrom: e.target.value })} className="border rounded-lg px-2.5 py-1.5" title="Vigencia Desde" />
                            <input type="date" value={ruleForm.validTo} onChange={e => setRuleForm({ ...ruleForm, validTo: e.target.value })} className="border rounded-lg px-2.5 py-1.5" title="Vigencia Hasta" />
                            <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-3 py-1.5 font-semibold">Guardar Regla</button>
                        </form>
                    </div>

                    {/* Vendedores */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
                        <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Users className="w-4 h-4" /> Vendedores, Clasificación y Correo</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                                    <tr>
                                        <th className="p-2.5">Código</th>
                                        <th className="p-2.5">Nombre</th>
                                        <th className="p-2.5">Correo Electrónico</th>
                                        <th className="p-2.5">Clasificación</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {sellers.map(s => (
                                        <tr key={s.id}>
                                            <td className="p-2.5 font-mono">{s.code || '-'}</td>
                                            <td className="p-2.5 font-medium">{s.name}</td>
                                            <td className="p-2.5">{s.email || 'Sin correo'}</td>
                                            <td className="p-2.5">
                                                <select
                                                    value={s.classificationId || ''}
                                                    onChange={e => handleUpdateSellerClass(s.id, e.target.value, s.email || '')}
                                                    className="border rounded px-2 py-1 text-xs"
                                                >
                                                    <option value="">Sin clasificación (Individual)</option>
                                                    {classifications.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Reglas vigentes */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
                        <h3 className="font-bold text-slate-800 mb-3">Reglas Configuradas ({rules.length})</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-left">
                                <thead className="bg-slate-50 text-slate-600 uppercase border-b">
                                    <tr>
                                        <th className="p-2.5">Prioridad</th>
                                        <th className="p-2.5">Nombre</th>
                                        <th className="p-2.5">Categoría</th>
                                        <th className="p-2.5">Aerolínea / Ruta / Clase</th>
                                        <th className="p-2.5 text-right">%</th>
                                        <th className="p-2.5">Vigencia</th>
                                        <th className="p-2.5">Cartera</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {rules.map(r => (
                                        <tr key={r.id}>
                                            <td className="p-2.5 font-semibold">Nivel {r.priorityLevel}</td>
                                            <td className="p-2.5">{r.name}</td>
                                            <td className="p-2.5">{r.serviceCategory || 'TODAS'}</td>
                                            <td className="p-2.5">{[r.airlineCode, r.routePattern, r.fareClass].filter(Boolean).join(' / ') || 'General'}</td>
                                            <td className="p-2.5 text-right font-bold text-emerald-700">{r.commissionPercent}%</td>
                                            <td className="p-2.5">{new Date(r.validFrom).toLocaleDateString()} - {r.validTo ? new Date(r.validTo).toLocaleDateString() : 'Indefinida'}</td>
                                            <td className="p-2.5">{r.liquidationPolicy}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 5: HISTÓRICO Y AUDITORÍA */}
            {activeTab === 'historico' && (
                <div className="space-y-6">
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
                        <p className="text-xs text-slate-600">Se generará un documento independiente de reversión conservando intacta la liquidación original y habilitando nuevamente las operaciones.</p>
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
        </div>
    )
}
