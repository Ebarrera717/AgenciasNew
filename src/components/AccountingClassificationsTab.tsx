'use client'

import React, { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, CheckCircle2, Layers, Save, X, Star, Search } from 'lucide-react'
import { CatalogField } from '@/app/dashboard/contabilidad/account-picker'
import { getAccountingSystemFromParams } from '@/lib/accounting-system'

interface AccClass {
  id?: number
  code: string
  name: string
  treatment: 'OWN' | 'INTERMEDIARY' | 'MIXED'
  incomeAccount: string
  costAccount: string
  thirdPartyAccount: string
  description: string
  isDefault: boolean
  isActive: boolean
  productCount?: number
}

const EMPTY_FORM: AccClass = {
  code: '',
  name: '',
  treatment: 'OWN',
  incomeAccount: '',
  costAccount: '',
  thirdPartyAccount: '',
  description: '',
  isDefault: false,
  isActive: true,
}

const TREATMENT_LABELS: Record<string, string> = {
  OWN: 'Venta propia',
  INTERMEDIARY: 'Intermediación para terceros',
  MIXED: 'Operación mixta',
}

export type ClassificationActions = { openNew: () => void }

export default function AccountingClassificationsTab({ ref }: { ref?: React.Ref<ClassificationActions> }) {
  const [items, setItems] = useState<AccClass[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<AccClass>({ ...EMPTY_FORM })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  // Estado de asignación en lote
  const [batchClassId, setBatchClassId] = useState<string>('')
  const [selectedProdIds, setSelectedProdIds] = useState<number[]>([])
  const [prodFilter, setProdFilter] = useState('')

  // Integración con lupa KOREX Contabilidad
  const [useCatalog, setUseCatalog] = useState(false)
  const [companyId, setCompanyId] = useState(0)

  const getUserHeaders = (): Record<string, string> => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      return user?.id
        ? { 'Content-Type': 'application/json', 'X-User-Id': String(user.id) }
        : { 'Content-Type': 'application/json' }
    } catch {
      return { 'Content-Type': 'application/json' }
    }
  }

  const loadAll = async () => {
    setLoading(true)
    try {
      const [clsRes, prodRes, paramRes] = await Promise.all([
        fetch('/api/config/accounting-classifications?includeInactive=true'),
        fetch('/api/products?page=1&limit=500'),
        fetch('/api/config/parameters?page=1&limit=500'),
      ])
      if (clsRes.ok) {
        const cls = await clsRes.json()
        setItems(Array.isArray(cls) ? cls : [])
      }
      if (prodRes.ok) {
        const pr = await prodRes.json()
        setProducts(Array.isArray(pr) ? pr : (pr?.data || []))
      }
      if (paramRes.ok) {
        const params = await paramRes.json()
        const arr = Array.isArray(params) ? params : (params?.data || [])
        const sys = getAccountingSystemFromParams(arr)
        setUseCatalog(sys === 'KOREX_CONTABILIDAD')
        if (sys === 'KOREX_CONTABILIDAD') {
          try {
            const user = JSON.parse(localStorage.getItem('user') || '{}')
            if (user?.id) {
              const accRes = await fetch('/api/accounting?id=0&page=0', {
                headers: { 'X-User-Id': String(user.id) },
              })
              if (accRes.ok) {
                const accData = await accRes.json()
                setCompanyId(Number(accData?.config?.company || 0))
              }
            }
          } catch {
            // Si aún no está conectado el servicio contable, usa campos de texto normales
          }
        }
      }
    } catch (e: any) {
      setError(e?.message || 'Error cargando clasificaciones contables.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
  }, [])

  const openNew = () => {
    setForm({ ...EMPTY_FORM })
    setError('')
    setShowModal(true)
  }

  React.useImperativeHandle(ref, () => ({ openNew }))

  const openEdit = (item: AccClass) => {
    setForm({
      ...item,
      incomeAccount: item.incomeAccount || '',
      costAccount: item.costAccount || '',
      thirdPartyAccount: item.thirdPartyAccount || '',
      description: item.description || '',
    })
    setError('')
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const res = await fetch('/api/config/accounting-classifications', {
        method: form.id ? 'PUT' : 'POST',
        headers: getUserHeaders(),
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Error guardando clasificación.')
      setNotice(data.message || 'Clasificación guardada.')
      setShowModal(false)
      await loadAll()
    } catch (err: any) {
      setError(err?.message || 'Error guardando clasificación.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('¿Eliminar esta clasificación contable? Los productos asociados quedarán sin clasificación.')) return
    try {
      const res = await fetch(`/api/config/accounting-classifications?id=${id}`, {
        method: 'DELETE',
        headers: getUserHeaders(),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Error eliminando clasificación.')
      setNotice('Clasificación eliminada.')
      await loadAll()
    } catch (err: any) {
      setError(err?.message || 'Error eliminando clasificación.')
    }
  }

  const handleBatchAssign = async () => {
    if (selectedProdIds.length === 0) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const res = await fetch('/api/config/accounting-classifications', {
        method: 'POST',
        headers: getUserHeaders(),
        body: JSON.stringify({
          action: 'assignBatch',
          classificationId: batchClassId ? Number(batchClassId) : null,
          productIds: selectedProdIds,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Error asignando en lote.')
      setNotice(data.message || 'Productos actualizados.')
      setSelectedProdIds([])
      await loadAll()
    } catch (err: any) {
      setError(err?.message || 'Error asignando en lote.')
    } finally {
      setSaving(false)
    }
  }

  const filteredProducts = products.filter((p) => {
    const q = prodFilter.trim().toLowerCase()
    if (!q) return true
    return (
      String(p.code || '').toLowerCase().includes(q) ||
      String(p.description || '').toLowerCase().includes(q) ||
      String(p.type || '').toLowerCase().includes(q)
    )
  })

  const renderAccountInput = (
    label: string,
    value: string,
    onChange: (val: string) => void,
    placeholder: string
  ) => (
    <div className="space-y-1.5">
      <label className="text-[11px] font-black text-zinc-400 uppercase tracking-wider">{label}</label>
      {useCatalog && companyId > 0 ? (
        <CatalogField
          disabled={saving}
          kind="account"
          company={companyId}
          label={label}
          value={value}
          onChange={onChange}
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-11 px-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none dark:text-white"
        />
      )}
    </div>
  )

  return (
    <div className="p-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold dark:text-white flex items-center gap-2">
            <Layers className="w-6 h-6 text-cyan-500" />
            Clasificaciones y Plantillas Contables
          </h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Cree plantillas reutilizables (venta propia, intermediación o mixta) y asígnelas por defecto o en lote a los productos.
            {useCatalog && companyId > 0
              ? ' Lupa conectada en vivo con KOREX Contabilidad.'
              : useCatalog
                ? ' Configure el ID de empresa en /dashboard/contabilidad para habilitar la lupa de cuentas.'
                : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs shadow-lg shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nueva Clasificación
        </button>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Tabla de Clasificaciones */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-[11px] uppercase tracking-wider text-zinc-400">
            <tr>
              <th className="px-5 py-3.5">Código</th>
              <th className="px-5 py-3.5">Nombre</th>
              <th className="px-5 py-3.5">Tratamiento</th>
              <th className="px-5 py-3.5">Ingreso</th>
              <th className="px-5 py-3.5">Costo</th>
              <th className="px-5 py-3.5">Terceros</th>
              <th className="px-5 py-3.5">Productos</th>
              <th className="px-5 py-3.5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-zinc-400">Cargando...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-zinc-400 italic">
                  Aún no hay clasificaciones contables creadas. Haga clic en &quot;Nueva Clasificación&quot; para comenzar.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                  <td className="px-5 py-4 font-black text-blue-600">{item.code}</td>
                  <td className="px-5 py-4 font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
                    {item.name}
                    {item.isDefault && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        <Star className="w-3 h-3" /> Por defecto
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold">{TREATMENT_LABELS[item.treatment] || item.treatment}</td>
                  <td className="px-5 py-4 font-mono text-xs">{item.incomeAccount || '—'}</td>
                  <td className="px-5 py-4 font-mono text-xs">{item.costAccount || '—'}</td>
                  <td className="px-5 py-4 font-mono text-xs">{item.thirdPartyAccount || '—'}</td>
                  <td className="px-5 py-4 text-xs font-bold">{item.productCount || 0}</td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(item)} className="p-2 text-zinc-400 hover:text-blue-600 rounded-lg cursor-pointer">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => item.id && handleDelete(item.id)} className="p-2 text-zinc-400 hover:text-red-600 rounded-lg cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Sección de Asignación en Lote a Productos */}
      <div className="space-y-4 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-base font-bold dark:text-white">Asignación en Lote a Productos</h4>
            <p className="text-xs text-zinc-500">
              Seleccione varios productos y asígneles una clasificación contable (copia automáticamente tratamiento y cuentas).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={batchClassId}
              onChange={(e) => setBatchClassId(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-bold dark:text-white"
            >
              <option value="">Quitar clasificación</option>
              {items.filter((i) => i.isActive).map((i) => (
                <option key={i.id} value={i.id}>
                  {i.code} — {i.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={saving || selectedProdIds.length === 0}
              onClick={handleBatchAssign}
              className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              Asignar a seleccionados ({selectedProdIds.length})
            </button>
          </div>
        </div>

        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={prodFilter}
            onChange={(e) => setProdFilter(e.target.value)}
            placeholder="Filtrar productos..."
            className="w-full h-9 pl-9 pr-3 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs dark:text-white"
          />
        </div>

        <div className="max-h-72 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-800 text-zinc-400 uppercase">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={
                      filteredProducts.length > 0 &&
                      filteredProducts.every((p) => selectedProdIds.includes(Number(p.id)))
                    }
                    onChange={(e) => {
                      setSelectedProdIds(
                        e.target.checked ? filteredProducts.map((p) => Number(p.id)) : []
                      )
                    }}
                  />
                </th>
                <th className="p-3">Código</th>
                <th className="p-3">Producto</th>
                <th className="p-3">Clasificación actual</th>
                <th className="p-3">Ingreso / Terceros</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {filteredProducts.map((p) => {
                const pid = Number(p.id)
                const cls = items.find((i) => Number(i.id) === Number(p.accountingClassificationId))
                return (
                  <tr key={pid} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedProdIds.includes(pid)}
                        onChange={(e) => {
                          setSelectedProdIds((prev) =>
                            e.target.checked ? [...new Set([...prev, pid])] : prev.filter((x) => x !== pid)
                          )
                        }}
                      />
                    </td>
                    <td className="p-3 font-bold text-blue-600">{p.code || '—'}</td>
                    <td className="p-3 font-semibold">{p.description}</td>
                    <td className="p-3">
                      {cls ? (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-300 font-bold">
                          {cls.code}
                        </span>
                      ) : (
                        <span className="text-zinc-400 italic">Sin asignar</span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-zinc-500">
                      {p.incomeAccount || '—'} / {p.thirdPartyAccount || '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Crear / Editar */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl bg-white dark:bg-zinc-900 rounded-3xl p-6 space-y-4 border border-zinc-200 dark:border-zinc-800 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-bold dark:text-white">
                {form.id ? 'Editar Clasificación Contable' : 'Nueva Clasificación Contable'}
              </h4>
              <button type="button" onClick={() => setShowModal(false)} className="p-2 text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-black text-zinc-400 uppercase tracking-wider">Código</label>
                <input
                  required
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="Ej. TKT-INT"
                  className="w-full h-11 px-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-black text-zinc-400 uppercase tracking-wider">Tratamiento</label>
                <select
                  value={form.treatment}
                  onChange={(e) => setForm({ ...form, treatment: e.target.value as AccClass['treatment'] })}
                  className="w-full h-11 px-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-bold dark:text-white"
                >
                  <option value="OWN">Venta propia (Ingreso propio)</option>
                  <option value="INTERMEDIARY">Intermediación para terceros</option>
                  <option value="MIXED">Operación mixta</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-black text-zinc-400 uppercase tracking-wider">Nombre</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej. Intermediación Tiquetes Aéreos"
                className="w-full h-11 px-4 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm font-medium dark:text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {renderAccountInput('Cuenta de Ingreso', form.incomeAccount, (v) => setForm({ ...form, incomeAccount: v }), 'Ej. 415595')}
              {renderAccountInput('Cuenta de Costo', form.costAccount, (v) => setForm({ ...form, costAccount: v }), 'Ej. 615595')}
              {renderAccountInput('Cuenta de Terceros', form.thirdPartyAccount, (v) => setForm({ ...form, thirdPartyAccount: v }), 'Ej. 281505')}
            </div>
            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                />
                Usar como clasificación por defecto
              </label>
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Activa
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2.5 rounded-xl border border-zinc-200 text-xs font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer">
                <Save className="w-4 h-4" /> Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
