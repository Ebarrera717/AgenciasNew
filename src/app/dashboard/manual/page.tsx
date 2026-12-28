'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Expand,
  Lightbulb,
  Printer,
  Search,
  X,
} from 'lucide-react'
import type { ManualModule, ManualProcedure } from '@/data/manual/modules'
import { MarkedScreen, annotations, captures, diagrams, imageSource } from './marked-screen'

const sections: Record<string, string> = {
  inicio: 'Primeros pasos',
  prequotations: 'Pre-Cotizaciones',
  quotations: 'Cotizaciones',
  reservas: 'Reservas',
  invoices: 'Facturación',
  contabilidad: 'Contabilidad',
  commissions: 'Comisiones',
  reports: 'Reportes',
  executions: 'Ejecuciones',
  config: 'Configuración',
  diagnostics: 'Trazabilidad y diagnóstico',
  licensing: 'Licencias',
}
const covers: Record<string, string> = {
  ...Object.fromEntries(Object.keys(diagrams).map(code => [code, code])),
  'COT-01': 'quotations-history',
  'COT-02': 'quotations-new',
  'FAC-01': 'invoices-new',
  'FAC-02': 'invoices-history',
  'FAC-03': 'reservas',
  'CON-03': 'plantilla',
  'LIC-02': 'settings',
  'CON-02': 'corregir',
}
const screens: Record<string, string> = {
  prequotations: 'prequotations',
  contabilidad: 'contabilidad',
  commissions: 'commissions',
  reports: 'reports',
  executions: 'executions',
  diagnostics: 'diagnostics',
  'quotation-attachments-and-audit': 'quotations-history',
  'invoices-export-protection': 'invoices-history',
}
const cover = (m: ManualModule, p: ManualProcedure) =>
  covers[p.code || ''] || (m.id === 'config' && p.code !== 'MAE-32' ? p.code : screens[m.id])
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const panel = 'rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
const muted = 'text-zinc-600 dark:text-zinc-300'
const heading = (m: ManualModule) => sections[m.id] || m.title
type Topic = { m: ManualModule; p: ManualProcedure }
const btn =
  'inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950'
function Figure({ file, caption }: { file: string; caption: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [full, setFull] = useState(false)
  const [visible, show] = useState(true)
  const points = annotations(file)
  const toggle = points.length > 0 && <button type="button" className={btn + ' print:hidden'} aria-pressed={visible} onClick={()=>show(!visible)}>{visible?'Ocultar marcas':'Mostrar marcas'}</button>
  return (
    <figure className="mt-4 overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-700 print:break-inside-avoid">
      <button
        type="button"
        aria-label={'Ampliar imagen. ' + caption}
        className="block w-full cursor-zoom-in bg-zinc-50"
        onClick={() => {
          setFull(false)
          dialog.current?.showModal()
        }}
      >
        <MarkedScreen file={file} caption={caption} visible={visible} />
      </button>
      <figcaption className={'flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm ' + muted}>
        {caption}
        {toggle}
        <button
          className={btn + ' print:hidden'}
          onClick={() => {
            setFull(false)
            dialog.current?.showModal()
          }}
        >
          <Expand size={16} />
          Ampliar
        </button>
      </figcaption>
      {visible && <ol className="grid gap-2 px-4 pb-4 sm:grid-cols-2">{points.map((point,i)=><li key={i} className="flex items-start gap-2 text-sm"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-rose-700 text-xs font-bold text-white">{i+1}</span>{point[4]}</li>)}</ol>}
      <dialog
        ref={dialog}
        aria-label={caption}
        className="fixed inset-0 m-auto max-h-[94dvh] max-w-[96vw] rounded-xl bg-white text-zinc-900 backdrop:bg-black/70 print:hidden"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="sticky top-0 flex items-center justify-between gap-2 bg-white px-4 py-2 text-sm">
          <span>{caption}</span>
          {toggle}
          <button className={btn} onClick={() => dialog.current?.close()} aria-label="Cerrar imagen">
            <X />
          </button>
        </div>
        <div className="max-h-[80dvh] overflow-auto">
          <button
            aria-label={full ? 'Ajustar imagen' : 'Ver a tamaño original'}
            className={full ? 'block cursor-zoom-out' : 'block cursor-zoom-in'}
            onClick={() => setFull(!full)}
          >
            <MarkedScreen file={file} caption={caption} visible={visible} zoom={full?'full':'fit'} />
          </button>
        </div>
      </dialog>
    </figure>
  )
}
export default function ManualInteractivoPage() {
  const [modules, setModules] = useState<ManualModule[]>([])
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [code, setCode] = useState('')
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const change = () => {
      setCode(location.hash.slice(1))
      top.current?.scrollIntoView({ block: 'start' })
    }
    change()
    window.addEventListener('hashchange', change)
    const ctrl = new AbortController()
    let role = ''
    try {
      role = JSON.parse(localStorage.getItem('user') || '{}').role || ''
    } catch {}
    fetch('/api/manual?role=' + encodeURIComponent(role), { signal: ctrl.signal, cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const data = await r.json()
        if (!Array.isArray(data.modules)) throw Error()
        setModules(data.modules)
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setError(true)
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => {
      ctrl.abort()
      window.removeEventListener('hashchange', change)
    }
  }, [])
  const topics = modules.flatMap((m) => m.procedures.map((p) => ({ m, p })))
  const active = topics.find((t) => t.p.code === code)
  const terms = norm(query.trim()).split(/\s+/)
  const results = topics.filter(({ m, p }) => {
    if (filter && m.id !== filter) return false
    if (!query.trim()) return true
    const text = norm(
      [
        heading(m),
        m.title,
        p.name,
        p.code,
        p.summary,
        p.concept,
        p.result,
        ...(p.example || []),
        ...(p.faq || []).flat(),
        ...(p.businessRules || []),
        ...(p.fields || []).map((f) => f.name + ' ' + f.description),
        ...p.steps.map((s) => [s.title, s.description, s.tip].join(' ')),
      ].join(' '),
    )
    return terms.every((w) => text.includes(w))
  })
  function row({ m, p }: Topic) {
    return (
      <a
        key={p.code}
        href={'#' + p.code}
        className="group flex items-center gap-3 px-4 py-4 hover:bg-blue-50 dark:hover:bg-blue-950/40"
      >
        <span className="min-w-0 flex-1">
          <span className="mb-1 block text-xs font-semibold text-blue-700 dark:text-blue-300">
            {heading(m)} · {p.code}
          </span>
          <span className="block font-semibold">{p.name}</span>
          <span className={'mt-1 block text-sm ' + muted}>
            {p.steps.length === 1 ? '1 paso' : p.steps.length + ' pasos'}{cover(m, p) ? ' · Con imágenes' : ''}
          </span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-zinc-400 group-hover:text-blue-600" />
      </a>
    )
  }
  const reset = () => {
    setFilter('')
    setQuery('')
  }
  const featured = ['PRE-01', 'COT-02', 'FAC-03', 'FAC-01', 'CON-01', 'CON-02'].flatMap((c) =>
    topics.filter((t) => t.p.code === c),
  )
  const browsing = !query.trim() && !filter
  return (
    <div
      ref={top}
      className="manual-page mx-auto max-w-[1440px] space-y-6 px-4 py-6 text-zinc-900 sm:p-8 dark:text-zinc-100"
    >
      <style>
        {
          '@media print {body:has(.manual-page) aside,body:has(.manual-page) nav{display:none!important} body:has(.manual-page) *:has(.manual-page){height:auto!important;overflow:visible!important;display:block!important} .manual-page{padding:0;color:black} .manual-page img{max-height:300px}}'
        }
      </style>
      {loading ? (
        <p role="status">Cargando el manual…</p>
      ) : error ? (
        <div role="alert">
          No se pudo cargar el manual.{' '}
          <button onClick={() => location.reload()} className={btn}>
            Reintentar
          </button>
        </div>
      ) : active ? (
        <Article
          key={code}
          topic={active}
          related={topics.filter((t) => t.m === active.m && t.p !== active.p)}
          row={row}
        />
      ) : (
        <>
          <header className="rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 p-6 text-white sm:p-9">
            <div className="flex items-center gap-2 text-sm font-bold text-blue-100">
              <BookOpen size={20} />
              Manual Operativo · KOREX
            </div>
            <h1 className="mb-5 mt-3 text-3xl font-bold tracking-tight sm:text-4xl">¿Qué necesitas hacer?</h1>
            <div className="flex max-w-3xl items-center gap-3 rounded-xl bg-white px-4 text-zinc-900 shadow-md">
              <Search className="shrink-0 text-blue-600" size={21} />
              <input
                type="search"
                aria-label="Buscar en el manual"
                className="h-14 min-w-0 flex-1 bg-transparent outline-none placeholder:text-zinc-500"
                placeholder="Buscar una tarea, un botón o un código…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setFilter('')
                }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-blue-100">
              Prueba con{' '}
              {['pasajeros', 'IVA', 'comprobante'].map((w) => (
                <button
                  key={w}
                  className="font-semibold underline underline-offset-4"
                  onClick={() => {
                    setQuery(w)
                    setFilter('')
                  }}
                >
                  {w}
                </button>
              ))}
            </div>
          </header>
          {code && <p role="alert">Esta guía no está disponible. Busca otra tarea en el índice.</p>}
          <div className="grid items-start gap-6 xl:grid-cols-[255px_minmax(0,1fr)]">
            <nav aria-label="Índice de módulos" className={panel + ' p-3'}>
              <h2 className="px-3 py-2 font-bold">Índice por módulo</h2>
              <select
                aria-label="Filtrar por módulo"
                value={filter}
                onChange={(e) => {
                  setQuery('')
                  setFilter(e.target.value)
                }}
                className="w-full rounded-xl border bg-transparent p-3 xl:hidden"
              >
                <option value="">Todas las guías</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {heading(m)}
                  </option>
                ))}
              </select>
              <div className="hidden xl:block">
                {[
                  { id: '', title: 'Todas las guías', procedures: topics },
                  ...modules.filter((m) => sections[m.id]),
                ].map((m) => (
                  <button
                    key={m.id}
                    className={
                      'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm ' +
                      (m.id === filter
                        ? 'bg-blue-50 font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-200'
                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800')
                    }
                    onClick={() => {
                      setQuery('')
                      setFilter(m.id)
                    }}
                  >
                    {sections[m.id] || m.title}
                    <span className="text-xs opacity-75">{m.procedures.length}</span>
                  </button>
                ))}
                <details className="mt-2 border-t border-zinc-200 pt-3 text-sm dark:border-zinc-700">
                  <summary className="cursor-pointer px-3 font-bold">Referencia avanzada</summary>
                  {modules
                    .filter((m) => !sections[m.id])
                    .map((m) => (
                      <button
                        key={m.id}
                        className={btn + ' w-full text-left'}
                        onClick={() => {
                          setQuery('')
                          setFilter(m.id)
                        }}
                      >
                        {m.title}
                      </button>
                    ))}
                </details>
              </div>
            </nav>
            <section className="min-w-0">
              {browsing && featured.length > 0 && (
                <>
                  <h2 className="mb-4 text-xl font-bold">Guías para empezar</h2>
                  <div className="mb-8 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                    {featured.map(({ m, p }) => (
                      <a
                        key={p.code}
                        className={
                          panel + ' group overflow-hidden transition hover:border-blue-400 hover:shadow-md'
                        }
                        href={'#' + p.code}
                      >
                        <div className="h-32 overflow-hidden border-b border-zinc-200 bg-zinc-50">
                          <img
                            src={imageSource(cover(m, p))}
                            className="h-full w-full object-cover object-top"
                            alt=""
                          />
                        </div>
                        <div className="p-4">
                          <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
                            {heading(m)} · {p.steps.length} pasos
                          </p>
                          <h3 className="mt-2 flex justify-between gap-2 font-bold">
                            {p.name}
                            <ArrowRight className="shrink-0 text-blue-600" size={18} />
                          </h3>
                        </div>
                      </a>
                    ))}
                  </div>
                </>
              )}
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 aria-live="polite" className="text-xl font-bold">
                  {browsing
                    ? 'Todas las guías'
                    : filter
                      ? heading(modules.find((m) => m.id === filter)!)
                      : 'Resultados'}{' '}
                  ({results.length})
                </h2>
                {!browsing && (
                  <button onClick={reset} className={btn}>
                    Ver todas
                  </button>
                )}
              </div>
              {results.length ? (
                <div className={panel + ' divide-y divide-zinc-100 dark:divide-zinc-800'}>{results.map(row)}</div>
              ) : (
                <p className={panel + ' p-6'}>
                  No hay coincidencias. Prueba con el nombre del botón o del módulo.
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
function Article({
  topic: { m, p },
  related,
  row,
}: {
  topic: Topic
  related: Topic[]
  row: (t: Topic) => React.ReactNode
}) {
  const [done, mark] = useState<number[]>([])
  const file = cover(m, p)
  const capture = captures[p.code || '']
  const route = heading(m)
  const tab = (
    {
      'MAE-01': 'Usuarios',
      'MAE-02': 'Sucursales',
      'MAE-03': 'Implants',
      'MAE-04': 'Clientes',
      'MAE-05': 'Proveedores',
      'MAE-06': 'Prestadoras',
      'MAE-07': 'Productos',
      'MAE-08': 'Vendedores',
      'MAE-09': 'Tiqueteadores',
      'MAE-10': 'Cargos e Impuestos',
      'MAE-11': 'Combos',
      'MAE-12': 'Monedas',
      'MAE-13': 'Tarjetas de Crédito',
      'MAE-14': 'Formas de Pago',
      'MAE-15': 'Países',
      'MAE-16': 'Ciudades',
      'MAE-17': 'Aeropuertos',
      'MAE-18': 'Tipos Tiquete',
      'MAE-19': 'Estados Cotiz.',
      'MAE-20': 'Formatos Cotiz.',
      'MAE-21': 'Equivalencias',
      'MAE-22': 'Variables Adic.',
      'MAE-23': 'Parámetros',
      'MAE-24': 'Logs del Sistema',
      'MAE-25': 'Módulos del Sitio',
      'MAE-26': 'Roles y Permisos',
      'MAE-27': 'Resoluciones',
      'MAE-28': 'Consecutivos',
      'MAE-29': 'Parámetros',
      'MAE-30': 'Tarifa Admin',
      'MAE-31': 'Productos Automáticos',
      'MAE-32': 'Clasificaciones Contables',
      'MAE-05B': 'Tipos de Proveedor',
      'MAE-14B': 'Extracción Interfaces',
    } as Record<string, string>
  )[p.code || '']
  const where = tab ? 'Configuración → ' + tab : route
  const steps = p.steps
  useEffect(() => {
    let closed: HTMLDetailsElement[] = []
    const expand = () => {
      closed = Array.from(document.querySelectorAll<HTMLDetailsElement>('.manual-page article details:not([open])'))
      closed.forEach(el => { el.open = true })
    }
    const restore = () => closed.forEach(el => { el.open = false })
    window.addEventListener('beforeprint', expand)
    window.addEventListener('afterprint', restore)
    return () => {
      window.removeEventListener('beforeprint', expand)
      window.removeEventListener('afterprint', restore)
    }
  }, [])
  return (
    <article className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <a href="#" className={btn}>
          <ArrowLeft size={17} /> Volver al manual
        </a>
        <button className={btn} onClick={() => window.print()}>
          <Printer size={17} />
          Imprimir guía
        </button>
      </div>
      <header className={panel + ' p-6'}>
        <p className="text-sm font-bold text-blue-700 dark:text-blue-300">
          {where} · {p.code}
        </p>
        <h1 className="my-3 text-2xl font-bold tracking-tight sm:text-3xl">{p.name}</h1>
        <p className={muted + ' leading-relaxed'}>{p.summary}</p>
        {p.result && (
          <p className="mt-4 text-sm">
            <strong>Antes de empezar. </strong>
            {p.concept}
          </p>
        )}
      </header>
      <section className={panel + ' p-5 sm:p-7'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Paso a paso</h2>
          <div className="flex items-center gap-3 text-sm print:hidden">
            <progress
              aria-label="Avance de lectura"
              value={done.length}
              max={steps.length || 1}
              className="h-2 w-24 accent-blue-600"
            />
            <span aria-live="polite">
              {done.length} de {steps.length}
            </span>
            {!!done.length && (
              <button onClick={() => mark([])} className={btn}>
                Reiniciar
              </button>
            )}
          </div>
        </div>
        {file && (
          <p className={'mt-2 text-xs ' + muted}>
            Las capturas usan datos de ejemplo. Las opciones pueden variar según tus permisos.
          </p>
        )}
        <ol className="divide-y divide-zinc-200 dark:divide-zinc-700">
          {steps.map((step, i) => {
            const picture = step.image || (!i && !steps.some((s) => s.image) ? file : undefined)
            const checked = done.includes(i)
            return (
              <li key={i} className="py-6">
                <div className="flex items-start gap-3">
                  <span
                    className={
                      'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ' +
                      (checked ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white')
                    }
                  >
                    {checked ? <CheckCircle2 size={20} /> : i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="pt-1 text-lg font-bold">{step.title}</h3>
                    <p className={'mt-2 whitespace-pre-line break-words leading-7 ' + muted}>{step.description}</p>
                    {step.codeSnippet && (
                      <pre className="mt-3 whitespace-pre-wrap break-all rounded-lg bg-zinc-100 p-3 text-sm dark:bg-zinc-800">
                        {step.codeSnippet}
                      </pre>
                    )}
                    {step.tip && (
                      <div className="mt-4 flex gap-3 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                        <Lightbulb className="shrink-0" size={18} />
                        {step.tip}
                      </div>
                    )}
                  </div>
                </div>
                {capture?.step === i + 1 && (
                  <Figure file={'app-' + p.code} caption={capture.caption} />
                )}
                {picture && <Figure file={picture} caption={step.caption || (diagrams[picture] ? 'Esquema del procedimiento · ' + p.name : 'Vista de ' + where + '.')} />}
                <label
                  className={
                    'mt-4 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold print:hidden ' +
                    (checked ? 'text-emerald-700 dark:text-emerald-300' : muted)
                  }
                >
                  <input
                    type="checkbox"
                    className="size-4 accent-blue-600"
                    checked={checked}
                    onChange={() => mark(checked ? done.filter((n) => n !== i) : [...done, i])}
                  />
                  Paso completado
                </label>
              </li>
            )
          })}
        </ol>
        {p.result && (
          <div className="rounded-xl bg-emerald-50 p-5 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
            <h2 className="mb-2 flex items-center gap-2 font-bold">
              <CheckCircle2 size={19} />
              Resultado esperado
            </h2>
            {p.result}
          </div>
        )}
      </section>
      {p.example && <section className={panel+' p-5 sm:p-7'}>
        <h2 className="mb-4 text-xl font-bold">Ejemplo completo</h2>
        <dl className="space-y-4">{p.example.map((value,i)=><div key={i} className="grid gap-1 sm:grid-cols-[145px_1fr]">
          <dt className="font-bold text-blue-700 dark:text-blue-300">{['Situación','Qué hacer','Cómo verificar'][i]}</dt><dd className="leading-6">{value}</dd>
        </div>)}</dl>
      </section>}
      {!!p.faq?.length && <section className={panel+' p-5 sm:p-7'}>
        <h2 className="mb-2 text-xl font-bold">Preguntas frecuentes</h2>
        {p.faq.map(([question,answer])=><details key={question} className="border-b border-zinc-200 py-3 last:border-0 dark:border-zinc-700">
          <summary className="cursor-pointer font-semibold">{question}</summary>
          <p className={'mt-2 leading-6 '+muted}>{answer}</p>
        </details>)}
      </section>}
      {!p.result && (
        <details className={panel + ' p-5'}>
          <summary className="cursor-pointer font-bold">¿Para qué sirve?</summary>
          <p className={'mt-3 leading-7 ' + muted}>{p.concept}</p>
        </details>
      )}
      {!!p.fields?.length && (
        <details className={panel + ' p-5'}>
          <summary className="cursor-pointer font-bold">Campos y botones ({p.fields.length})</summary>
          <dl className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-700">
            {p.fields.map((f, n) => (
              <div key={n} className="grid gap-2 py-4 sm:grid-cols-[30%_1fr]">
                <dt className="font-semibold">
                  {f.name}
                  <span className={'block text-xs font-normal ' + muted}>{f.type}</span>
                </dt>
                <dd className={muted}>{f.description}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {!!p.businessRules?.length && (
        <details className={panel + ' p-5'}>
          <summary className="cursor-pointer font-bold">Reglas y recomendaciones</summary>
          <ul className={'mt-3 list-disc space-y-2 pl-5 ' + muted}>
            {p.businessRules.map((r, n) => (
              <li key={n}>{r}</li>
            ))}
          </ul>
        </details>
      )}
      {!!related.length && (
        <section className="space-y-3 print:hidden">
          <h2 className="text-lg font-bold">Más guías de {route}</h2>
          <div className={panel + ' divide-y divide-zinc-100 dark:divide-zinc-800'}>{related.map(row)}</div>
        </section>
      )}
      <a href="#" className={btn + ' print:hidden'}>
        <ArrowLeft size={17} />
        Volver al manual
      </a>
    </article>
  )
}
