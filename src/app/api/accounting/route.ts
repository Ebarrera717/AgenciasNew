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
    if (cmd.action === 'configure') {
      const binding = await validateTemplate(user, cmd.config)
      await withAgencyDB(true, (db) => configure(db, user, cmd, binding))
      return NextResponse.json({ note: 'Configuración guardada. Se aplicará a las próximas facturas.' })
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
