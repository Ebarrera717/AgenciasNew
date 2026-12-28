'use client'

import { useState } from 'react'
import { CheckCircle2, Link2, Loader2, Plug, ShieldCheck, Unplug } from 'lucide-react'
import { invalidateAccountingCatalogContext } from './AccountingCatalogInput'

export type ConnectionStatus = {
    configured: boolean
    origin: 'db' | 'env' | 'none'
    source: string
    url: string
    userId: number
    company: number
}

export default function AccountingPairingCard({
    status,
    canManage,
    onConnected,
}: {
    status?: ConnectionStatus
    canManage: boolean
    onConnected: () => void
}) {
    const [tab, setTab] = useState<'code' | 'manual'>('code')
    const [pairingCode, setPairingCode] = useState('')
    const [url, setUrl] = useState(status?.url || 'http://localhost:3003')
    const [secret, setSecret] = useState('')
    const [userId, setUserId] = useState(String(status?.userId || 1))
    const [company, setCompany] = useState(String(status?.company || 1))
    const [busy, setBusy] = useState(false)
    const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

    if (!canManage) return null

    const callApi = async (body: Record<string, any>) => {
        const user = JSON.parse(localStorage.getItem('user') || '{}')
        const res = await fetch('/api/accounting', {
            method: 'POST',
            cache: 'no-store',
            headers: {
                'Content-Type': 'application/json',
                'X-User-Id': String(user?.id || ''),
            },
            body: JSON.stringify(body),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data?.message || 'No se pudo completar la operación.')
        return data
    }

    const handleConnect = async () => {
        setBusy(true)
        setNotice(null)
        try {
            const payload =
                tab === 'code'
                    ? { action: 'connect', pairingCode: pairingCode.trim() }
                    : {
                          action: 'connect',
                          url: url.trim(),
                          secret: secret.trim(),
                          userId: Number(userId) || 1,
                          company: Number(company) || 0,
                      }
            const res = await callApi(payload)
            invalidateAccountingCatalogContext()
            setPairingCode('')
            setSecret('')
            setNotice({ ok: Boolean(res.ok), text: res.note || 'Conexión guardada en base de datos.' })
            onConnected()
        } catch (err: any) {
            setNotice({ ok: false, text: err?.message || 'Error al conectar con KOREX Contabilidad.' })
        } finally {
            setBusy(false)
        }
    }

    const handleDisconnect = async () => {
        if (!confirm('¿Deseas desconectar el enlace guardado en base de datos?')) return
        setBusy(true)
        setNotice(null)
        try {
            const res = await callApi({ action: 'disconnect' })
            invalidateAccountingCatalogContext()
            setNotice({ ok: true, text: res.note || 'Conexión eliminada.' })
            onConnected()
        } catch (err: any) {
            setNotice({ ok: false, text: err?.message || 'Error al desconectar.' })
        } finally {
            setBusy(false)
        }
    }

    const handleSyncThirdParties = async () => {
        setBusy(true)
        setNotice(null)
        try {
            const res = await callApi({
                action: 'syncThirdParties',
                target: 'both',
                company: Number(company || status?.company || 0) || undefined,
            })
            setNotice({ ok: true, text: res.note || 'Terceros sincronizados correctamente.' })
        } catch (err: any) {
            setNotice({ ok: false, text: err?.message || 'Error al sincronizar terceros.' })
        } finally {
            setBusy(false)
        }
    }

    const originBadge =
        status?.origin === 'db'
            ? { label: 'Conectado desde BD (sin .env)', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' }
            : status?.origin === 'env'
              ? { label: 'Usando .env (respaldo)', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' }
              : { label: 'Sin conectar', cls: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300' }

    return (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold flex items-center gap-2 text-zinc-900 dark:text-white">
                        <Link2 className="w-5 h-5 text-blue-600" />
                        Conexión rápida con KOREX Contabilidad (1 paso · sin editar .env)
                    </h2>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                        Las credenciales se guardan <strong>cifradas en la base de datos</strong> y aplican al instante sin reiniciar el servidor.
                        {status?.url ? (
                            <> · Destino actual: <span className="font-mono text-xs">{status.url}</span> (usuario {status.userId})</>
                        ) : null}
                    </p>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${originBadge.cls}`}>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {originBadge.label}
                </span>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <button
                    type="button"
                    onClick={() => setTab('code')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        tab === 'code'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                >
                    Código de enlace (1 paso)
                </button>
                <button
                    type="button"
                    onClick={() => setTab('manual')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        tab === 'manual'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                >
                    Manual (URL + Token)
                </button>
            </div>

            {tab === 'code' ? (
                <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                        Pega el código generado en KOREX Contabilidad (`KXPAIR:...`)
                    </label>
                    <textarea
                        rows={2}
                        value={pairingCode}
                        onChange={(e) => setPairingCode(e.target.value)}
                        placeholder="KXPAIR:eyJ1cmwiOiJodHRwOi8vbG9jYWxob3N0OjMwMDMiLC..."
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs font-mono text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                    />
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="text-xs font-bold text-zinc-500">
                        URL Korex Contabilidad
                        <input
                            type="text"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="http://localhost:3003"
                            className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                        />
                    </label>
                    <label className="text-xs font-bold text-zinc-500">
                        Token / Secreto compartido
                        <input
                            type="password"
                            value={secret}
                            onChange={(e) => setSecret(e.target.value)}
                            placeholder={status?.origin === 'db' ? '•••••••• (dejar vacío para mantener)' : 'Pegar token'}
                            className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                        />
                    </label>
                    <label className="text-xs font-bold text-zinc-500">
                        ID Usuario integración
                        <input
                            type="number"
                            min={1}
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                            className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                        />
                    </label>
                    <label className="text-xs font-bold text-zinc-500">
                        ID Empresa destino
                        <input
                            type="number"
                            min={1}
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            className="mt-1 block w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-900 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                        />
                    </label>
                </div>
            )}

            {notice && (
                <div
                    className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                        notice.ok
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                    }`}
                >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{notice.text}</span>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    disabled={busy || (tab === 'code' ? !pairingCode.trim() : !url.trim())}
                    onClick={handleConnect}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plug className="w-4 h-4" />}
                    Conectar y Guardar
                </button>
                {status?.configured && (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={handleSyncThirdParties}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        Sincronizar Terceros (Clientes y Proveedores)
                    </button>
                )}
                {status?.origin === 'db' && (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={handleDisconnect}
                        className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-bold text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                        <Unplug className="w-4 h-4" />
                        Desconectar
                    </button>
                )}
            </div>
        </section>
    )
}
