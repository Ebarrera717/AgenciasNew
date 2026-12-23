'use client'

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { LayoutDashboard, Users, FileText, ShoppingCart, Settings, LogOut, Search, PlusCircle, PieChart, Receipt, Shield, Compass, Play, Database, BookOpen, FilePlus, Activity, TrendingUp } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { UnsavedChangesProvider, useUnsavedChanges } from '@/context/UnsavedChangesContext'
import SessionRecoveryModal from '@/components/SessionRecoveryModal'
import ScreenHelp from '@/components/ScreenHelp'

interface MenuItemData {
    id: number
    code: string
    name: string
    parent: number | null
    action: string
    activo: boolean
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
    return (
        <UnsavedChangesProvider>
            <AppLayoutContent>{children}</AppLayoutContent>
        </UnsavedChangesProvider>
    )
}

function AppLayoutContent({ children }: { children: React.ReactNode }) {
    const router = useRouter()
    const pathname = usePathname()
    const { confirmNavigation, clearUnsavedState } = useUnsavedChanges()
    const [menuList, setMenuList] = useState<MenuItemData[]>([])
    const [loadingMenu, setLoadingMenu] = useState(true)
    const [isLicenseValid, setIsLicenseValid] = useState<boolean | null>(null)
    const [canUserAccessCommissions, setCanUserAccessCommissions] = useState<boolean>(false)

    useEffect(() => {
        clearUnsavedState()
    }, [pathname, clearUnsavedState])

    const [dbInfo, setDbInfo] = useState<{ isSQLServer: boolean; shortName: string; dbName: string; name: string } | null>(null)

    const checkLicenseStatus = () => {
        fetch('/api/config/license')
            .then((res) => res.json())
            .then((data) => {
                if (data.isExpired || !data.isLicensed || data.status === 'EXPIRED' || data.status === 'UNLICENSED') {
                    setIsLicenseValid(false)
                    router.replace('/licencia-expirada')
                } else {
                    setIsLicenseValid(true)
                }
            })
            .catch(() => {
                // Si falla la consulta, no bloquear si es un error de red temporal
                setIsLicenseValid(true)
            })
    }

    const loadMenuData = () => {
        const headers: Record<string, string> = {}
        try {
            const rawUser = localStorage.getItem('user')
            if (rawUser) {
                const parsed = JSON.parse(rawUser)
                if (parsed?.id) headers['x-user-id'] = String(parsed.id)
            }
        } catch (e) {}
        fetch('/api/menu', { headers })
            .then((res) => {
                if (!res.ok) throw new Error('Failed to load menu')
                return res.json()
            })
            .then((data: MenuItemData[]) => {
                if (Array.isArray(data)) {
                    setMenuList(data)
                }
            })
            .catch((err) => {
                console.error('Error loading menu from DB:', err)
            })
            .finally(() => {
                setLoadingMenu(false)
            })
    }

    const loadDbInfo = () => {
        fetch('/api/config/db-provider')
            .then((res) => res.json())
            .then((data) => setDbInfo(data))
            .catch(() => setDbInfo({ isSQLServer: false, shortName: 'PostgreSQL', dbName: 'Korex_colaereo', name: 'PostgreSQL' }))
    }

    useEffect(() => {
        try {
            const rawUser = localStorage.getItem('user')
            if (rawUser) {
                const parsed = JSON.parse(rawUser)
                if (parsed && parsed.id && Number(parsed.id) > 0) {
                    setCanUserAccessCommissions(Boolean(parsed.canAccessCommissions))
                    document.cookie = `korex_user_id=${encodeURIComponent(String(parsed.id))}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`
                    if (parsed.email) {
                        document.cookie = `korex_user_email=${encodeURIComponent(String(parsed.email))}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`
                    }
                } else {
                    router.replace('/login')
                    return
                }
            } else {
                const match = document.cookie.match(/(?:^|;\s*)korex_user_id=([^;]*)/)
                if (!match || !match[1]) {
                    router.replace('/login')
                    return
                }
            }
        } catch (e) {
            router.replace('/login')
            return
        }
        checkLicenseStatus()
        loadMenuData()
        loadDbInfo()
        window.addEventListener('menuUpdated', loadMenuData)
        return () => {
            window.removeEventListener('menuUpdated', loadMenuData)
        }
    }, [])

    const handleLogout = () => {
        confirmNavigation(() => {
            try {
                localStorage.removeItem('user')
                document.cookie = 'korex_user_id=; path=/; max-age=0; SameSite=Lax'
                document.cookie = 'korex_user_email=; path=/; max-age=0; SameSite=Lax'
            } catch (e) {}
            router.push('/login')
        })
    }

    const defaultMenuItems: MenuItemData[] = [
        { id: 1, code: 'DASHBOARD', name: 'Dashboard', parent: null, action: '/dashboard', activo: true },
        { id: 8, code: 'PRECOTIZACIONES', name: 'Pre-Cotizaciones', parent: null, action: '/dashboard/prequotations', activo: true },
        { id: 2, code: 'COTIZACIONES', name: 'Cotizaciones', parent: null, action: '/dashboard/quotations/history', activo: true },
        { id: 3, code: 'FACTURACION', name: 'Facturación', parent: null, action: '/dashboard/invoices/history', activo: true },
        { id: 10, code: 'COMISIONES', name: 'Comisiones', parent: null, action: '/dashboard/commissions', activo: true },
        { id: 4, code: 'MAESTROS', name: 'Maestros', parent: null, action: '/dashboard/settings', activo: true },
        { id: 5, code: 'REPORTES', name: 'Reportes', parent: null, action: '/dashboard/reports', activo: true },
        { id: 6, code: 'EJECUCIONES', name: 'Ejecuciones', parent: null, action: '/dashboard/executions', activo: true },
        { id: 9, code: 'DIAGNOSTICS', name: 'Trazabilidad y Diagnóstico', parent: null, action: '/dashboard/diagnostics', activo: true },
        { id: 7, code: 'MANUAL', name: 'Manual Operativo', parent: null, action: '/dashboard/manual', activo: true }
    ]


    const itemsToRender = (menuList.length > 0 ? menuList : defaultMenuItems.filter(i => i.code !== 'COMISIONES' || canUserAccessCommissions)).filter(
        item => item.activo === true || (item.activo as any) === 1 || (item.activo as any) === 'true'
    )


    const invoiceIndex = itemsToRender.findIndex(i=>i.action?.includes('/invoices') || i.code==='FACTURACION')
    if(invoiceIndex>=0 && !itemsToRender.some(i=>i.action==='/dashboard/reservas')){
        itemsToRender.splice(invoiceIndex+1,0,{id:-301,code:'RESERVAS',name:'Reservas',parent:null,action:'/dashboard/reservas',activo:true})
    }
    if(invoiceIndex>=0 && !itemsToRender.some(i=>i.action==='/dashboard/contabilidad')){
        itemsToRender.splice(invoiceIndex+2,0,{id:-302,code:'CONTABILIDAD',name:'Contabilidad',parent:null,action:'/dashboard/contabilidad',activo:true})
    }
    const getMenuIcon = (code: string, action: string) => {
        const uCode = (code || '').toUpperCase()
        const uAction = (action || '').toLowerCase()

        if (uCode.includes('PRECOTIZACION') || uAction.includes('prequotations')) return <FilePlus className="w-5 h-5" />
        if (uCode.includes('MANUAL') || uAction.includes('manual')) return <BookOpen className="w-5 h-5" />
        if (uCode.includes('DASHBOARD') || uAction === '/dashboard') return <LayoutDashboard className="w-5 h-5" />
        if (uCode.includes('COTIZACION') || uAction.includes('quotations')) return <FileText className="w-5 h-5" />
        if (uCode.includes('FACTURA') || uAction.includes('invoices')) return <Receipt className="w-5 h-5" />
        if (uCode.includes('COMISION') || uAction.includes('commissions')) return <TrendingUp className="w-5 h-5" />
        if (uCode.includes('MAESTRO') || uCode.includes('SETTING') || uAction.includes('settings')) return <Settings className="w-5 h-5" />
        if (uCode.includes('REPORTE') || uAction.includes('reports')) return <PieChart className="w-5 h-5" />
        if (uCode.includes('EJECUCION') || uAction.includes('executions')) return <Play className="w-5 h-5" />
        if (uCode.includes('DIAGNOSTIC') || uCode.includes('TRAZABILIDAD') || uAction.includes('diagnostics')) return <Activity className="w-5 h-5" />
        if (uCode.includes('USER') || uCode.includes('CLIENT')) return <Users className="w-5 h-5" />
        return <Compass className="w-5 h-5" />
    }

    const isItemActive = (action: string) => {
        if (!action) return false
        if (action === '/dashboard') return pathname === '/dashboard'
        if (action.includes('/quotations')) return pathname.includes('/dashboard/quotations')
        if (action.includes('/invoices')) return pathname.includes('/dashboard/invoices')
        if (action.includes('/commissions')) return pathname.includes('/dashboard/commissions')
        if (action.includes('/settings')) return pathname.includes('/dashboard/settings')
        if (action.includes('/reports')) return pathname.includes('/dashboard/reports')
        if (action.includes('/executions')) return pathname.includes('/dashboard/executions')
        if (action.includes('/diagnostics')) return pathname.includes('/dashboard/diagnostics')
        if (action.includes('/manual')) return pathname.includes('/dashboard/manual')
        return pathname === action
    }

    const handleMenuClick = (e: React.MouseEvent, item: MenuItemData) => {
        const act = item.action ? item.action.trim() : ''
        if (!act) return

        // If action is a Javascript statement/code (e.g. alert(...) or custom JS execution)
        if (act.startsWith('javascript:') || (!act.startsWith('/') && !act.startsWith('http') && !act.startsWith('#'))) {
            e.preventDefault()
            try {
                const cleanCode = act.replace(/^javascript:/i, '')
                new Function(cleanCode)()
            } catch (err) {
                console.error('Error executing menu action script:', err)
            }
            return
        }

        // Standard internal URL route navigation
        if (!act.startsWith('http')) {
            e.preventDefault()
            if (act === pathname) return
            confirmNavigation(() => router.push(act))
        }
    }

    if (pathname === '/dashboard/quotations/print') {
        return (
            <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
                <ScreenHelp />
                {children}
            </div>
        )
    }

    if (isLicenseValid === false) {
        return (
            <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400 text-sm">
                Redirigiendo a la pantalla de renovación de licencia...
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex">
            {/* Sidebar */}
            <aside className="w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 backdrop-blur-md hidden md:flex flex-col sticky top-0 h-screen">
                <div className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-xl">
                            KX
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-bold dark:text-white leading-none">KoreX</span>
                            <span className="text-[10px] text-zinc-400 font-medium">Platform</span>
                        </div>
                    </div>

                    {/* Database Engine Indicator Badge */}
                    <div className={`mb-6 px-3 py-2 rounded-xl border shadow-xs flex items-center gap-2.5 transition-all ${
                        dbInfo?.isSQLServer
                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
                            : 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-400'
                    }`}>
                        <Database className="w-4 h-4 shrink-0" />
                        <div className="flex flex-col min-w-0">
                            <span className="text-[9px] uppercase tracking-wider font-extrabold opacity-75">Motor Activo</span>
                            <span className="text-xs font-black truncate">
                                {dbInfo?.shortName || 'Cargando...'}
                            </span>
                        </div>
                    </div>

                    <nav className="space-y-1">
                        {itemsToRender.map((item) => {
                            const active = isItemActive(item.action)
                            const icon = getMenuIcon(item.code, item.action)
                            const isExternalUrl = item.action.startsWith('http')

                            return (
                                <a
                                    key={item.id || item.code}
                                    href={item.action}
                                    onClick={(e) => handleMenuClick(e, item)}
                                    target={isExternalUrl ? '_blank' : undefined}
                                    rel={isExternalUrl ? 'noopener noreferrer' : undefined}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all cursor-pointer ${active
                                        ? 'bg-blue-600/10 text-blue-600 font-semibold'
                                        : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium'
                                        }`}
                                >
                                    {icon}
                                    <span>{item.name}</span>
                                    {active && (
                                        <motion.div
                                            layoutId="active"
                                            className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600"
                                        />
                                    )}
                                </a>
                            )
                        })}
                    </nav>
                </div>

                <div className="mt-auto p-6 border-t border-zinc-200 dark:border-zinc-800">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-500/5 rounded-xl transition-all font-medium"
                    >
                        <LogOut className="w-5 h-5" />
                        <span>Cerrar Sesión</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <ScreenHelp />
                {children}
            </div>

            {/* Modal Global de Recuperación de Sesión */}
            <SessionRecoveryModal />
        </div>
    )
}

