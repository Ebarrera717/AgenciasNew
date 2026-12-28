'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CatalogField, useCatalogNames } from './account-picker'
import ScreenHelp from '@/components/ScreenHelp'
import AccountingPairingCard from '@/components/AccountingPairingCard'
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  RefreshCw,
  Save,
  Send,
  Settings2,
  ShieldAlert,
  X,
} from 'lucide-react'
import type { Line, Settings, Mapping } from '@/lib/accounting/posting'

const phases: Record<string, string> = {
  PENDING: 'Por confirmar',
  ERROR: 'Requiere corrección',
  SENDING: 'Enviando',
  RECEIVED: 'Recibido',
  UNKNOWN: 'Por conciliar',
  POSTED: 'Contabilizado',
}
const card = 'rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900'
const input =
  'mt-1 block w-full min-w-0 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 focus:border-blue-500 focus:outline-none disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white'
const secondary =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800'
const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 disabled:opacity-40'
const money = (n: number) => Number(n).toLocaleString('es-CO', { maximumFractionDigits: 2 })
function Status({ phase }: { phase: string }) {
  const style =
    phase === 'POSTED'
      ? 'bg-emerald-100 text-emerald-800'
      : phase === 'ERROR'
        ? 'bg-red-100 text-red-800'
        : phase === 'RECEIVED' || phase === 'SENDING'
          ? 'bg-blue-100 text-blue-800'
          : 'bg-amber-100 text-amber-900'
  return (
    <span className={'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ' + style}>
      {phase === 'POSTED' ? (
        <CheckCircle2 size={14} />
      ) : phase === 'ERROR' ? (
        <ShieldAlert size={14} />
      ) : (
        <Clock size={14} />
      )}
      {phases[phase]}
    </span>
  )
}
async function api(path: string, body?: any) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const res = await fetch('/api/accounting' + path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-User-Id': String(user.id || '') },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.message || 'Error de contabilidad')
  return data
}
function Config({ current, save, busy }: { current: Settings; save: (cfg: Settings) => void; busy: boolean }) {
  const [cfg, set] = useState(current)
  const [rules, setRules] = useState(() => Object.entries(cfg.rules).map(([code, m]) => ({ code, ...m })))
  const [error, setError] = useState('')
  const names = useCatalogNames(cfg.company, [
    cfg.receivable,
    cfg.sales,
    cfg.charges,
    ...rules.map((r) => r.account),
  ])
  const catalogNames = {
    account: names,
    thirdParty: useCatalogNames(
      cfg.company,
      rules.map((r) => r.thirdParty),
      'thirdParty',
    ),
    center: useCatalogNames(cfg.company, [cfg.center, ...rules.map((r) => r.center)], 'center'),
    document: useCatalogNames(cfg.company, [cfg.document], 'document'),
  }
  function update(i: number, key: string, value: string) {
    setRules(rules.map((r, n) => (n === i ? { ...r, [key]: value } : r)))
  }
  function submit() {
    const entries: Record<string, Mapping> = {}
    for (const { code, ...m } of rules) {
      if (!code.trim() || entries[code.trim()]) {
        setError('Revise los códigos vacíos o repetidos.')
        return
      }
      entries[code.trim()] = m
    }
    setError('')
    save({ ...cfg, rules: entries })
  }
  return (
    <section className={card + ' space-y-5 p-6'}>
      <h2 className="text-lg font-bold">Plantilla de venta · COP</h2>
      <p className="text-sm text-zinc-500">
        Se aplica a nuevas facturas de venta y reservas. Al activarla, estas facturas se asignan exclusivamente a
        KOREX Contabilidad.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label>
          Modalidad
          <select
            className={input}
            value={cfg.mode}
            onChange={(e) => set({ ...cfg, mode: e.target.value as Settings['mode'] })}
          >
            <option value="off">Desactivada</option>
            <option value="review">Confirmar antes de enviar</option>
            <option value="auto">Envío automático</option>
          </select>
        </label>
        {(
          [
            ['company', 'ID empresa destino'],
            ['document', 'Tipo de comprobante'],
            ['receivable', 'Cuenta de cartera'],
            ['sales', 'Crédito de ventas predeterminado'],
            ['charges', 'Cuenta de otros cargos'],
            ['center', 'Centro de costos'],
          ] as const
        ).map(([k, label]) =>
          k !== 'company' ? (
            <div key={k}>
              {label}
              <CatalogField
                kind={k === 'document' || k === 'center' ? k : 'account'}
                company={cfg.company}
                label={label}
                value={cfg[k]}
                name={catalogNames[k === 'document' || k === 'center' ? k : 'account']?.get(cfg[k])}
                disabled={busy}
                onChange={(code) => set({ ...cfg, [k]: code })}
              />
            </div>
          ) : (
            <label key={k}>
              {label}
              <input
                className={input}
                value={cfg[k] || ''}
                onChange={(e) => set({ ...cfg, company: Number(e.target.value) })}
              />
            </label>
          ),
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-3">
        <h3 className="font-bold">Cuentas por producto e impuesto</h3>
        <button
          className={secondary}
          onClick={() => setRules([...rules, { code: '', account: '', thirdParty: '', center: '' }])}
        >
          + Agregar regla
        </button>
      </div>
      <p className="text-sm text-zinc-500">
        Use el código del maestro, por ejemplo product:HTL o tax:IVA. Deje el tercero vacío para usar el documento
        del cliente. Para intermediación indique la cuenta y el tercero que correspondan.
      </p>
      {rules.map((r, i) => (
        <div key={i} className="flex flex-wrap items-start gap-2">
          {(
            [
              ['code', 'Código'],
              ['account', 'Cuenta'],
              ['thirdParty', 'Documento del tercero'],
              ['center', 'Centro de costos'],
            ] as const
          ).map(([k, label]) =>
            k !== 'code' ? (
              <div className="min-w-36 flex-1" key={k}>
                {label}
                <CatalogField
                  kind={k}
                  company={cfg.company}
                  label={label + ' de regla ' + (r.code || i + 1)}
                  value={r[k]}
                  name={catalogNames[k]?.get(r[k])}
                  disabled={busy}
                  onChange={(code) => update(i, k, code)}
                />
              </div>
            ) : (
              <label className="min-w-32 flex-1" key={k}>
                {label}
                <input className={input} value={r[k]} onChange={(e) => update(i, k, e.target.value)} />
              </label>
            ),
          )}
          <button
            className={secondary + ' mt-7'}
            aria-label="Quitar regla"
            onClick={() => setRules(rules.filter((_, n) => n !== i))}
          >
            <X size={18} />
          </button>
        </div>
      ))}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !cfg.company}
          className={secondary}
          onClick={async () => {
            setError('')
            try {
              const res = await api('', { action: 'testConnection', company: Number(cfg.company) })
              alert(`✅ ${res.note || 'Conexión exitosa'}\nEmpresa: ${res.company}\nCuentas consultadas (muestra): ${res.sampleAccountsCount}`)
            } catch (e: any) {
              setError(e?.message || 'No fue posible conectar con KOREX Contabilidad.')
            }
          }}
        >
          <RefreshCw size={18} />
          Probar conexión
        </button>
        <button disabled={busy} className={primary} onClick={submit}>
          <Save size={18} />
          Guardar configuración
        </button>
      </div>
    </section>
  )
}
export default function Accounting() {
  const [view, setView] = useState<any>(null),
    [lines, setLines] = useState<Line[]>([]),
    [filter, filterBy] = useState(''),
    [search, setSearch] = useState(''),
    [dateFrom, setDateFrom] = useState(''),
    [dateTo, setDateTo] = useState(''),
    [selectedIds, setSelectedIds] = useState<number[]>([]),
    [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, notify] = useState(''),
    [config, showConfig] = useState(false)
  const [doc, setDoc] = useState('')
  const [proof, setProof] = useState<Record<string, string>>({})
  const request = useRef(0)
  async function load(
    id = 0,
    n = page,
    phase = filter,
    opts?: { search?: string; dateFrom?: string; dateTo?: string },
  ) {
    const qSearch = opts?.search ?? search
    const qFrom = opts?.dateFrom ?? dateFrom
    const qTo = opts?.dateTo ?? dateTo
    const current = ++request.current
    setBusy(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        id: String(id),
        page: String(n),
        phase,
        search: qSearch,
        dateFrom: qFrom,
        dateTo: qTo,
      })
      const data = await api('?' + qs)
      if (current !== request.current) return
      setView(data)
      setLines(data.detail?.voucher?.lines || [])
      setDoc(data.detail?.voucher?.document || '')
      setProof({})
      setSelectedIds([])
      setPage(n)
      filterBy(phase)
    } catch (e: any) {
      if (current === request.current) setError(e.message)
    } finally {
      if (current === request.current) setBusy(false)
    }
  }
  async function runBatch(ids: number[]) {
    if (!ids.length) return
    setBusy(true)
    setError('')
    notify('')
    let ok = 0
    let fail = 0
    const failedMsgs: string[] = []
    for (const invId of ids) {
      try {
        await api('', { action: 'send', id: invId })
        ok++
      } catch (e: any) {
        fail++
        failedMsgs.push(`#${invId}: ${e?.message || 'Error'}`)
      }
    }
    setBusy(false)
    if (fail > 0) {
      setError(`Procesadas: ${ok} exitosas, ${fail} con error.\n${failedMsgs.slice(0, 5).join('\n')}`)
    } else {
      notify(`✅ ${ok} comprobante(s) enviados correctamente a KOREX Contabilidad.`)
    }
    await load(0, page, filter)
  }
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    if (p.get('saved')) notify('Factura guardada. Revise el comprobante antes de continuar.')
    void load(Number(p.get('id')) || 0)
  }, [])
  const d = view?.detail,
    v = d?.voucher,
    manage = view?.access.manage,
    canSend = manage || view?.access.send
  const edit = ['PENDING', 'ERROR'].includes(d?.phase)
  const names = useCatalogNames(
    edit && manage ? v?.company : 0,
    lines.map((l) => l.account),
  )
  const company = edit && manage ? v?.company : 0
  const lineNames = {
    account: names,
    thirdParty: useCatalogNames(
      company,
      lines.map((l) => l.thirdParty),
      'thirdParty',
    ),
    center: useCatalogNames(
      company,
      lines.map((l) => l.center),
      'center',
    ),
  }
  const docNames = useCatalogNames(company, [doc], 'document')
  async function act(action: string, extra: any = {}) {
    if (busy) return
    setBusy(true)
    setError('')
    notify('')
    try {
      const result = await api('', {
        id: d?.id,
        revision: d?.revision ?? view.revision,
        version: d?.version,
        action,
        document: manage && edit && ['save', 'send'].includes(action) && doc !== v?.document ? doc : undefined,
        ...extra,
      })
      notify(result.note)
      await load(d?.id)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  function close() {
    notify('')
    setError('')
    window.history.replaceState(null, '', '/dashboard/contabilidad')
    void load()
  }
  function setLine(n: number, k: string, value: string) {
    setLines(lines.map((l, i) => (i === n ? { ...l, [k]: value } : l)))
  }
  const send = () => {
    if (
      confirm(
        '¿Confirmar el envío de la factura ' +
          v.number +
          ' con tipo ' +
          doc +
          ' a la empresa ' +
          v.company +
          ' por COP ' +
          money(v.amount) +
          '?',
      )
    )
      void act('send', manage ? { lines } : {})
  }
  const alertBox = (
    <>
      {notice && notice !== d?.note && (
        <div role="status" className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
    </>
  )
  return (
    <main className="mx-auto max-w-[1600px] space-y-6 p-4 text-sm text-zinc-900 dark:text-white md:p-8">
      <ScreenHelp guide={config ? 'CON-03' : d && ['ERROR','UNKNOWN','RECEIVED'].includes(d.phase) ? 'CON-02' : 'CON-01'} />
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-3xl font-bold">
            <BookOpen className="text-blue-600" />
            Contabilidad
          </h1>
          <p className="mt-2 text-zinc-500">
            Facturas de venta · {view?.source} {view && !view.enabled ? ' · Integración desactivada' : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={secondary} onClick={() => load()}>
            <RefreshCw size={16} />
            Actualizar
          </button>
          {manage && (
            <button className={secondary} onClick={() => showConfig(!config)}>
              <Settings2 size={16} />
              {config ? 'Comprobantes' : 'Configuración'}
            </button>
          )}
          <Link className={secondary} href="/dashboard/invoices/history">
            <FileText size={16} />
            Facturas
          </Link>
        </div>
      </header>
      {!d && alertBox}
      {config && manage ? (
        <div className="space-y-6">
          <AccountingPairingCard
            status={view.connectionStatus}
            canManage={manage}
            onConnected={() => load()}
          />
          <Config
            key={view.revision}
            current={view.config}
            busy={busy}
            save={(cfg) => act('configure', { config: cfg })}
          />
          {alertBox}
        </div>
      ) : (
        <section className={card + ' overflow-hidden'}>
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Comprobantes de venta</h2>
              {canSend && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy || selectedIds.length === 0}
                    className={primary}
                    onClick={() => void runBatch(selectedIds)}
                  >
                    <Send size={16} />
                    Contabilizar seleccionadas ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    disabled={
                      busy ||
                      !(view?.list || []).some((r: any) => ['PENDING', 'ERROR'].includes(r.phase))
                    }
                    className={secondary}
                    onClick={() =>
                      void runBatch(
                        (view?.list || [])
                          .filter((r: any) => ['PENDING', 'ERROR'].includes(r.phase))
                          .map((r: any) => Number(r.invoiceId)),
                      )
                    }
                  >
                    <RefreshCw size={16} />
                    Reintentar pendientes visibles
                  </button>
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                placeholder="Factura, cliente o NIT..."
                className={input}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void load(0, 0, filter)
                }}
              />
              <input
                type="date"
                aria-label="Fecha desde"
                className={input}
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <input
                type="date"
                aria-label="Fecha hasta"
                className={input}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
              <select
                aria-label="Estado"
                disabled={busy}
                className={input}
                value={filter}
                onChange={(e) => load(0, 0, e.target.value)}
              >
                <option value="">Todos los estados</option>
                {Object.entries(phases).map(([s, t]) => (
                  <option key={s} value={s}>
                    {t}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                className={secondary + ' mt-1'}
                onClick={() => void load(0, 0, filter)}
              >
                Filtrar
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-800">
                <tr>
                  <th className="p-4 w-10">
                    <input
                      type="checkbox"
                      aria-label="Seleccionar pendientes visibles"
                      checked={
                        (view?.list || []).filter((r: any) => ['PENDING', 'ERROR'].includes(r.phase)).length > 0 &&
                        (view?.list || [])
                          .filter((r: any) => ['PENDING', 'ERROR'].includes(r.phase))
                          .every((r: any) => selectedIds.includes(Number(r.invoiceId)))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds(
                            (view?.list || [])
                              .filter((r: any) => ['PENDING', 'ERROR'].includes(r.phase))
                              .map((r: any) => Number(r.invoiceId)),
                          )
                        } else {
                          setSelectedIds([])
                        }
                      }}
                    />
                  </th>
                  {['Factura', 'Fecha', 'Cliente', 'Total', 'Comprobante KOREX', 'Estado', 'Actualización', 'Acciones'].map((t) => (
                    <th className="p-4" key={t}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view?.list.map((r: any) => {
                  const invId = Number(r.invoiceId)
                  const selectable = ['PENDING', 'ERROR'].includes(r.phase)
                  return (
                  <tr className="border-t border-zinc-100 dark:border-zinc-800" key={r.invoiceId}>
                    <td className="p-4">
                      <input
                        type="checkbox"
                        disabled={!selectable || busy}
                        checked={selectedIds.includes(invId)}
                        onChange={(e) => {
                          setSelectedIds((prev) =>
                            e.target.checked ? [...new Set([...prev, invId])] : prev.filter((x) => x !== invId),
                          )
                        }}
                      />
                    </td>
                    <td className="p-4 font-bold">{r.internalNumber}</td>
                    <td className="p-4 text-sm text-zinc-500">
                      {r.invoiceDate ? new Date(r.invoiceDate).toLocaleDateString('es-CO') : '—'}
                    </td>
                    <td className="p-4 text-sm">{r.clientName || '—'}</td>
                    <td className="p-4">
                      {r.currency} {money(r.totalAmount)}
                    </td>
                    <td className="p-4">{r.number || '—'}</td>
                    <td className="p-4">
                      <Status phase={r.phase} />
                    </td>
                    <td className="p-4">{new Date(r.updatedAt).toLocaleString('es-CO')}</td>
                    <td className="p-4">
                      <button className={secondary} disabled={busy} onClick={() => load(r.invoiceId)}>
                        Ver asiento
                      </button>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {!view?.list.length && (
            <p className="p-8 text-center text-zinc-500">
              {busy ? 'Consultando…' : 'Sin comprobantes en esta consulta.'}
            </p>
          )}
          <div className="flex items-center justify-end gap-3 border-t border-zinc-200 p-4 dark:border-zinc-700">
            <button
              disabled={!page || busy}
              aria-label="Anterior"
              className={secondary}
              onClick={() => load(0, page - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            Página {page + 1}
            <button
              disabled={!view?.more || busy}
              aria-label="Siguiente"
              className={secondary}
              onClick={() => load(0, page + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </section>
      )}
      {d && v && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 p-3">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Asiento contable"
            className={card + ' max-h-[95vh] w-full max-w-6xl space-y-4 overflow-y-auto p-5'}
          >
            <header className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">
                Factura {v.number} · {doc} · Empresa {v.company}
              </h2>
              <Status phase={d.phase} />
              <ScreenHelp guide={['ERROR','UNKNOWN','RECEIVED'].includes(d.phase) ? 'CON-02' : 'CON-01'} />
              <button className={secondary} disabled={busy} aria-label="Cerrar" onClick={close}>
                <X size={17} />
              </button>
            </header>
            {alertBox}
            {edit && manage && (
              <div className="max-w-xs text-sm">
                Tipo de comprobante
                <CatalogField
                  kind="document"
                  label="Tipo de comprobante"
                  value={doc}
                  name={docNames?.get(doc)}
                  company={v.company}
                  disabled={busy}
                  onChange={setDoc}
                />
              </div>
            )}
            <p className="break-words text-xs text-zinc-500">
              {v.date} · {v.reference} {d.receipt?.txCode && ' · Transacción ' + d.receipt.txCode}{' '}
              {d.receipt?.number && ' · Comprobante ' + d.receipt.number}
              {d.receipt?.postedAt &&
                ' · Contabilizado el ' + new Date(d.receipt.postedAt).toLocaleString('es-CO')}
            </p>
            {d.note && (
              <p className={d.phase === 'ERROR' ? 'font-semibold text-red-600' : 'font-semibold'}>{d.note}</p>
            )}
            {v.errors.map((e: string, i: number) => (
              <p className="text-red-600" key={i}>
                {e}
              </p>
            ))}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead>
                  <tr>
                    {['Concepto', 'Cuenta', 'Tercero', 'Centro', 'Débito', 'Crédito'].map((k) => (
                      <th key={k} className="p-2 text-xs uppercase text-zinc-500">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, n) => (
                    <tr key={l.key}>
                      <td className="p-2">{l.label}</td>
                      {(['account', 'thirdParty', 'center'] as const).map((k) => (
                        <td className="p-1" key={k}>
                          {edit && manage ? (
                            <CatalogField
                              kind={k}
                              label={l.label}
                              company={v.company}
                              value={l[k]}
                              name={lineNames[k]?.get(l[k])}
                              disabled={busy}
                              onChange={(code) => setLine(n, k, code)}
                            />
                          ) : (
                            <input
                              className={input}
                              aria-label={k + ' ' + l.label}
                              disabled={!edit || !manage || busy}
                              value={l[k]}
                              onChange={(e) => setLine(n, k, e.target.value)}
                            />
                          )}
                        </td>
                      ))}
                      <td className="p-2 text-right">{money(l.debit)}</td>
                      <td className="p-2 text-right">{money(l.credit)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-bold">
                    <td className="p-3" colSpan={4}>
                      Total COP
                    </td>
                    <td className="p-2 text-right">{money(lines.reduce((s, l) => s + l.debit, 0))}</td>
                    <td className="p-2 text-right">{money(lines.reduce((s, l) => s + l.credit, 0))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {edit && manage && (
              <p className="text-xs text-zinc-500">
                Las correcciones se guardan solo en este comprobante. Para los siguientes, edite la plantilla en
                Configuración.
              </p>
            )}
            {canSend && ['RECEIVED', 'UNKNOWN', 'SENDING'].includes(d.phase) && (
              <button className={primary} disabled={busy} onClick={() => act('lookup')}>
                <RefreshCw size={16} />
                Consultar estado en KOREX
              </button>
            )}
            {manage && ['RECEIVED', 'UNKNOWN', 'SENDING'].includes(d.phase) && (
              <fieldset className="space-y-3 rounded-xl border p-4">
                <legend>Conciliación con KOREX Contabilidad</legend>
                <p>
                  Busque la referencia en la empresa destino. Verifique que esté contabilizada por el mismo importe
                  antes de confirmar.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['remoteId', 'ID en destino'],
                    ['number', 'Número de comprobante'],
                    ['amount', 'Importe verificado'],
                    ['reason', 'Evidencia de la consulta'],
                  ].map(([k, t]) => (
                    <label key={k}>
                      {t}
                      <input
                        className={input}
                        value={proof[k] || ''}
                        onChange={(e) => setProof({ ...proof, [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                <button
                  disabled={busy}
                  className={primary}
                  onClick={() =>
                    confirm('¿Verificó en destino el estado contabilizado, el tercero y las partidas?') &&
                    act('reconcile', { ...proof, confirmed: true })
                  }
                >
                  Confirmar registro verificado
                </button>
                {d.phase !== 'RECEIVED' && (
                  <button
                    disabled={busy}
                    className={secondary}
                    onClick={() =>
                      confirm('¿Verificó que la referencia no existe ni está en proceso en destino?') &&
                      act('reconcile', { reason: proof.reason, absent: true })
                    }
                  >
                    Habilitar reintento tras verificar ausencia
                  </button>
                )}
              </fieldset>
            )}
            <details>
              <summary className="cursor-pointer font-semibold">Historial de operaciones</summary>
              {d.events.map((e: any, i: number) => (
                <p className="break-words py-2 text-xs" key={i}>
                  {new Date(e.createdAt).toLocaleString('es-CO')} · Usuario {e.userId} · {e.detail}
                </p>
              ))}
            </details>
            <footer className="flex flex-wrap justify-end gap-2">
              <button disabled={busy} className={secondary} onClick={close}>
                {edit ? 'Dejar pendiente' : 'Cerrar'}
              </button>
              {edit && manage && (
                <>
                  <button
                    disabled={busy}
                    className={secondary}
                    onClick={() =>
                      confirm('¿Reemplazar las correcciones por la plantilla actual?') && act('refresh')
                    }
                  >
                    Aplicar plantilla
                  </button>
                  <button disabled={busy} className={secondary} onClick={() => act('save', { lines })}>
                    Validar y guardar
                  </button>
                </>
              )}
              {edit && canSend && (
                <button className={primary} disabled={busy || !view.enabled} onClick={send}>
                  <Send size={16} />
                  {d.phase === 'ERROR' ? 'Validar y reenviar' : 'Confirmar y enviar'}
                </button>
              )}
            </footer>
          </section>
        </div>
      )}
    </main>
  )
}
