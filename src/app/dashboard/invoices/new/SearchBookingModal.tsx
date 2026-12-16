'use client'
import { useEffect, useRef, useState } from 'react'
import { Search, RefreshCw, X } from 'lucide-react'
import { norm, passengerName, validateSelection } from '@/lib/booking-rules'

const fields = [
  ['record', 'Localizador'],
  ['client', 'Cliente'],
  ['passenger', 'Pasajero o documento'],
  ['ticket', 'Tiquete'],
  ['airline', 'Proveedor o aerolínea'],
  ['branch', 'Sucursal'],
  ['from', 'Desde'],
  ['to', 'Hasta'],
]
const money = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 2 })
const amount = (p: any) => p.quantity * p.price
const sum = (ps: any[]) => ps.reduce((a, p) => a + amount(p), 0)
const tax = (p: any) =>
  p.appliedTaxes.filter((t: any) => norm(t.code) !== 'TAR').reduce((a: number, t: any) => a + t.amount, 0)
const names = (p: any) =>
  p.passengers.map((x: any) => passengerName(x) + ' · ' + (x.document || 'Sin documento')).join(', ') ||
  'Sin pasajeros'
const button =
  'rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-blue-50 dark:hover:bg-zinc-700 disabled:opacity-40'
const primary =
  'rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40'
export default function SearchBookingModal({
  isOpen,
  onClose,
  onSelectBooking,
  standalone = false,
  existing = [],
}: {
  isOpen: boolean
  onClose: () => void
  onSelectBooking: (b: any) => void
  standalone?: boolean
  existing?: any[]
}) {
  const [filters, setFilters] = useState<Record<string, string>>({})
  const [rows, setRows] = useState<any[]>([])
  const [selected, setSelected] = useState<any[]>([])
  const [page, setPage] = useState(0),
    [more, setMore] = useState(false)
  const [loading, setLoading] = useState(false),
    [error, setError] = useState('')
  const [canCreate, setCanCreate] = useState(false),
    [confirm, setConfirm] = useState(false)
  const request = useRef<AbortController | null>(null)
  const applied = useRef<Record<string, string>>({})
  async function search(n = 0, f = filters) {
    request.current?.abort()
    const controller = (request.current = new AbortController())
    setLoading(true)
    setError('')
    setRows([])
    setMore(false)
    applied.current = f
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const res = await fetch('/api/invoices/search-bookings?' + new URLSearchParams({ ...f, page: String(n) }), {
        headers: user?.id ? { 'X-User-Id': String(user.id) } : {},
        signal: controller.signal,
        cache: 'no-store',
      })
      const result = await res.json()
      if (!res.ok) throw Error(result.message)
      if (controller.signal.aborted) return
      setRows(result.data)
      setPage(n)
      setMore(result.more)
      setCanCreate(result.canCreate)
      const fresh = result.data.flatMap((b: any) => b.items)
      const changed = selected.filter((s) => fresh.some((p: any) => p.id === s.id && p.version !== s.version))
      if (changed.length) {
        setSelected(selected.filter((s) => !changed.includes(s)))
        setConfirm(false)
        alert('Se retiraron servicios modificados. Revise la selección.')
      }
    } catch (e: any) {
      if (!controller.signal.aborted) setError(e.message || 'Error de consulta')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }
  useEffect(() => {
    if (isOpen) {
      setSelected([])
      setConfirm(false)
      void search(page, applied.current)
    }
    return () => request.current?.abort()
  }, [isOpen])
  if (!isOpen) return null
  const all = [...existing, ...selected]
  const issue = selected.length ? validateSelection(all, confirm) : ''
  const needsConfirmation = selected.length > 0 && !!validateSelection(all, false) && !validateSelection(all, true)
  const taxes = selected.reduce((a, p) => a + tax(p), 0)
  const change = (next: any[]) => {
    setSelected(next)
    setConfirm(false)
  }
  const has = (p: any) => selected.some((s) => s.id === p.id)
  const included = (p: any) => existing.some((s) => s.id === p.id)
  function add(b: any, ps: any[]) {
    change([
      ...selected,
      ...ps.filter((p) => !included(p) && !has(p)).map((p) => ({ ...p, header: { ...b, items: undefined } })),
    ])
  }
  return (
    <div
      className={
        standalone ? 'p-4 md:p-8' : 'fixed inset-0 z-[150] flex items-center justify-center bg-black/50 p-3'
      }
    >
      <section
        aria-label="Reservas"
        className={
          'flex w-full flex-col rounded-2xl border bg-white text-zinc-800 shadow-xl dark:bg-zinc-900 dark:text-zinc-100 ' +
          (standalone ? 'h-[86vh]' : 'max-w-7xl h-[92vh]')
        }
      >
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 className="text-xl font-bold">Reservas para facturar</h2>
          <button type="button" className={button} onClick={() => search(0)}>
            <RefreshCw className="inline w-4" /> Actualizar
          </button>
          {!standalone && (
            <button type="button" aria-label="Cerrar" onClick={onClose}>
              <X />
            </button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-auto p-4">
          <div className="mb-5 grid grid-cols-2 items-end gap-3 md:grid-cols-5">
            {fields.map(([key, label]) => (
              <label className="text-xs font-semibold" key={key}>
                {label}
                <input
                  type={['from', 'to'].includes(key) ? 'date' : 'search'}
                  className="mt-1 block w-full rounded-lg border bg-transparent p-2 text-sm"
                  value={filters[key] || ''}
                  onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void search()
                    }
                  }}
                />
              </label>
            ))}
            <label className="text-xs font-semibold">
              Estado
              <select
                className="mt-1 block w-full rounded-lg border bg-white p-2 text-sm dark:bg-zinc-800"
                value={filters.state || 'pending'}
                onChange={(e) => setFilters({ ...filters, state: e.target.value })}
              >
                <option value="pending">Con pendientes</option>
                <option value="partial">Parcial</option>
                <option value="billed">Facturada</option>
                <option value="cancelled">Cancelada o vacía</option>
                <option value="all">Todas</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-1">
              <button type="button" className={primary} onClick={() => search()}>
                <Search className="inline w-4" /> Buscar
              </button>
              <button
                type="button"
                className={button}
                onClick={() => {
                  setFilters({})
                  void search(0, {})
                }}
              >
                Limpiar
              </button>
            </div>
          </div>
          {loading ? (
            'Consultando…'
          ) : error ? (
            <div role="alert">
              {error}{' '}
              <button type="button" className={button} onClick={() => search()}>
                Reintentar
              </button>
            </div>
          ) : !rows.length ? (
            'No hay reservas para estos filtros.'
          ) : null}
          {rows.map((b) => {
            const valid = b.items.filter((p: any) => p.valid),
              pending = valid.filter((p: any) => p.available)
            const status = !valid.length
              ? 'Cancelada o vacía'
              : !pending.length
                ? 'Facturada'
                : pending.length === valid.length
                  ? 'Pendiente'
                  : 'Parcial'
            return (
              <details key={b.id} className="mb-2 rounded-xl border p-3 text-sm">
                <summary className="cursor-pointer">
                  <strong>{b.code}</strong> · {b.date?.slice(0, 10)} · {b.client} · {b.blanch} · {status} (
                  {pending.length}/{valid.length} pendientes)
                  <b className="float-right">
                    {b.currency} {money(sum(pending))}
                  </b>
                </summary>
                <div className="my-3 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Vendedor {b.seller} · Tasa {b.exchangeRate} · {b.observation}
                  </span>
                  {canCreate && pending.length > 0 && (
                    <button type="button" className={button} onClick={() => add(b, pending)}>
                      Seleccionar pendientes
                    </button>
                  )}
                </div>
                {b.items.map((p: any) => (
                  <div key={p.id} className="border-t py-3">
                    <label className="flex items-start gap-3">
                      {canCreate && (
                        <input
                          type="checkbox"
                          className="mt-1 size-4"
                          disabled={!p.available || included(p) || loading}
                          checked={included(p) || has(p)}
                          onChange={() => (has(p) ? change(selected.filter((s) => s.id !== p.id)) : add(b, [p]))}
                        />
                      )}
                      <span className="flex-1">
                        <b>
                          {p.serviceType || p.type} · {p.description || p.service} · {p.provider}{' '}
                          {p.prestadoracode}
                        </b>{' '}
                        · {p.destination} · {p.ticketCode || 'Sin tiquete informado'}
                        <br />
                        {names(p)}
                        <br />
                        {p.checkInDate?.slice(0, 10)} {p.checkOutDate?.slice(0, 10)}{' '}
                        {p.nights ? p.nights + ' noches' : ''}
                      </span>
                      <span className="text-right">
                        {p.quantity} × {money(p.price)} = <b>{money(amount(p))}</b>
                        <br />
                        Impuestos incluidos {money(tax(p))}
                        <br />
                        {!p.valid ? 'Cancelado' : p.available ? 'Pendiente' : 'Facturado'}
                      </span>
                    </label>
                    {p.invoiceId && (
                      <a
                        className="text-blue-600 underline"
                        href={'/dashboard/invoices/' + p.invoiceId + '/edit'}
                        target="_blank"
                        rel="noopener"
                      >
                        Factura {p.internalNumber || p.invoiceId}
                      </a>
                    )}
                    <details>
                      <summary className="cursor-pointer text-xs text-blue-600">
                        Itinerario, impuestos y pagos de referencia
                      </summary>
                      {p.itinerary.map((x: any) => (
                        <p key={x.id}>
                          {x.origin} → {x.destination} {x.Numflight} {x.checkInDate}
                        </p>
                      ))}
                      {[...p.appliedTaxes, ...p.payments].map((x: any, i: number) => (
                        <span className="mr-3" key={i}>
                          {x.name} {money(x.amount)}
                        </span>
                      ))}
                    </details>
                  </div>
                ))}
              </details>
            )
          })}
          <div className="mt-4 flex items-center justify-center gap-3 text-sm">
            <button
              type="button"
              className={button}
              disabled={!page || loading}
              onClick={() => search(page - 1, applied.current)}
            >
              Anterior
            </button>
            Página {page + 1}
            <button
              type="button"
              className={button}
              disabled={!more || loading}
              onClick={() => search(page + 1, applied.current)}
            >
              Siguiente
            </button>
          </div>
        </div>
        <footer className="max-h-[35%] overflow-auto border-t p-4 text-sm">
          {selected.map((p) => (
            <button
              type="button"
              key={p.id}
              className="mb-1 mr-2 rounded bg-blue-50 px-2 py-1 text-blue-900"
              onClick={() => change(selected.filter((s) => s.id !== p.id))}
            >
              {p.bookingCode} · {p.ticketCode} · {names(p)} ×
            </button>
          ))}
          {issue && (
            <p role="alert" className="text-amber-700 dark:text-amber-300">
              {issue}
            </p>
          )}
          {needsConfirmation && (
            <label className="block">
              <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> Confirmo
              la inclusión de pasajeros diferentes
            </label>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {selected.length} servicios{' '}
              {selected.length > 0 && !issue && (
                <>
                  {' '}
                  · Base {money(sum(selected) - taxes)} · Impuestos {money(taxes)} ·{' '}
                  <b>
                    Total {selected[0].currency} {money(sum(selected))}
                  </b>
                </>
              )}
            </span>
            {canCreate && (
              <button
                type="button"
                className={primary}
                disabled={!!issue || !selected.length || loading || !!error || all.length > 100}
                onClick={() => onSelectBooking({ ...selected[0].header, items: selected, confirm })}
              >
                {standalone ? 'Preparar factura' : 'Agregar a factura'}
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  )
}
