'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shield, KeyRound, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'

export default function SessionRecoveryModal() {
    const [isOpen, setIsOpen] = useState(false)
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    useEffect(() => {
        // Interceptor global de fetch para detectar 401 y abrir recuperación de sesión sin recargar
        const originalFetch = window.fetch
        window.fetch = async (...args) => {
            const response = await originalFetch(...args)
            if (response.status === 401) {
                // Clonar para leer si es error de usuario no identificado
                try {
                    const clone = response.clone()
                    const data = await clone.json()
                    if (data?.message?.includes('inicie sesión') || data?.message?.includes('usuario') || data?.statusCode === 401) {
                        window.dispatchEvent(new CustomEvent('korex:session-expired'))
                    }
                } catch {
                    window.dispatchEvent(new CustomEvent('korex:session-expired'))
                }
            }
            return response
        }

        const handleSessionExpired = () => {
            try {
                const storedUser = JSON.parse(localStorage.getItem('user') || '{}')
                if (storedUser?.email) {
                    setEmail(storedUser.email)
                }
            } catch {}
            setErrorMessage('')
            setSuccessMessage('')
            setIsOpen(true)
        }

        window.addEventListener('korex:session-expired', handleSessionExpired)

        return () => {
            window.removeEventListener('korex:session-expired', handleSessionExpired)
            window.fetch = originalFetch
        }
    }, [])

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setErrorMessage('')
        setSuccessMessage('')

        if (!email.trim() || !password) {
            setErrorMessage('Por favor ingrese usuario y contraseña.')
            return
        }

        try {
            setLoading(true)
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), password })
            })

            const data = await res.json()

            if (!res.ok) {
                setErrorMessage(data.message || 'Credenciales incorrectas.')
                return
            }

            // Actualizar usuario en localStorage y cookies
            if (data.user) {
                localStorage.setItem('user', JSON.stringify(data.user))
                document.cookie = `korex_user_id=${data.user.id}; path=/; max-age=2592000; SameSite=Lax`
                if (data.user.email) {
                    document.cookie = `korex_user_email=${encodeURIComponent(data.user.email)}; path=/; max-age=2592000; SameSite=Lax`
                }
            }

            setSuccessMessage('¡Sesión restablecida exitosamente! Continuando con su trabajo...')
            setPassword('')

            setTimeout(() => {
                setIsOpen(false)
                setSuccessMessage('')
                // Notificar que la sesión fue recuperada
                window.dispatchEvent(new CustomEvent('korex:session-recovered', { detail: data.user }))
            }, 800)
        } catch (err: any) {
            setErrorMessage('Error de red al intentar reconectar: ' + (err.message || 'Error de conexión'))
        } finally {
            setLoading(false)
        }
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        className="bg-white dark:bg-zinc-900 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-zinc-200 dark:border-zinc-800 space-y-4"
                    >
                        <div className="flex items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                            <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                <Shield className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-zinc-900 dark:text-white">
                                    Revalidación de Sesión Requerida
                                </h3>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                    Su trabajo se encuentra protegido. Ingrese sus credenciales para continuar exactamente donde quedó.
                                </p>
                            </div>
                        </div>

                        {errorMessage && (
                            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                <span>{errorMessage}</span>
                            </div>
                        )}

                        {successMessage && (
                            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>{successMessage}</span>
                            </div>
                        )}

                        <form onSubmit={handleLogin} className="space-y-3.5">
                            <div>
                                <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 uppercase mb-1">
                                    Correo Electrónico
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="correo@ejemplo.com"
                                    required
                                    className="w-full h-11 px-3.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-zinc-600 dark:text-zinc-300 uppercase mb-1">
                                    Contraseña
                                </label>
                                <div className="relative">
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        required
                                        autoFocus
                                        className="w-full h-11 pl-3.5 pr-10 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs font-semibold text-zinc-800 dark:text-zinc-200 outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    <KeyRound className="w-4 h-4 text-zinc-400 absolute right-3 top-3.5" />
                                </div>
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
                                >
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                                    Reanudar Sesión y Continuar Trabajo
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}
