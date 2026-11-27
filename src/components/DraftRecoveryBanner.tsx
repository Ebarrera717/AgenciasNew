'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FileClock, CheckCircle, RotateCcw, Trash2, Loader2, CloudCheck } from 'lucide-react'
import { format } from 'date-fns'

interface DraftRecoveryBannerProps {
    hasDraft: boolean
    draftUpdatedAt: string | null
    isSavingDraft: boolean
    lastSavedTime: Date | null
    onRestore: () => void
    onDiscard: () => void
}

export default function DraftRecoveryBanner({
    hasDraft,
    draftUpdatedAt,
    isSavingDraft,
    lastSavedTime,
    onRestore,
    onDiscard
}: DraftRecoveryBannerProps) {
    const formattedDraftDate = draftUpdatedAt
        ? (() => {
              try {
                  return format(new Date(draftUpdatedAt), 'dd/MM/yyyy HH:mm:ss')
              } catch {
                  return draftUpdatedAt
              }
          })()
        : null

    return (
        <div className="space-y-2 mb-4">
            {/* Banner de Borrador Detectado */}
            <AnimatePresence>
                {hasDraft && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-sm"
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                                <FileClock className="w-5 h-5" />
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-amber-900 dark:text-amber-200">
                                    Borrador no guardado disponible
                                </h4>
                                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                                    Existe una sesión previa guardada automáticamente el{' '}
                                    <span className="font-semibold">{formattedDraftDate || 'recientemente'}</span>.
                                    ¿Desea restaurar su trabajo o descartarlo?
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onDiscard}
                                className="px-3 h-8 rounded-xl border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                Descartar
                            </button>
                            <button
                                type="button"
                                onClick={onRestore}
                                className="px-4 h-8 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-amber-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Recuperar Borrador
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Indicador discreto de Autosave */}
            <div className="flex items-center justify-end gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500 font-medium pr-1">
                {isSavingDraft ? (
                    <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                        <span>Guardando borrador automático...</span>
                    </>
                ) : lastSavedTime ? (
                    <>
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Borrador guardado automáticamente a las {format(lastSavedTime, 'HH:mm:ss')}</span>
                    </>
                ) : null}
            </div>
        </div>
    )
}
