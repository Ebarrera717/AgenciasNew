'use client'

import React, { useEffect, useState } from 'react'
import type { CatalogItem, CatalogKind } from '@/lib/accounting/posting'
import { CatalogField, useCatalogNames } from '@/app/dashboard/contabilidad/account-picker'

type AccountingCatalogContext = {
    enabled: boolean
    system: string
    company: number
}

let cachedContext: AccountingCatalogContext | null = null
let inflightPromise: Promise<AccountingCatalogContext> | null = null

async function fetchAccountingContext(): Promise<AccountingCatalogContext> {
    if (cachedContext) return cachedContext
    if (inflightPromise) return inflightPromise
    inflightPromise = (async () => {
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}')
            const res = await fetch('/api/accounting', {
                method: 'POST',
                cache: 'no-store',
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Id': String(user?.id || ''),
                },
                body: JSON.stringify({ action: 'context' }),
            })
            if (!res.ok) return { enabled: false, system: 'NINGUNA', company: 0 }
            const data = (await res.json()) as AccountingCatalogContext
            cachedContext = {
                enabled: Boolean(data?.enabled && data?.company > 0),
                system: String(data?.system || 'NINGUNA'),
                company: Number(data?.company) || 0,
            }
            return cachedContext
        } catch {
            return { enabled: false, system: 'NINGUNA', company: 0 }
        } finally {
            inflightPromise = null
        }
    })()
    return inflightPromise
}

export function useAccountingCatalogContext() {
    const [ctx, setCtx] = useState<AccountingCatalogContext>(
        cachedContext || { enabled: false, system: 'NINGUNA', company: 0 }
    )

    useEffect(() => {
        let active = true
        fetchAccountingContext().then((result) => {
            if (active) setCtx(result)
        })
        return () => {
            active = false
        }
    }, [])

    return ctx
}

export function invalidateAccountingCatalogContext() {
    cachedContext = null
}

type AccountingCatalogInputProps = {
    kind: CatalogKind
    label: string
    value: string
    onChange: (value: string) => void
    onSelectItem?: (item: CatalogItem) => void
    placeholder?: string
    disabled?: boolean
}

/**
 * Campo contable universal (cuenta, centro de costo, tercero o tipo de comprobante).
 * Si la interfase contable está habilitada para KOREX Contabilidad y tiene empresa configurada,
 * muestra la lupa conectada en vivo al catálogo remoto de KOREX Contabilidad y resuelve el nombre.
 * En caso contrario, funciona como campo de texto estándar.
 */
export function AccountingCatalogInput({
    kind,
    label,
    value,
    onChange,
    onSelectItem,
    placeholder,
    disabled = false,
}: AccountingCatalogInputProps) {
    const ctx = useAccountingCatalogContext()
    const names = useCatalogNames(ctx.enabled ? ctx.company : 0, value ? [value] : [], kind)
    const resolvedName = value ? names?.get(value.trim()) : undefined

    return (
        <div className="space-y-1.5 group flex flex-col justify-end">
            <label className="text-[11px] font-black text-zinc-400 uppercase tracking-wider pl-1 flex flex-wrap items-center justify-between gap-1 leading-tight">
                <span>{label}</span>
                {ctx.enabled && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300 tracking-normal normal-case shrink-0">
                        KOREX
                    </span>
                )}
            </label>
            {ctx.enabled ? (
                <CatalogField
                    kind={kind}
                    company={ctx.company}
                    label={label}
                    value={value || ''}
                    name={resolvedName}
                    disabled={disabled}
                    onChange={onChange}
                    onSelectItem={onSelectItem}
                />
            ) : (
                <input
                    type="text"
                    value={value || ''}
                    disabled={disabled}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className="w-full h-12 px-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none dark:text-white transition-all"
                />
            )}
        </div>
    )
}
