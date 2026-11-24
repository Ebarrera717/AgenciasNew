'use client'

import React from 'react'
import { AlertTriangle, Save, Trash2, X, Loader2 } from 'lucide-react'

interface UnsavedChangesModalProps {
    isOpen: boolean
    saving: boolean
    canSave: boolean
    onSave: () => void
    onDiscard: () => void
    onCancel: () => void
}

export function UnsavedChangesModal({
    isOpen,
    saving,
    canSave,
    onSave,
    onDiscard,
    onCancel
}: UnsavedChangesModalProps) {
    if (!isOpen) return null

    return (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unsaved-changes-title"
        >
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="px-6 py-5 border-b border-zinc-100 dark:border-zinc-800 flex items-start gap-4 bg-amber-50/60 dark:bg-amber-950/20">
                    <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3
                            id="unsaved-changes-title"
                            className="text-base font-bold text-zinc-900 dark:text-zinc-100"
                        >
                            Cambios sin guardar
                        </h3>
                        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                            Existen cambios que no han sido guardados. Si continúa sin guardar, perderá la información ingresada o modificada. ¿Desea continuar?
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onCancel}
                        aria-label="Cerrar"
                        className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Actions */}
                <div className="px-6 py-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 bg-zinc-50/70 dark:bg-zinc-900/80">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onCancel}
                        className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 font-semibold text-sm transition-colors disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onDiscard}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/50 font-semibold text-sm transition-colors disabled:opacity-50"
                    >
                        <Trash2 className="w-4 h-4" />
                        Descartar cambios
                    </button>
                    {canSave && (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={onSave}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition-colors disabled:opacity-50"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Guardando...
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    Guardar
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
