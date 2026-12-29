'use client'

import React, { useEffect, useState } from 'react'
import { ExternalLink, Link2 } from 'lucide-react'

interface Props {
  entity: 'clientes' | 'proveedores' | 'vendedores'
}

export function KorexMasterRedirectBanner({ entity }: Props) {
  const [baseUrl, setBaseUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const pRes = await fetch('/api/config/parameters')
        if (!pRes.ok) return
        const pJson = await pRes.json()
        const params: any[] = Array.isArray(pJson) ? pJson : (pJson?.data || [])
        const sysParam = params.find((p) => String(p?.code || '').toUpperCase() === 'SISTEMA_CONTABLE')
        if (String(sysParam?.value || '').trim().toUpperCase() !== 'KOREX_CONTABILIDAD') return

        const u = JSON.parse(localStorage.getItem('user') || '{}')
        const headers: Record<string, string> = {}
        if (u?.id) headers['x-user-id'] = String(u.id)
        const aRes = await fetch('/api/accounting', { headers })
        if (!aRes.ok) return
        const aJson = await aRes.json()
        const rawUrl = aJson?.connectionStatus?.url || ''
        if (rawUrl && active) {
          const parsed = new URL(rawUrl)
          setBaseUrl(`${parsed.protocol}//${parsed.host}`)
        }
      } catch {}
    })()
    return () => {
      active = false
    }
  }, [])

  if (!baseUrl) return null

  const path = entity === 'vendedores' ? '/dashboard/salespeople' : '/dashboard/third-parties'
  const label =
    entity === 'vendedores'
      ? 'Vendedores'
      : entity === 'proveedores'
        ? 'Proveedores'
        : 'Clientes'
  const href = `${baseUrl}${path}`

  return (
    <div className="mb-5 p-4 rounded-2xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/80 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
          <Link2 className="w-4 h-4" />
        </div>
        <div>
          <p className="text-sm font-bold text-blue-900 dark:text-blue-100">
            Fuente única activa: Korex Contabilidad ({label})
          </p>
          <p className="text-xs text-blue-700/90 dark:text-blue-300/90">
            Con la interfase contable activa, los <strong>{label.toLowerCase()}</strong>, días de plazo, vendedor asignado y cuentas se administran únicamente en Korex Contabilidad para no duplicar información.
          </p>
        </div>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all shrink-0"
      >
        Administrar en Korex Contabilidad <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  )
}
