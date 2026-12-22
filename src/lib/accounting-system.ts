export type AccountingSystem = 'NINGUNA' | 'ZEUS' | 'KOREX_CONTABILIDAD'

export const ACCOUNTING_SYSTEM_PARAM_CODE = 'SISTEMA_CONTABLE'

export const ACCOUNTING_SYSTEM_OPTIONS: Array<{ value: AccountingSystem; label: string; description: string }> = [
    {
        value: 'NINGUNA',
        label: 'Sin interfase contable',
        description: 'Korex opera de forma independiente sin exportar documentos a una contabilidad externa.',
    },
    {
        value: 'ZEUS',
        label: 'Zeus ERP',
        description: 'Exportación e interfase hacia la base externa de Zeus ERP.',
    },
    {
        value: 'KOREX_CONTABILIDAD',
        label: 'KOREX Contabilidad',
        description: 'Integración contable con KOREX Contabilidad (bloquea automáticamente rutas de Zeus).',
    },
]

export function normalizeAccountingSystem(raw?: string | null): AccountingSystem {
    const val = String(raw ?? '').trim().toUpperCase()
    if (val === 'ZEUS' || val === 'ZEUS_ERP' || val === 'ZEUSERP') return 'ZEUS'
    if (val === 'KOREX' || val === 'KOREX_CONTABILIDAD' || val === 'KOREXCONTABILIDAD') return 'KOREX_CONTABILIDAD'
    return 'NINGUNA'
}

export function getAccountingSystemFromParams(
    params?: Array<{ code?: string; value?: string | null }> | null
): AccountingSystem {
    if (!Array.isArray(params)) return 'NINGUNA'
    const row = params.find((p) => String(p?.code || '').trim().toUpperCase() === ACCOUNTING_SYSTEM_PARAM_CODE)
    return normalizeAccountingSystem(row?.value)
}

export function getAccountingSystemLabel(system?: string | null): string {
    const normalized = normalizeAccountingSystem(system)
    if (normalized === 'ZEUS') return 'Zeus ERP'
    if (normalized === 'KOREX_CONTABILIDAD') return 'KOREX Contabilidad'
    return 'la interfase contable'
}
