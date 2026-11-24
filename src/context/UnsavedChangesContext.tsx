'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { UnsavedChangesModal } from '@/components/UnsavedChangesModal'

type SaveHandler = () => Promise<boolean>
type DiscardHandler = () => void

interface UnsavedChangesContextValue {
    isDirty: boolean
    setDirty: (dirty: boolean) => void
    registerHandlers: (handlers: { onSave?: SaveHandler | null; onDiscard?: DiscardHandler | null }) => void
    clearUnsavedState: () => void
    confirmNavigation: (action: () => void) => void
}

const UnsavedChangesContext = createContext<UnsavedChangesContextValue>({
    isDirty: false,
    setDirty: () => {},
    registerHandlers: () => {},
    clearUnsavedState: () => {},
    confirmNavigation: (action) => action()
})

/**
 * Regla global de Korex: bloquea el envío implícito de formularios al presionar Enter
 * en inputs, buscadores o selectores. La única acción que autoriza persistir es el botón Guardar.
 */
export function preventImplicitFormSubmit(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== 'Enter') return
    const target = e.target as HTMLElement | null
    if (!target) return
    const tag = target.tagName.toUpperCase()
    if (tag === 'TEXTAREA') return
    if (tag === 'BUTTON' && (target as HTMLButtonElement).type === 'submit') return
    e.preventDefault()
}

export function UnsavedChangesProvider({ children }: { children: React.ReactNode }) {
    const [isDirty, setIsDirtyState] = useState(false)
    const [modalOpen, setModalOpen] = useState(false)
    const [saving, setSaving] = useState(false)
    const [hasSaveHandler, setHasSaveHandler] = useState(false)

    const isDirtyRef = useRef(false)
    const saveHandlerRef = useRef<SaveHandler | null>(null)
    const discardHandlerRef = useRef<DiscardHandler | null>(null)
    const pendingActionRef = useRef<(() => void) | null>(null)

    const setDirty = useCallback((dirty: boolean) => {
        isDirtyRef.current = dirty
        setIsDirtyState(dirty)
    }, [])

    const registerHandlers = useCallback((handlers: { onSave?: SaveHandler | null; onDiscard?: DiscardHandler | null }) => {
        if ('onSave' in handlers) {
            saveHandlerRef.current = handlers.onSave ?? null
            setHasSaveHandler(Boolean(handlers.onSave))
        }
        if ('onDiscard' in handlers) {
            discardHandlerRef.current = handlers.onDiscard ?? null
        }
    }, [])

    const clearUnsavedState = useCallback(() => {
        isDirtyRef.current = false
        setIsDirtyState(false)
        saveHandlerRef.current = null
        discardHandlerRef.current = null
        pendingActionRef.current = null
        setHasSaveHandler(false)
        setModalOpen(false)
        setSaving(false)
    }, [])

    const confirmNavigation = useCallback((action: () => void) => {
        if (!isDirtyRef.current) {
            action()
            return
        }
        pendingActionRef.current = action
        setModalOpen(true)
    }, [])

    // Proteger cierre de pestaña o recarga del navegador cuando haya cambios pendientes
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isDirtyRef.current) return
            e.preventDefault()
            e.returnValue = ''
        }
        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
    }, [])

    const handleSaveAndContinue = async () => {
        const saveFn = saveHandlerRef.current
        const nextAction = pendingActionRef.current
        if (!saveFn) {
            setModalOpen(false)
            return
        }
        setSaving(true)
        try {
            const ok = await saveFn()
            if (ok) {
                isDirtyRef.current = false
                setIsDirtyState(false)
                setModalOpen(false)
                pendingActionRef.current = null
                if (nextAction) nextAction()
            } else {
                // Si el guardado falló (ej. validación), permanecer en el formulario
                setModalOpen(false)
                pendingActionRef.current = null
            }
        } catch {
            setModalOpen(false)
            pendingActionRef.current = null
        } finally {
            setSaving(false)
        }
    }

    const handleDiscardAndContinue = () => {
        const discardFn = discardHandlerRef.current
        const nextAction = pendingActionRef.current
        if (discardFn) {
            try {
                discardFn()
            } catch (err) {
                console.error('Error discarding changes:', err)
            }
        }
        isDirtyRef.current = false
        setIsDirtyState(false)
        setModalOpen(false)
        pendingActionRef.current = null
        if (nextAction) nextAction()
    }

    const handleCancel = () => {
        setModalOpen(false)
        pendingActionRef.current = null
    }

    return (
        <UnsavedChangesContext.Provider
            value={{
                isDirty,
                setDirty,
                registerHandlers,
                clearUnsavedState,
                confirmNavigation
            }}
        >
            {children}
            <UnsavedChangesModal
                isOpen={modalOpen}
                saving={saving}
                canSave={hasSaveHandler}
                onSave={handleSaveAndContinue}
                onDiscard={handleDiscardAndContinue}
                onCancel={handleCancel}
            />
        </UnsavedChangesContext.Provider>
    )
}

export function useUnsavedChanges() {
    return useContext(UnsavedChangesContext)
}
