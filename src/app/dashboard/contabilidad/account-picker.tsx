'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, RefreshCw, Search, X } from 'lucide-react'
import type { CatalogFilter, CatalogItem, CatalogKind } from '@/lib/accounting/posting'

const catalogs = {
  account: { title: 'Plan de cuentas de KOREX', label: 'cuenta', hint: 'Solo auxiliares activos', max: 30 },
  thirdParty: { title: 'Terceros de KOREX', label: 'tercero', hint: 'Solo terceros activos', max: 50 },
  center: { title: 'Centros de costo de KOREX', label: 'centro de costo', hint: 'Solo centros activos', max: 30 },
  document: {
    title: 'Tipos de comprobante de KOREX',
    label: 'tipo de comprobante',
    hint: 'Activos con numeración automática',
    max: 20,
  },
  salesperson: {
    title: 'Vendedores',
    label: 'Vendedor',
    hint: 'Vendedor registrado en Korex Contabilidad.',
    max: 30,
  },
}
async function catalog(kind: CatalogKind, company: number, filter: CatalogFilter, signal: AbortSignal) {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const res = await fetch('/api/accounting', {
    method: 'POST',
    cache: 'no-store',
    signal,
    headers: { 'Content-Type': 'application/json', 'X-User-Id': String(user.id || '') },
    body: JSON.stringify({ action: 'catalog', kind, company, ...filter }),
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.message || 'No se pudo consultar el catálogo de KOREX.')
  return data as { items: CatalogItem[]; more: boolean }
}

// Una sola consulta por grupo de códigos al abrir o modificar una plantilla.
export function useCatalogNames(company: number, codes: string[], kind: CatalogKind = 'account') {
  const key = JSON.stringify([...new Set(codes.map((c) => c.trim()).filter(Boolean))].sort())
  const [result, setResult] = useState<{ company: number; names: Map<string, string> }>()
  useEffect(() => {
    if (!company || key === '[]') {
      setResult(undefined)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const list: string[] = JSON.parse(key)
      const names = new Map<string, string>()
      try {
        for (let i = 0; i < list.length; i += 100) {
          const page = await catalog(kind, company, { codes: list.slice(i, i + 100) }, controller.signal)
          for (const a of page.items) names.set(a.code, a.name)
        }
        if (!controller.signal.aborted) setResult({ company, names })
      } catch {
        if (!controller.signal.aborted) setResult(undefined)
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [company, key, kind])
  return result?.company === company ? result?.names : undefined
}

type Props = {
  kind: CatalogKind
  company: number
  label: string
  value: string
  name?: string
  disabled: boolean
  onChange: (code: string) => void
  onSelectItem?: (item: CatalogItem) => void
}
const btn =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-semibold hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800'

export function CatalogField(props: Props) {
  const [open, setOpen] = useState(false)
  return (
    <div className="min-w-36">
      <div className="mt-1 flex rounded-xl border border-zinc-200 bg-white focus-within:border-blue-500 dark:border-zinc-700 dark:bg-zinc-950">
        <input
          aria-label={props.label}
          value={props.value}
          disabled={props.disabled}
          maxLength={catalogs[props.kind].max}
          autoComplete="off"
          placeholder={props.kind === 'thirdParty' ? 'Documento' : 'Código'}
          onChange={(e) => props.onChange(e.target.value)}
          className="w-full min-w-0 rounded-l-xl bg-transparent px-3 py-2 text-sm font-medium outline-none"
        />
        <button
          type="button"
          disabled={props.disabled}
          title={catalogs[props.kind].title}
          aria-label={'Buscar ' + catalogs[props.kind].label + ' · ' + props.label}
          onClick={() => setOpen(true)}
          className="rounded-r-xl border-l border-zinc-200 bg-blue-50 px-3 text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-blue-950 dark:text-blue-300"
        >
          <Search size={17} />
        </button>
      </div>
      {props.name && (
        <p title={props.name} className="mt-1 max-w-56 truncate text-xs text-zinc-500 dark:text-zinc-400">
          {props.name}
        </p>
      )}
      {open && <CatalogDialog {...props} close={() => setOpen(false)} />}
    </div>
  )
}

function CatalogDialog({ kind, company, label, value, onChange, onSelectItem, close }: Props & { close: () => void }) {
  const meta = catalogs[kind]
  const placeholder =
    kind === 'thirdParty'
      ? 'Buscar por documento, nombre o razón social'
      : kind === 'document'
        ? 'Buscar por código, nombre o prefijo'
        : 'Buscar por código o nombre'
  const dialog = useRef<HTMLDialogElement>(null)
  const [search, setSearch] = useState('')
  const [pages, setPages] = useState([''])
  const [retry, setRetry] = useState(0)
  const [rows, setRows] = useState<CatalogItem[]>([])
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const after = pages[pages.length - 1]
  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  useEffect(() => {
    setBusy(true)
    setRows([])
    setMore(false)
    setError('')
    if (!company) {
      setError('Indique el ID de empresa destino en la plantilla.')
      setBusy(false)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(
      async () => {
        try {
          const page = await catalog(kind, company, { search: search.trim(), after }, controller.signal)
          if (!controller.signal.aborted) {
            setRows(page.items)
            setMore(page.more)
          }
        } catch (e) {
          if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Error al consultar KOREX.')
        } finally {
          if (!controller.signal.aborted) setBusy(false)
        }
      },
      search ? 250 : 0,
    )
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [company, search, after, retry, kind])
  return (
    <dialog
      ref={dialog}
      aria-label={meta.title}
      onCancel={close}
      className="m-auto w-[min(94vw,44rem)] rounded-2xl bg-white text-left text-zinc-900 shadow-xl backdrop:bg-black/50 dark:bg-zinc-900 dark:text-white"
    >
      <div className="flex max-h-[88dvh] flex-col gap-4 p-5">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{meta.title}</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Empresa {company || '—'} · {label} · {meta.hint}
            </p>
          </div>
          <button type="button" className={btn} aria-label="Cerrar catálogo" onClick={close}>
            <X size={17} />
          </button>
        </header>
        <div className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3 focus-within:border-blue-500 dark:border-zinc-700">
          <Search size={18} className="text-zinc-400" />
          <input
            type="search"
            autoFocus
            maxLength={100}
            aria-label={placeholder}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPages([''])
            }}
          />
        </div>
        <div className="min-h-24 overflow-y-auto whitespace-normal" aria-live="polite" key={after + search}>
          {busy ? (
            <p className="p-4 text-sm">Consultando KOREX…</p>
          ) : error ? (
            <div role="alert" className="space-y-2 text-sm text-red-600">
              <p>{error}</p>
              {!!company && (
                <button type="button" className={btn} onClick={() => setRetry(retry + 1)}>
                  <RefreshCw size={15} />
                  Reintentar
                </button>
              )}
            </div>
          ) : !rows.length ? (
            <p className="p-4 text-sm">No hay resultados para esta búsqueda.</p>
          ) : (
            rows.map((a) => (
              <button
                type="button"
                key={a.code}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-blue-50 focus-visible:bg-blue-50 dark:hover:bg-zinc-800 dark:focus-visible:bg-zinc-800"
                onClick={() => {
                  onChange(a.code)
                  if (onSelectItem) onSelectItem(a)
                  close()
                }}
              >
                <span className="max-w-[40%] break-all font-mono text-sm font-bold text-blue-700 dark:text-blue-300">
                  {a.code}
                </span>
                <span className="flex-1 text-sm font-semibold">
                  {a.name}
                  <span className="block text-xs font-normal text-zinc-500 dark:text-zinc-400">
                    {[
                      a.nature === 'DEBIT' ? 'Débito' : a.nature === 'CREDIT' ? 'Crédito' : a.nature,
                      a.documentType,
                      a.prefix && 'Prefijo ' + a.prefix,
                      a.level && 'Nivel ' + a.level,
                      a.requiresThirdParty && 'Exige tercero',
                      a.requiresCostCenter && 'Exige centro de costo',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {value === a.code && <Check className="text-emerald-600" size={18} />}
              </button>
            ))
          )}
        </div>
        <footer className="flex items-center justify-between border-t border-zinc-200 pt-3 text-sm dark:border-zinc-700">
          <button
            type="button"
            className={btn}
            disabled={busy || pages.length === 1}
            onClick={() => setPages(pages.slice(0, -1))}
          >
            <ChevronLeft size={16} />
            Anterior
          </button>
          <span>Página {pages.length}</span>
          <button
            type="button"
            className={btn}
            disabled={busy || !more}
            onClick={() => setPages([...pages, rows[rows.length - 1].code])}
          >
            Siguiente
            <ChevronRight size={16} />
          </button>
        </footer>
      </div>
    </dialog>
  )
}
