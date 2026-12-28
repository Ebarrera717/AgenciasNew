'use client'

import React from 'react'

type PreviewLine = {
    key: string
    label: string
    account: string
    thirdParty: string
    center: string
    debit: number
    credit: number
    accountSource?: 'CARGO_IMPUESTO' | 'PRODUCTO' | 'REGLA' | 'PLANTILLA' | 'CLIENTE' | 'CORRECCION'
}

export type AccountingVoucherPreviewData = {
    enabled: boolean
    mode?: string
    balanced: boolean
    totalDebit: number
    totalCredit: number
    voucher: {
        reference: string
        date: string
        number: string
        company: number
        document: string
        amount: number
        lines: PreviewLine[]
        errors: string[]
    }
}

const SOURCE_BADGE: Record<string, { label: string; cls: string }> = {
    CARGO_IMPUESTO: {
        label: 'Cargo/Imp.',
        cls: 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/40 dark:text-violet-300 dark:border-violet-700',
    },
    CLIENTE: {
        label: 'Cliente',
        cls: 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-700',
    },
    PRODUCTO: {
        label: 'Producto',
        cls: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-700',
    },
    REGLA: {
        label: 'Regla',
        cls: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700',
    },
    PLANTILLA: {
        label: 'Plantilla',
        cls: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    },
}

const money = (n: number) =>
    Number(n || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function AccountingVoucherPreviewModal({
    open,
    data,
    saving,
    onCancel,
    onConfirm,
}: {
    open: boolean
    data: AccountingVoucherPreviewData | null
    saving: boolean
    onCancel: () => void
    onConfirm: () => void
}) {
    if (!open || !data) return null

    const { voucher, balanced, totalDebit, totalCredit } = data
    const hasErrors = Array.isArray(voucher.errors) && voucher.errors.length > 0
    const canConfirm = !hasErrors && balanced && !saving

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                <div className="px-6 py-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-black text-zinc-900 dark:text-white">
                            Validación previa de comprobante contable
                        </h2>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            Parámetro <code className="font-mono">VALIDAR_COMPROBANTE_ANTES_FACTURAR</code> activo · Empresa {voucher.company || '-'} · Doc. {voucher.document || '-'} · Fecha {voucher.date}
                        </p>
                    </div>
                    <span
                        className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${
                            hasErrors || !balanced
                                ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800'
                        }`}
                    >
                        {hasErrors ? 'Con errores' : balanced ? 'Cuadrado' : 'Descuadrado'}
                    </span>
                </div>

                <div className="p-6 overflow-y-auto space-y-5 flex-1">
                    {hasErrors && (
                        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 space-y-1.5">
                            <p className="text-xs font-black uppercase tracking-wider text-red-700 dark:text-red-300">
                                Errores de validación ({voucher.errors.length})
                            </p>
                            <ul className="list-disc pl-5 text-sm text-red-700 dark:text-red-200 space-y-1">
                                {voucher.errors.map((err, idx) => (
                                    <li key={idx}>{err}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-zinc-50 dark:bg-zinc-800/70 text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                <tr>
                                    <th className="text-left px-4 py-3 font-black">Concepto / Línea</th>
                                    <th className="text-left px-4 py-3 font-black">Cuenta</th>
                                    <th className="text-left px-4 py-3 font-black">Origen</th>
                                    <th className="text-left px-4 py-3 font-black">Tercero</th>
                                    <th className="text-left px-4 py-3 font-black">C. Costo</th>
                                    <th className="text-right px-4 py-3 font-black">Débito</th>
                                    <th className="text-right px-4 py-3 font-black">Crédito</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {voucher.lines.map((line) => {
                                    const badge = line.accountSource ? SOURCE_BADGE[line.accountSource] : null
                                    return (
                                        <tr key={line.key} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
                                            <td className="px-4 py-3 text-zinc-800 dark:text-zinc-100 font-medium">
                                                {line.label}
                                            </td>
                                            <td className="px-4 py-3 font-mono font-bold text-zinc-900 dark:text-white">
                                                {line.account || <span className="text-red-500">SIN CUENTA</span>}
                                            </td>
                                            <td className="px-4 py-3">
                                                {badge && (
                                                    <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full border ${badge.cls}`}>
                                                        {badge.label}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                                                {line.thirdParty || '-'}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                                                {line.center || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900 dark:text-white">
                                                {line.debit > 0 ? money(line.debit) : '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-semibold text-zinc-900 dark:text-white">
                                                {line.credit > 0 ? money(line.credit) : '-'}
                                            </td>
                                        </tr>
                                    )
                                })}
                                {voucher.lines.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-8 text-center text-zinc-400">
                                            No se generaron líneas contables para este borrador.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                            <tfoot className="bg-zinc-50 dark:bg-zinc-800/70 font-black">
                                <tr>
                                    <td colSpan={5} className="px-4 py-3 text-right text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-300">
                                        Totales del comprobante
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-zinc-900 dark:text-white">
                                        {money(totalDebit)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono text-zinc-900 dark:text-white">
                                        {money(totalCredit)}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-3 bg-zinc-50/70 dark:bg-zinc-900">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={saving}
                        className="px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-bold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                    >
                        Volver a editar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={!canConfirm}
                        className={`px-6 py-2.5 rounded-xl text-sm font-black transition ${
                            canConfirm
                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20 cursor-pointer'
                                : 'bg-zinc-300 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400 cursor-not-allowed'
                        }`}
                    >
                        {saving ? 'Generando factura...' : 'Confirmar y Generar Factura'}
                    </button>
                </div>
            </div>
        </div>
    )
}
