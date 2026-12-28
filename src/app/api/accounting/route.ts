import { NextResponse } from 'next/server'
import { withAgencyDB } from '@/lib/agency-db'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'
import {
  accountingView,
  configure,
  processInvoice,
  catalogDestination,
  validateTemplate,
} from '@/lib/accounting/service'
import { PostingError, queryCatalog } from '@/lib/accounting/posting'

export const dynamic = 'force-dynamic'
function failure(error: unknown) {
  if (error instanceof MissingActingUserError)
    return NextResponse.json({ message: error.message }, { status: 401 })
  if (error instanceof PostingError) return NextResponse.json({ message: error.message }, { status: 409 })
  console.error('Contabilidad de facturas', error instanceof Error ? error.name : 'Error')
  return NextResponse.json(
    { message: 'No fue posible completar la operación. Actualice el estado antes de reenviar.' },
    { status: 500 },
  )
}
export async function GET(req: Request) {
  try {
    const user = await requireActingUserId(req)
    const p = new URL(req.url).searchParams
    const result = await withAgencyDB(false, (db) =>
      accountingView(db, user, Number(p.get('id')), Number(p.get('page')), p.get('phase') || '', {
        dateFrom: p.get('dateFrom') || '',
        dateTo: p.get('dateTo') || '',
        search: p.get('search') || '',
      }),
    )
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    return failure(error)
  }
}
export async function POST(req: Request) {
  try {
    const user = await requireActingUserId(req)
    const cmd = await req.json()
    if (cmd.action === 'context') {
      const ctx = await withAgencyDB(false, async (db) => {
        const colCode = db.ms ? '[code]' : '"code"'
        const colVal = db.ms ? '[value]' : '"value"'
        const [param] = await db.query(
          `SELECT ${colVal} AS val FROM @schema."SystemParameter" WHERE UPPER(${colCode}) = 'SISTEMA_CONTABLE'`,
        )
        const system = String(param?.val || 'NINGUNA').trim().toUpperCase()
        let company = 0
        try {
          const [setupRow] = await db.query(`SELECT settings FROM @schema."AccountingSetup" WHERE id=1`)
          if (setupRow?.settings) {
            const parsed = typeof setupRow.settings === 'string' ? JSON.parse(setupRow.settings) : setupRow.settings
            company = Number(parsed?.company) || 0
          }
        } catch {}
        const enabled = system === 'KOREX_CONTABILIDAD' && company > 0
        return { enabled, system, company }
      })
      return NextResponse.json(ctx, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    if (cmd.action === 'accounts' || cmd.action === 'catalog') {
      const dest = await withAgencyDB(false, (db) => catalogDestination(db, user))
      const result = await queryCatalog(
        dest,
        Number(cmd.company),
        {
          search: cmd.search,
          after: cmd.after,
          codes: cmd.codes,
        },
        cmd.action === 'accounts' ? 'account' : cmd.kind,
      )
      return NextResponse.json(
        cmd.action === 'accounts' ? { accounts: result.items, more: result.more } : result,
        { headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (cmd.action === 'testConnection') {
      const company = Number(cmd.company)
      if (!Number.isSafeInteger(company) || company <= 0) {
        throw new PostingError('Indique una empresa destino válida para probar la conexión.')
      }
      const dest = await withAgencyDB(false, (db) => catalogDestination(db, user))
      const accounts = await queryCatalog(dest, company, { search: '' }, 'account')
      return NextResponse.json(
        {
          ok: true,
          company,
          sampleAccountsCount: accounts.items.length,
          hasMoreAccounts: Boolean(accounts.more),
          note: 'Conexión exitosa con KOREX Contabilidad.',
        },
        { headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (cmd.action === 'statuses') {
      const ids = Array.isArray(cmd.ids)
        ? Array.from(new Set(cmd.ids.map((x: any) => Number(x)).filter((n: number) => Number.isSafeInteger(n) && n > 0))).slice(0, 200)
        : []
      if (ids.length === 0) {
        return NextResponse.json({ statuses: {} }, { headers: { 'Cache-Control': 'private, no-store' } })
      }
      const statuses = await withAgencyDB(false, async (db) => {
        const [tbl] = await db.query(
          db.ms
            ? "SELECT OBJECT_ID('dbo.InvoicePosting','U') AS ok"
            : `SELECT to_regclass('public."InvoicePosting"')::text AS ok`,
        )
        if (!tbl?.ok) return {}
        const placeholders = ids.map(() => '?').join(', ')
        const rows = await db.query(
          `SELECT "invoiceId", phase, receipt FROM @schema."InvoicePosting" WHERE kind='SALE' AND "invoiceId" IN (${placeholders})`,
          ...ids,
        )
        const map: Record<number, { phase: string; voucherNumber: string | null }> = {}
        for (const r of rows || []) {
          let receiptObj: any = null
          if (r.receipt) {
            try {
              receiptObj = typeof r.receipt === 'string' ? JSON.parse(r.receipt) : r.receipt
            } catch {
              receiptObj = null
            }
          }
          const voucherNumber = receiptObj?.number || receiptObj?.voucher || receiptObj?.consecutive || receiptObj?.comprobante || null
          map[Number(r.invoiceId)] = {
            phase: String(r.phase || ''),
            voucherNumber: voucherNumber ? String(voucherNumber) : null,
          }
        }
        return map
      })
      return NextResponse.json({ statuses }, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    if (cmd.action === 'connect') {
      const { savePairingConnection } = await import('@/lib/accounting/service')
      const saved = await withAgencyDB(true, (db) =>
        savePairingConnection(db, user, {
          pairingCode: cmd.pairingCode,
          url: cmd.url,
          secret: cmd.secret,
          userId: cmd.userId,
          company: cmd.company,
        }),
      )
      const testCompany = Number(saved.conn.company || cmd.company || 0)
      let sampleAccountsCount = 0
      let warning = ''
      if (testCompany > 0) {
        try {
          const accounts = await queryCatalog(saved.dest, testCompany, { search: '' }, 'account')
          sampleAccountsCount = accounts.items.length
        } catch (err: any) {
          warning = err?.message || 'Guardado en BD, pero no se pudo validar el catálogo en este momento.'
        }
      }
      return NextResponse.json(
        {
          ok: !warning,
          connectionStatus: saved.status,
          company: testCompany,
          sampleAccountsCount,
          note: warning
            ? `Conexión guardada en BD (sin .env). Aviso de prueba: ${warning}`
            : `Conectado y guardado en BD (sin .env). ${sampleAccountsCount} cuenta(s) verificadas.`,
        },
        { headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (cmd.action === 'disconnect') {
      const { disconnectPairing } = await import('@/lib/accounting/service')
      const status = await withAgencyDB(true, (db) => disconnectPairing(db, user))
      return NextResponse.json(
        { ok: true, connectionStatus: status, note: 'Conexión eliminada de la base de datos.' },
        { headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (cmd.action === 'syncThirdParties') {
      const target = cmd.target === 'providers' ? 'providers' : cmd.target === 'clients' ? 'clients' : 'both'
      const result = await withAgencyDB(true, async (db) => {
        const dest = await (await import('@/lib/accounting/service')).catalogDestination(db, user)
        const [setupRow] = await db.query(`SELECT settings FROM @schema."AccountingSetup" WHERE id=1`)
        const parsed = setupRow?.settings
          ? typeof setupRow.settings === 'string'
            ? JSON.parse(setupRow.settings)
            : setupRow.settings
          : {}
        const company = Number(cmd.company || parsed?.company || parsed?.connection?.company || 0)
        if (!company) throw new PostingError('Indique el ID de empresa destino antes de sincronizar terceros.')

        const allItems: Array<{ code: string; name: string }> = []
        let after = ''
        for (let page = 0; page < 50; page++) {
          const res = await queryCatalog(dest, company, { search: '', after }, 'thirdParty')
          for (const it of res.items) {
            if (it.code && it.name) allItems.push({ code: it.code.trim(), name: it.name.trim() })
          }
          if (!res.more || !res.items.length) break
          after = res.items[res.items.length - 1].code
        }

        let createdClients = 0
        let createdProviders = 0
        for (const item of allItems) {
          if (target === 'clients' || target === 'both') {
            const existing = await db.query(
              `SELECT id FROM @schema."Client" WHERE UPPER(LTRIM(RTRIM(COALESCE(document,'')))) = UPPER(?)`,
              item.code,
            )
            if (!existing?.length) {
              await db.query(
                db.ms
                  ? `INSERT INTO dbo.[Client] ([document], [name], [isActive]) VALUES (?, ?, 1)`
                  : `INSERT INTO public."Client" (document, name, "isActive") VALUES (?, ?, true)`,
                item.code,
                item.name,
              )
              createdClients++
            }
          }
          if (target === 'providers' || target === 'both') {
            const existing = await db.query(
              `SELECT id FROM @schema."Provider" WHERE UPPER(LTRIM(RTRIM(COALESCE(code,'')))) = UPPER(?)`,
              item.code,
            )
            if (!existing?.length) {
              await db.query(
                db.ms
                  ? `INSERT INTO dbo.[Provider] ([code], [name], [isActive]) VALUES (?, ?, 1)`
                  : `INSERT INTO public."Provider" (code, name, "isActive") VALUES (?, ?, true)`,
                item.code,
                item.name,
              )
              createdProviders++
            }
          }
        }
        return { total: allItems.length, createdClients, createdProviders }
      })
      return NextResponse.json(
        {
          ok: true,
          ...result,
          note: `Sincronización completada: ${result.total} tercero(s) leídos de KOREX (${result.createdClients} cliente(s) nuevo(s), ${result.createdProviders} proveedor(es) nuevo(s)).`,
        },
        { headers: { 'Cache-Control': 'private, no-store' } },
      )
    }
    if (cmd.action === 'configure') {
      const binding = await validateTemplate(user, cmd.config)
      await withAgencyDB(true, (db) => configure(db, user, cmd, binding))
      return NextResponse.json({ note: 'Configuración guardada. Se aplicará a las próximas facturas.' })
    }
    if (cmd.action === 'previewDraft') {
      const { previewDraft } = await import('@/lib/accounting/service')
      const result = await withAgencyDB(false, (db) => previewDraft(db, user, cmd.draft || {}))
      return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    if (
      !Number.isSafeInteger(cmd.id) ||
      cmd.id <= 0 ||
      !['save', 'send', 'refresh', 'reconcile', 'lookup'].includes(cmd.action)
    )
      throw new PostingError('Acción o comprobante inválido.')
    return NextResponse.json(await processInvoice(user, cmd.id, cmd))
  } catch (error) {
    return failure(error)
  }
}
