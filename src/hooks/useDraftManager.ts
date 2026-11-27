'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface UseDraftManagerOptions<T> {
    module: 'quotation' | 'invoice' | 'prequotation' | string
    contextKey: string
    formData: T
    baseUpdatedAt?: string | null
    enabled?: boolean
    isSaving?: boolean
    onDraftDetected?: (draftData: T, updatedAt: string) => void
}

export function useDraftManager<T>({
    module,
    contextKey,
    formData,
    baseUpdatedAt,
    enabled = true,
    isSaving = false,
    onDraftDetected
}: UseDraftManagerOptions<T>) {
    const [draftPending, setDraftPending] = useState<T | null>(null)
    const [draftUpdatedAt, setDraftUpdatedAt] = useState<string | null>(null)
    const [isSavingDraft, setIsSavingDraft] = useState(false)
    const [lastSavedTime, setLastSavedTime] = useState<Date | null>(null)

    const initialCheckDoneRef = useRef(false)
    const timerRef = useRef<NodeJS.Timeout | null>(null)
    const isRestoringRef = useRef(false)

    const localBackupKey = `korex_draft_backup_${module}_${contextKey}`

    // 1. Cargar borrador al inicializar
    useEffect(() => {
        if (!enabled || initialCheckDoneRef.current) return
        initialCheckDoneRef.current = true

        const fetchDraft = async () => {
            try {
                const user = JSON.parse(localStorage.getItem('user') || '{}')
                if (!user?.id) return

                const res = await fetch(`/api/drafts?module=${encodeURIComponent(module)}&contextKey=${encodeURIComponent(contextKey)}`, {
                    headers: { 'X-User-Id': String(user.id) }
                })

                if (res.ok) {
                    const data = await res.json()
                    if (data?.draft?.payload) {
                        setDraftPending(data.draft.payload)
                        setDraftUpdatedAt(data.draft.updatedAt || data.draft.createdAt || null)
                        if (onDraftDetected) {
                            onDraftDetected(data.draft.payload, data.draft.updatedAt || data.draft.createdAt)
                        }
                        return
                    }
                }

                // Fallback a respaldo local si no hay en servidor
                const localBackup = localStorage.getItem(localBackupKey)
                if (localBackup) {
                    try {
                        const parsed = JSON.parse(localBackup)
                        if (parsed && typeof parsed === 'object') {
                            setDraftPending(parsed)
                            setDraftUpdatedAt(new Date().toISOString())
                        }
                    } catch {}
                }
            } catch (err) {
                console.warn('[DraftManager] Error al verificar borradores:', err)
            }
        }

        fetchDraft()
    }, [module, contextKey, enabled, onDraftDetected, localBackupKey])

    // 2. Autosave con debounce cuando formData cambia
    useEffect(() => {
        if (!enabled || isSaving || isRestoringRef.current) return
        if (!formData || typeof formData !== 'object') return

        // Debounce de 3.5 segundos
        if (timerRef.current) clearTimeout(timerRef.current)

        timerRef.current = setTimeout(async () => {
            try {
                const user = JSON.parse(localStorage.getItem('user') || '{}')
                if (!user?.id) return

                // Guardar respaldo local de inmediato
                try {
                    localStorage.setItem(localBackupKey, JSON.stringify(formData))
                } catch {}

                setIsSavingDraft(true)
                const res = await fetch('/api/drafts', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-User-Id': String(user.id)
                    },
                    body: JSON.stringify({
                        module,
                        contextKey,
                        payload: formData,
                        baseUpdatedAt: baseUpdatedAt || null
                    })
                })

                if (res.ok) {
                    setLastSavedTime(new Date())
                }
            } catch (err) {
                console.warn('[DraftManager] Falló guardado automático en servidor, respaldo local preservado:', err)
            } finally {
                setIsSavingDraft(false)
            }
        }, 3500)

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current)
        }
    }, [formData, module, contextKey, enabled, isSaving, baseUpdatedAt, localBackupKey])

    // 3. Restaurar borrador
    const restoreDraft = useCallback((): T | null => {
        if (!draftPending) return null
        isRestoringRef.current = true
        const data = draftPending
        setDraftPending(null)
        setDraftUpdatedAt(null)
        setTimeout(() => {
            isRestoringRef.current = false
        }, 1000)
        return data
    }, [draftPending])

    // 4. Descartar borrador
    const discardDraft = useCallback(async () => {
        setDraftPending(null)
        setDraftUpdatedAt(null)
        try {
            localStorage.removeItem(localBackupKey)
            const user = JSON.parse(localStorage.getItem('user') || '{}')
            if (user?.id) {
                await fetch(`/api/drafts?module=${encodeURIComponent(module)}&contextKey=${encodeURIComponent(contextKey)}`, {
                    method: 'DELETE',
                    headers: { 'X-User-Id': String(user.id) }
                })
            }
        } catch (err) {
            console.warn('[DraftManager] Error al descartar borrador:', err)
        }
    }, [module, contextKey, localBackupKey])

    // 5. Limpiar borrador tras guardado definitivo exitoso
    const clearDraftOnSaved = useCallback(async () => {
        try {
            localStorage.removeItem(localBackupKey)
            const user = JSON.parse(localStorage.getItem('user') || '{}')
            if (user?.id) {
                await fetch(`/api/drafts?module=${encodeURIComponent(module)}&contextKey=${encodeURIComponent(contextKey)}`, {
                    method: 'DELETE',
                    headers: { 'X-User-Id': String(user.id) }
                })
            }
            setDraftPending(null)
            setDraftUpdatedAt(null)
        } catch (err) {
            console.warn('[DraftManager] Error al limpiar borrador tras guardado definitivo:', err)
        }
    }, [module, contextKey, localBackupKey])

    return {
        hasDraft: !!draftPending,
        draftData: draftPending,
        draftUpdatedAt,
        isSavingDraft,
        lastSavedTime,
        restoreDraft,
        discardDraft,
        clearDraftOnSaved
    }
}
