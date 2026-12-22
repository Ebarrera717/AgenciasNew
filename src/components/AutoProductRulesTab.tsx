'use client'

import React, { useEffect, useState } from 'react'
import {
  Plus,
  Save,
  Trash2,
  Edit2,
  Play,
  History,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Users,
  Globe,
  Layers,
  Power,
  X,
} from 'lucide-react'

interface RangeRow {
  minValue: number
  maxValue: string | number | null
  valueType: 'FIXED' | 'PERCENT'
  value: number
  label: string
}

interface RuleItemRow {
  generatedProductId: string
  calculationType: 'FIXED' | 'PERCENT' | 'RANGE'
  fixedValue: number
  percentage: number
  calculationBase: 'FARE' | 'SUBTOTAL' | 'TOTAL' | 'TAXES'
  currency: string
  quantity: number
  isActive: boolean
  ranges: RangeRow[]
}

const emptyRule = () => ({
  id: undefined as number | undefined,
  code: '',
  name: '',
  scope: 'GENERAL' as 'GENERAL' | 'CLIENT',
  clientId: '',
  baseProductId: '',
  isExempt: false,
  serviceType: '',
  paymentMethod: '',
  airlineCode: '',
  nationality: '',
  tourCode: '',
  branchId: '',
  implantId: '',
  itineraryType: '',
  isReviewed: '',
  isEmd: '',
  isExemptTax: '',
  currency: 'COP',
  validFrom: '',
  validTo: '',
  priority: 100,
  isActive: true,
  notes: '',
  items: [
    {
      generatedProductId: '',
      calculationType: 'FIXED',
      fixedValue: 0,
      percentage: 0,
      calculationBase: 'FARE',
      currency: 'COP',
      quantity: 1,
      isActive: true,
      ranges: [],
    },
  ] as RuleItemRow[],
})

export function AutoProductRulesTab({
  branches = [],
  implants = [],
  currencies = [],
}: {
  branches?: any[]
  implants?: any[]
  currencies?: any[]
}) {
  const [rules, setRules] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const [history, setHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'GENERAL' | 'CLIENT'>('ALL')
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [form, setForm] = useState(emptyRule())

  // Simulador (Sección E)
  const [sim, setSim] = useState({
    clientId: '',
    baseProductId: '',
    fareAmount: '850000',
    taxesAmount: '150000',
    currency: 'COP',
    nationality: '',
    airlineCode: '',
    paymentMethod: '',
    itineraryType: '',
    tourCode: '',
    branchId: '',
    implantId: '',
  })
  const [simLoading, setSimLoading] = useState(false)
  const [simResult, setSimResult] = useState<any>(null)

  const getHeaders = () => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' }
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}')
      if (u?.id) h['x-user-id'] = String(u.id)
    } catch {}
    return h
  }

  const loadAll = async () => {
    setLoading(true)
    try {
      const [rRes, pRes, cRes] = await Promise.all([
        fetch('/api/config/auto-products', { headers: getHeaders() }),
        fetch('/api/products'),
        fetch('/api/config/clients?pageSize=500'),
      ])
      if (rRes.ok) {
        const d = await rRes.json()
        setRules(Array.isArray(d.rules) ? d.rules : [])
      }
      if (pRes.ok) {
        const d = await pRes.json()
        setProducts(Array.isArray(d) ? d : d.items || d.data || [])
      }
      if (cRes.ok) {
        const d = await cRes.json()
        setClients(Array.isArray(d) ? d : d.items || d.data || [])
      }
    } catch (e: any) {
      setMessage({ type: 'err', text: e?.message || 'Error cargando configuración.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const openNew = (defaultScope: 'GENERAL' | 'CLIENT' = 'GENERAL') => {
    setForm({ ...emptyRule(), scope: defaultScope })
    setShowForm(true)
    setMessage(null)
  }

  const openEdit = (r: any) => {
    setForm({
      id: r.id,
      code: r.code || '',
      name: r.name || '',
      scope: r.scope === 'CLIENT' ? 'CLIENT' : 'GENERAL',
      clientId: r.clientId ? String(r.clientId) : '',
      baseProductId: r.baseProductId ? String(r.baseProductId) : '',
      isExempt: Boolean(r.isExempt),
      serviceType: r.serviceType || '',
      paymentMethod: r.paymentMethod || '',
      airlineCode: r.airlineCode || '',
      nationality: r.nationality ? String(r.nationality) : '',
      tourCode: r.tourCode || '',
      branchId: r.branchId ? String(r.branchId) : '',
      implantId: r.implantId ? String(r.implantId) : '',
      itineraryType: r.itineraryType || '',
      isReviewed: r.isReviewed === null || r.isReviewed === undefined ? '' : r.isReviewed ? 'true' : 'false',
      isEmd: r.isEmd === null || r.isEmd === undefined ? '' : r.isEmd ? 'true' : 'false',
      isExemptTax: r.isExemptTax === null || r.isExemptTax === undefined ? '' : r.isExemptTax ? 'true' : 'false',
      currency: r.currency || 'COP',
      validFrom: r.validFrom ? String(r.validFrom).slice(0, 10) : '',
      validTo: r.validTo ? String(r.validTo).slice(0, 10) : '',
      priority: Number(r.priority || 100),
      isActive: Boolean(r.isActive),
      notes: r.notes || '',
      items: (r.items || []).map((it: any) => ({
        generatedProductId: String(it.generatedProductId || ''),
        calculationType: it.calculationType || 'FIXED',
        fixedValue: Number(it.fixedValue || 0),
        percentage: Number(it.percentage || 0),
        calculationBase: it.calculationBase || 'FARE',
        currency: it.currency || r.currency || 'COP',
        quantity: Number(it.quantity || 1),
        isActive: it.isActive !== false,
        ranges: (it.ranges || []).map((rng: any) => ({
          minValue: Number(rng.minValue || 0),
          maxValue: rng.maxValue === null || rng.maxValue === undefined ? '' : rng.maxValue,
          valueType: rng.valueType || 'FIXED',
          value: Number(rng.value || 0),
          label: rng.label || '',
        })),
      })),
    })
    setShowForm(true)
    setMessage(null)
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const payload = {
        ...form,
        clientId: form.scope === 'CLIENT' && form.clientId ? Number(form.clientId) : null,
        baseProductId: Number(form.baseProductId),
        nationality: form.nationality ? Number(form.nationality) : null,
        branchId: form.branchId ? Number(form.branchId) : null,
        implantId: form.implantId ? Number(form.implantId) : null,
        isReviewed: form.isReviewed === '' ? null : form.isReviewed === 'true',
        isEmd: form.isEmd === '' ? null : form.isEmd === 'true',
        isExemptTax: form.isExemptTax === '' ? null : form.isExemptTax === 'true',
        items: form.isExempt
          ? []
          : form.items.map((it) => ({
              ...it,
              generatedProductId: Number(it.generatedProductId),
              fixedValue: Number(it.fixedValue || 0),
              percentage: Number(it.percentage || 0),
              quantity: Math.max(1, Number(it.quantity || 1)),
              ranges: it.ranges.map((r) => ({
                ...r,
                minValue: Number(r.minValue || 0),
                maxValue: r.maxValue === '' || r.maxValue === null ? null : Number(r.maxValue),
                value: Number(r.value || 0),
              })),
            })),
      }
      const res = await fetch('/api/config/auto-products', {
        method: form.id ? 'PUT' : 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.message || 'No se pudo guardar la regla.')
      setMessage({ type: 'ok', text: `Regla ${d.code} guardada correctamente.` })
      setShowForm(false)
      await loadAll()
    } catch (e: any) {
      setMessage({ type: 'err', text: e?.message || 'Error guardando regla.' })
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (r: any) => {
    try {
      const res = await fetch('/api/config/auto-products', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ id: r.id, toggleOnly: true, isActive: !r.isActive }),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.message)
      }
      await loadAll()
    } catch (e: any) {
      setMessage({ type: 'err', text: e?.message || 'No se pudo cambiar el estado.' })
    }
  }

  const handleDelete = async (r: any) => {
    if (!window.confirm(`¿Eliminar la regla "${r.code} - ${r.name}"? Esta acción quedará en el historial.`)) return
    try {
      const res = await fetch(`/api/config/auto-products?id=${r.id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      })
      if (!res.ok) {
        const d = await res.json()
        throw new Error(d.message)
      }
      setMessage({ type: 'ok', text: `Regla ${r.code} eliminada.` })
      await loadAll()
    } catch (e: any) {
      setMessage({ type: 'err', text: e?.message || 'Error eliminando regla.' })
    }
  }

  const loadHistory = async () => {
    setShowHistory(true)
    const res = await fetch('/api/config/auto-products?history=true', { headers: getHeaders() })
    if (res.ok) {
      const d = await res.json()
      setHistory(Array.isArray(d.history) ? d.history : [])
    }
  }

  const runSimulation = async () => {
    if (!sim.baseProductId) {
      setMessage({ type: 'err', text: 'Seleccione un producto base para simular.' })
      return
    }
    setSimLoading(true)
    setSimResult(null)
    try {
      const res = await fetch('/api/config/auto-products/simulate', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          ...sim,
          fareAmount: Number(sim.fareAmount || 0),
          taxesAmount: Number(sim.taxesAmount || 0),
          nationality: sim.nationality ? Number(sim.nationality) : null,
          branchId: sim.branchId ? Number(sim.branchId) : null,
          implantId: sim.implantId ? Number(sim.implantId) : null,
          clientId: sim.clientId ? Number(sim.clientId) : null,
        }),
      })
      const d = await res.json()
      if (!res.ok) throw new Error(d.message)
      setSimResult(d)
    } catch (e: any) {
      setMessage({ type: 'err', text: e?.message || 'Error ejecutando simulación.' })
    } finally {
      setSimLoading(false)
    }
  }

  const filteredRules = rules.filter((r) => scopeFilter === 'ALL' || r.scope === scopeFilter)
  const productLabel = (p: any) => `${p.description || p.name || p.title || 'Producto'} (${p.code || p.id})`

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-blue-600" />
            Configuración de Productos Automáticos
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Define reglas <strong>Generales</strong> (con condicionales) y negociaciones particulares por <strong>Cliente</strong>.{' '}
            La regla o exención del <strong>Cliente siempre prima sobre la General</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <History className="w-4 h-4" /> Historial
          </button>
          <button
            type="button"
            onClick={() => openNew('GENERAL')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Nueva Regla General
          </button>
          <button
            type="button"
            onClick={() => openNew('CLIENT')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
          >
            <Users className="w-4 h-4" /> Regla por Cliente
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
            message.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {message.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Filtros de alcance */}
      <div className="flex items-center gap-2">
        {(['ALL', 'CLIENT', 'GENERAL'] as const).map((sc) => (
          <button
            key={sc}
            type="button"
            onClick={() => setScopeFilter(sc)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              scopeFilter === sc
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {sc === 'ALL' ? `Todas (${rules.length})` : sc === 'CLIENT' ? 'Por Cliente (Prioridad 1)' : 'Generales (Prioridad 2)'}
          </button>
        ))}
      </div>

      {/* Tabla de Reglas */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : filteredRules.length === 0 ? (
          <p className="p-10 text-center text-sm text-zinc-400">
            No hay reglas configuradas en este filtro. Cree una regla general o particular por cliente.
          </p>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500 uppercase border-b">
              <tr>
                <th className="px-4 py-3">Alcance / Prioridad</th>
                <th className="px-4 py-3">Código / Nombre</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Producto Base</th>
                <th className="px-4 py-3">Condiciones</th>
                <th className="px-4 py-3">Productos Generados</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredRules.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold ${
                        r.scope === 'CLIENT'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {r.scope === 'CLIENT' ? <Users className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                      {r.scope === 'CLIENT' ? 'Cliente' : 'General'} · P{r.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-zinc-900 dark:text-white">{r.code}</div>
                    <div className="text-zinc-500">{r.name}</div>
                  </td>
                  <td className="px-4 py-3">{r.scope === 'CLIENT' ? r.clientName || `ID ${r.clientId}` : 'Todos'}</td>
                  <td className="px-4 py-3 font-medium">
                    {r.baseProductName || r.baseProductCode || `ID ${r.baseProductId}`}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-zinc-500">
                    {[
                      r.currency,
                      r.nationality === 1 ? 'Nacional' : r.nationality === 2 ? 'Internacional' : null,
                      r.airlineCode ? `Aerol: ${r.airlineCode}` : null,
                      r.itineraryType ? `Itin: ${r.itineraryType}` : null,
                      r.paymentMethod ? `Pago: ${r.paymentMethod}` : null,
                      r.tourCode ? `TC: ${r.tourCode}` : null,
                      r.branchName ? `Suc: ${r.branchName}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Sin restricciones'}
                  </td>
                  <td className="px-4 py-3">
                    {r.isExempt ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                        <ShieldCheck className="w-3 h-3" /> EXENTO
                      </span>
                    ) : (
                      (r.items || []).map((it: any, idx: number) => (
                        <div key={idx}>
                          <strong>{it.generatedProductName || it.generatedProductCode}</strong>{' '}
                          {it.calculationType === 'FIXED'
                            ? `($${Number(it.fixedValue).toLocaleString('es-CO')})`
                            : it.calculationType === 'PERCENT'
                              ? `(${it.percentage}% s/ ${it.calculationBase})`
                              : `(${(it.ranges || []).length} rangos)`}
                        </div>
                      ))
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        r.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      {r.isActive ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => handleToggle(r)} className="p-1.5 hover:bg-zinc-100 rounded" title="Activar/Desactivar">
                      <Power className="w-4 h-4 text-zinc-500" />
                    </button>
                    <button type="button" onClick={() => openEdit(r)} className="p-1.5 hover:bg-blue-50 rounded" title="Editar">
                      <Edit2 className="w-4 h-4 text-blue-600" />
                    </button>
                    <button type="button" onClick={() => handleDelete(r)} className="p-1.5 hover:bg-rose-50 rounded" title="Eliminar">
                      <Trash2 className="w-4 h-4 text-rose-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Formulario Secciones A - D */}
      {showForm && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border-2 border-blue-200 dark:border-blue-900 p-6 space-y-6 shadow-lg">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="text-lg font-bold">{form.id ? `Editar Regla ${form.code}` : 'Nueva Regla de Producto Automático'}</h3>
            <button type="button" onClick={() => setShowForm(false)}>
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sección A: Datos generales */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-blue-600">Sección A. Datos Generales</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <label className="font-semibold">
                Código *
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="mt-1 w-full rounded-lg border p-2" placeholder="Ej. TA-GEN-NAC" />
              </label>
              <label className="font-semibold md:col-span-2">
                Nombre *
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border p-2" placeholder="Ej. Tarifa Administrativa Nacional General" />
              </label>
              <label className="font-semibold">
                Prioridad (menor = primero)
                <input type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })} className="mt-1 w-full rounded-lg border p-2" />
              </label>
              <label className="font-semibold">
                Alcance
                <select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value as any, isExempt: e.target.value === 'CLIENT' ? form.isExempt : false })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="GENERAL">General (Todos los clientes)</option>
                  <option value="CLIENT">Por Cliente (Prima sobre General)</option>
                </select>
              </label>
              {form.scope === 'CLIENT' && (
                <label className="font-semibold">
                  Cliente *
                  <select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                    <option value="">-- Seleccionar cliente --</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.document})</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="font-semibold">
                Producto Base *
                <select value={form.baseProductId} onChange={(e) => setForm({ ...form, baseProductId: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="">-- Seleccionar producto base --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{productLabel(p)}</option>
                  ))}
                </select>
              </label>
              <label className="font-semibold">
                Vigencia Desde
                <input type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className="mt-1 w-full rounded-lg border p-2" />
              </label>
              <label className="font-semibold">
                Vigencia Hasta
                <input type="date" value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} className="mt-1 w-full rounded-lg border p-2" />
              </label>
              <label className="flex items-center gap-2 font-semibold pt-5">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Regla Activa
              </label>
              {form.scope === 'CLIENT' && (
                <label className="flex items-center gap-2 font-semibold pt-5 text-amber-700">
                  <input type="checkbox" checked={form.isExempt} onChange={(e) => setForm({ ...form, isExempt: e.target.checked })} />
                  Cliente Exento (suprime la regla general)
                </label>
              )}
            </div>
          </div>

          {/* Sección B: Condiciones */}
          <div className="space-y-3 border-t pt-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-blue-600">Sección B. Condiciones de Aplicación (Opcionales)</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <label className="font-semibold">
                Moneda
                <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="">Todas</option>
                  <option value="COP">COP</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  {currencies.filter((c) => !['COP', 'USD', 'EUR'].includes(c.code)).map((c) => (
                    <option key={c.code} value={c.code}>{c.code}</option>
                  ))}
                </select>
              </label>
              <label className="font-semibold">
                Nacionalidad
                <select value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="">Todas</option>
                  <option value="1">Nacional</option>
                  <option value="2">Internacional</option>
                </select>
              </label>
              <label className="font-semibold">
                Tipo de Itinerario
                <select value={form.itineraryType} onChange={(e) => setForm({ ...form, itineraryType: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="">Todos</option>
                  <option value="OW">One Way (OW)</option>
                  <option value="RT">Roundtrip (RT)</option>
                  <option value="MC">Multicity (MC)</option>
                </select>
              </label>
              <label className="font-semibold">
                Aerolínea (código)
                <input value={form.airlineCode} onChange={(e) => setForm({ ...form, airlineCode: e.target.value })} className="mt-1 w-full rounded-lg border p-2" placeholder="Ej. AV, LA" />
              </label>
              <label className="font-semibold">
                Forma de Pago
                <input value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="mt-1 w-full rounded-lg border p-2" placeholder="Ej. EFECTIVO, TC" />
              </label>
              <label className="font-semibold">
                Tour Code
                <input value={form.tourCode} onChange={(e) => setForm({ ...form, tourCode: e.target.value })} className="mt-1 w-full rounded-lg border p-2" />
              </label>
              <label className="font-semibold">
                Sucursal
                <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="">Todas</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.code})</option>)}
                </select>
              </label>
              <label className="font-semibold">
                Implant
                <select value={form.implantId} onChange={(e) => setForm({ ...form, implantId: e.target.value })} className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-800">
                  <option value="">Todos</option>
                  {implants.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.code})</option>)}
                </select>
              </label>
            </div>
          </div>

          {/* Secciones C y D: Productos Automáticos + Rangos */}
          {!form.isExempt && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-blue-600">Sección C y D. Productos Automáticos y Rangos de Valores</h4>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      items: [
                        ...form.items,
                        {
                          generatedProductId: '',
                          calculationType: 'FIXED',
                          fixedValue: 0,
                          percentage: 0,
                          calculationBase: 'FARE',
                          currency: form.currency || 'COP',
                          quantity: 1,
                          isActive: true,
                          ranges: [],
                        },
                      ],
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
                >
                  + Agregar Producto Generado
                </button>
              </div>
              {form.items.map((it, idx) => (
                <div key={idx} className="rounded-xl border p-4 bg-zinc-50/50 dark:bg-zinc-800/30 space-y-3 text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end">
                    <label className="font-semibold md:col-span-2">
                      Producto a Generar *
                      <select
                        value={it.generatedProductId}
                        onChange={(e) => {
                          const next = [...form.items]
                          next[idx] = { ...next[idx], generatedProductId: e.target.value }
                          setForm({ ...form, items: next })
                        }}
                        className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                      >
                        <option value="">-- Seleccionar --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>{productLabel(p)}</option>
                        ))}
                      </select>
                    </label>
                    <label className="font-semibold">
                      Cálculo
                      <select
                        value={it.calculationType}
                        onChange={(e) => {
                          const next = [...form.items]
                          next[idx] = { ...next[idx], calculationType: e.target.value as any }
                          setForm({ ...form, items: next })
                        }}
                        className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                      >
                        <option value="FIXED">Valor Fijo</option>
                        <option value="PERCENT">Porcentaje (%)</option>
                        <option value="RANGE">Por Rangos</option>
                      </select>
                    </label>
                    {it.calculationType === 'FIXED' && (
                      <label className="font-semibold">
                        Valor Fijo
                        <input
                          type="number"
                          value={it.fixedValue}
                          onChange={(e) => {
                            const next = [...form.items]
                            next[idx] = { ...next[idx], fixedValue: Number(e.target.value) }
                            setForm({ ...form, items: next })
                          }}
                          className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                        />
                      </label>
                    )}
                    {it.calculationType === 'PERCENT' && (
                      <label className="font-semibold">
                        Porcentaje %
                        <input
                          type="number"
                          step="0.01"
                          value={it.percentage}
                          onChange={(e) => {
                            const next = [...form.items]
                            next[idx] = { ...next[idx], percentage: Number(e.target.value) }
                            setForm({ ...form, items: next })
                          }}
                          className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                        />
                      </label>
                    )}
                    {it.calculationType !== 'FIXED' && (
                      <label className="font-semibold">
                        Base Cálculo
                        <select
                          value={it.calculationBase}
                          onChange={(e) => {
                            const next = [...form.items]
                            next[idx] = { ...next[idx], calculationBase: e.target.value as any }
                            setForm({ ...form, items: next })
                          }}
                          className="mt-1 w-full rounded-lg border p-2 bg-white dark:bg-zinc-900"
                        >
                          <option value="FARE">Tarifa</option>
                          <option value="SUBTOTAL">Subtotal</option>
                          <option value="TOTAL">Total</option>
                          <option value="TAXES">Impuestos</option>
                        </select>
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg justify-self-end"
                      title="Quitar producto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {it.calculationType === 'RANGE' && (
                    <div className="pt-2 border-t space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-zinc-600">Rangos de valores</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...form.items]
                            const prevR = next[idx].ranges[next[idx].ranges.length - 1]
                            const start = prevR && prevR.maxValue !== '' && prevR.maxValue !== null ? Number(prevR.maxValue) + 1 : 0
                            next[idx].ranges = [
                              ...next[idx].ranges,
                              { minValue: start, maxValue: '', valueType: 'FIXED', value: 0, label: '' },
                            ]
                            setForm({ ...form, items: next })
                          }}
                          className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 font-bold"
                        >
                          + Agregar Rango
                        </button>
                      </div>
                      {it.ranges.map((rng, rIdx) => (
                        <div key={rIdx} className="grid grid-cols-5 gap-2 items-center">
                          <input type="number" placeholder="Desde" value={rng.minValue} onChange={(e) => {
                            const next = [...form.items]; next[idx].ranges[rIdx].minValue = Number(e.target.value); setForm({ ...form, items: next })
                          }} className="rounded border p-1.5 bg-white dark:bg-zinc-900" />
                          <input type="number" placeholder="Hasta (vacío=∞)" value={rng.maxValue ?? ''} onChange={(e) => {
                            const next = [...form.items]; next[idx].ranges[rIdx].maxValue = e.target.value; setForm({ ...form, items: next })
                          }} className="rounded border p-1.5 bg-white dark:bg-zinc-900" />
                          <select value={rng.valueType} onChange={(e) => {
                            const next = [...form.items]; next[idx].ranges[rIdx].valueType = e.target.value as any; setForm({ ...form, items: next })
                          }} className="rounded border p-1.5 bg-white dark:bg-zinc-900">
                            <option value="FIXED">Fijo</option>
                            <option value="PERCENT">%</option>
                          </select>
                          <input type="number" step="0.01" placeholder="Valor" value={rng.value} onChange={(e) => {
                            const next = [...form.items]; next[idx].ranges[rIdx].value = Number(e.target.value); setForm({ ...form, items: next })
                          }} className="rounded border p-1.5 bg-white dark:bg-zinc-900" />
                          <button type="button" onClick={() => {
                            const next = [...form.items]; next[idx].ranges = next[idx].ranges.filter((_, i) => i !== rIdx); setForm({ ...form, items: next })
                          }} className="text-rose-600 p-1"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t pt-4">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold">
              Cancelar
            </button>
            <button type="button" disabled={saving} onClick={handleSave} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Guardar Regla
            </button>
          </div>
        </div>
      )}

      {/* Sección E: Simulación */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-600" /> Sección E. Simular Generación Automática
            </h3>
            <p className="text-xs text-zinc-500">Comprueba qué regla aplica (Cliente vs General o Exención) sin crear movimientos reales.</p>
          </div>
          <button
            type="button"
            disabled={simLoading}
            onClick={runSimulation}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
          >
            {simLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Simular
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-xs">
          <select value={sim.clientId} onChange={(e) => setSim({ ...sim, clientId: e.target.value })} className="rounded-lg border p-2 bg-white dark:bg-zinc-800">
            <option value="">Cliente (General)</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={sim.baseProductId} onChange={(e) => setSim({ ...sim, baseProductId: e.target.value })} className="rounded-lg border p-2 bg-white dark:bg-zinc-800">
            <option value="">Producto Base *</option>
            {products.map((p) => <option key={p.id} value={p.id}>{productLabel(p)}</option>)}
          </select>
          <input type="number" placeholder="Valor Tarifa" value={sim.fareAmount} onChange={(e) => setSim({ ...sim, fareAmount: e.target.value })} className="rounded-lg border p-2" />
          <input type="number" placeholder="Impuestos" value={sim.taxesAmount} onChange={(e) => setSim({ ...sim, taxesAmount: e.target.value })} className="rounded-lg border p-2" />
          <select value={sim.currency} onChange={(e) => setSim({ ...sim, currency: e.target.value })} className="rounded-lg border p-2 bg-white dark:bg-zinc-800">
            <option value="COP">COP</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
          <select value={sim.nationality} onChange={(e) => setSim({ ...sim, nationality: e.target.value })} className="rounded-lg border p-2 bg-white dark:bg-zinc-800">
            <option value="">Nacionalidad</option>
            <option value="1">Nacional</option>
            <option value="2">Internacional</option>
          </select>
        </div>

        {simResult && (
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border text-xs space-y-2">
            {simResult.exempted ? (
              <p className="font-bold text-amber-700">{simResult.exemptReason}</p>
            ) : (simResult.generated || []).length === 0 ? (
              <p className="text-zinc-500">Ninguna regla generó productos adicionales para estas condiciones.</p>
            ) : (
              <div className="space-y-1">
                <p className="font-bold text-emerald-700">Productos que se generarían:</p>
                {simResult.generated.map((g: any, i: number) => (
                  <div key={i} className="flex flex-wrap justify-between border-b py-1">
                    <span>
                      <strong>{g.generatedProductName || g.generatedProductCode}</strong>{' '}
                      <span className="text-zinc-500">({g.ruleScope === 'CLIENT' ? 'Cliente' : 'General'}: {g.reason})</span>
                    </span>
                    <span className="font-mono font-bold">
                      {g.currency} ${Number(g.calculatedTotal).toLocaleString('es-CO')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Historial */}
      {showHistory && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl max-w-3xl w-full max-h-[80vh] overflow-auto p-6 space-y-3">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-bold">Historial de Modificaciones</h3>
              <button type="button" onClick={() => setShowHistory(false)}><X className="w-5 h-5" /></button>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-zinc-400">Sin registros de historial.</p>
            ) : (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-zinc-500 text-left">
                    <th className="py-2">Fecha</th>
                    <th className="py-2">Regla</th>
                    <th className="py-2">Acción</th>
                    <th className="py-2">Usuario</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="py-1.5">{new Date(h.createdAt).toLocaleString('es-CO')}</td>
                      <td className="py-1.5 font-semibold">{h.ruleCode || h.ruleId}</td>
                      <td className="py-1.5">{h.action}</td>
                      <td className="py-1.5">{h.userName || h.userId || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
