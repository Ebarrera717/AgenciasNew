import { withAgencyDB, type DB } from '../agency-db'
import { isSuperAdminRole, normalizeRolePermissions } from '../permissions'
import {
  buildVoucher,
  planAccounts,
  queryCatalog,
  destination,
  digest,
  mapping,
  PostingError,
  settings,
  transmit,
  type Mapping,
  type Settings,
  type Voucher,
  type Outcome,
} from './posting'

const sale = "kind='SALE'"
const editable = ['PENDING', 'ERROR']
const now = (db: DB) => (db.ms ? 'SYSUTCDATETIME()' : "(now() AT TIME ZONE 'UTC')")
const parse = (v: string) => (v ? JSON.parse(v) : null)
const lock = (db: DB) => (db.ms ? ' WITH (UPDLOCK,HOLDLOCK)' : '')
const tail = (db: DB) => (db.ms ? '' : ' FOR UPDATE')
const requireCheck = (ok: unknown, message: string) => {
  if (!ok) throw new PostingError(message)
}
export async function installed(db: DB) {
  const [row] = await db.query(
    db.ms
      ? "SELECT OBJECT_ID('dbo.InvoicePosting','U') AS ok"
      : `SELECT to_regclass('public."InvoicePosting"')::text AS ok`,
  )
  return !!row?.ok
}
async function sourceOf(db: DB) {
  const [r] = await db.query(db.ms ? 'SELECT DB_NAME() AS name' : 'SELECT current_database() AS name')
  return (db.ms ? 'sqlserver/' : 'postgresql/') + r.name
}
async function scope(db: DB, user: number) {
  const [row] = await db.query(
    `SELECT u."branchId",r.name,r.permissions FROM @schema."User" u JOIN @schema."Role" r ON u."roleId"=r.id WHERE u.id=? AND u."isActive"=${db.ms ? 1 : 'true'} AND r."isActive"=${db.ms ? 1 : 'true'}`,
    user,
  )
  if (!row) throw new PostingError('Usuario o rol inactivo.')
  const root = isSuperAdminRole(row.name)
  const raw = typeof row.permissions === 'string' ? JSON.parse(row.permissions) : row.permissions
  requireCheck(root || normalizeRolePermissions(raw, row.name).modules.invoices, 'Sin acceso a facturas.')
  return {
    branch: root ? null : row.branchId,
    manage: root || raw?.actions?.['accounting.manage'] === true,
    send: root || raw?.actions?.['accounting.send'] === true,
  }
}
async function event(db: DB, user: number, id: number | null, phase: string, detail: string) {
  await db.query(
    `INSERT INTO @schema."PostingEvent" ("invoiceId",kind,"userId",phase,detail) VALUES (?,'SALE',?,?,?) ${db.ms ? '' : 'RETURNING id'}`,
    id,
    user,
    phase,
    detail,
  )
}
async function setup(db: DB) {
  const [row] = await db.query('SELECT settings,revision FROM @schema."AccountingSetup" WHERE id=1')
  if (!row) throw new PostingError('Falta la configuración de contabilidad.')
  return { config: settings(parse(row.settings)), revision: row.revision }
}
export async function catalogDestination(db: DB, user: number) {
  requireCheck((await scope(db, user)).manage, 'Sin permiso para consultar cuentas.')
  return destination(await sourceOf(db))
}

export async function validateTemplate(user: number, input: unknown, run = withAgencyDB) {
  const cfg = settings(input)
  if (cfg.mode === 'off') return
  const dest = await run(false, (db) => catalogDestination(db, user))
  const codes = [
    ...new Set(
      [cfg.receivable, cfg.sales, cfg.charges, ...Object.values(cfg.rules).map((r) => r.account)].filter(Boolean),
    ),
  ]
  requireCheck(!!cfg.receivable, 'Seleccione una cuenta de cartera.')
  requireCheck(
    !!cfg.sales || Object.keys(cfg.rules).some((k) => k.startsWith('product:') && cfg.rules[k].account),
    'Seleccione la cuenta de ventas o defina reglas por producto.',
  )
  for (let i = 0; i < codes.length; i += 100) {
    const batch = codes.slice(i, i + 100)
    const { accounts } = await planAccounts(dest, cfg.company, { codes: batch })
    const found = new Set(accounts.map((a) => a.code))
    const missing = batch.filter((c) => !found.has(c))
    requireCheck(
      !missing.length,
      'Cuentas inexistentes, inactivas o sin movimiento en KOREX: ' +
        missing.join(', ') +
        '. Consulte el plan de cuentas.',
    )
  }
  const rules = Object.values(cfg.rules)
  const validate = async (kind: 'document' | 'thirdParty' | 'center', values: string[], label: string) => {
    const unique = [...new Set(values.filter(Boolean))]
    for (let i = 0; i < unique.length; i += 100) {
      const batch = unique.slice(i, i + 100)
      const { items } = await queryCatalog(dest, cfg.company, { codes: batch }, kind)
      const available = new Set(items.map((item) => item.code))
      const missing = batch.filter((c) => !available.has(c))
      requireCheck(!missing.length, label + ' ' + missing.join(', ') + '. Revise el catálogo de KOREX.')
    }
  }
  await validate(
    'document',
    [cfg.document],
    'Tipo de comprobante inactivo, inexistente o sin numeración automática',
  )
  await validate('center', [cfg.center, ...rules.map((r) => r.center)], 'Centro de costo inactivo o inexistente')
  await validate(
    'thirdParty',
    rules.map((r) => r.thirdParty),
    'Tercero inactivo o inexistente',
  )
  return dest.binding
}

export async function configure(db: DB, user: number, data: any, binding?: string) {
  requireCheck((await scope(db, user)).manage, 'Sin permiso para configurar contabilidad.')
  const cfg = settings(data.config)
  if (cfg.mode !== 'off') cfg.binding = destination(await sourceOf(db)).binding
  if (binding) requireCheck(binding === cfg.binding, 'Cambió el destino de la configuración.')
  const rows = await db.query(
    `UPDATE @schema."AccountingSetup" SET settings=?,revision=revision+1 ${db.ms ? 'OUTPUT inserted.revision' : ''} WHERE id=1 AND revision=? ${db.ms ? '' : 'RETURNING revision'}`,
    JSON.stringify(cfg),
    Number(data.revision),
  )
  requireCheck(rows.length === 1, 'La configuración cambió. Actualice la pantalla.')
  await event(db, user, null, 'CONFIG', JSON.stringify(cfg))
}
async function getRow(db: DB, id: number, exclusive = false) {
  const [row] = await db.query(
    `SELECT * FROM @schema."InvoicePosting"${exclusive ? lock(db) : ''} WHERE "invoiceId"=? AND ${sale}${exclusive ? tail(db) : ''}`,
    id,
  )
  return row
}
async function documentData(db: DB, id: number, branch: number | null) {
  const [inv] = await db.query(
    `SELECT i.id,i."internalNumber",i.date,i.currency,i."totalAmount",i."chargesAndTaxes",i."branchId",i."implantId",i."zeusInvoiceNumber",i.state,c.document,c."accountingAccount" AS "clientAccountingAccount",br."costCenter" AS "branchCostCenter",im."costCenter" AS "implantCostCenter" FROM @schema."Invoices" i LEFT JOIN @schema."Client" c ON c.id=i."clientId" LEFT JOIN @schema."Branch" br ON br.id=i."branchId" LEFT JOIN @schema."Implant" im ON im.id=i."implantId" WHERE i.id=?`,
    id,
  )
  if (!inv || (branch && inv.branchId !== branch)) throw new PostingError('Factura no disponible en su sucursal.')
  return inv
}
async function preview(db: DB, row: any, inv: any, edits?: any) {
  const source = await sourceOf(db)
  const cfg: Settings = parse(row.settings)
  const products = await db.query(
    `SELECT p.id,p.quantity,p.price,p."productId",m.code,m.description,COALESCE(m."accountingTreatment",ac.treatment) AS "accountingTreatment",COALESCE(NULLIF(m."incomeAccount",''),ac."incomeAccount") AS "incomeAccount",COALESCE(NULLIF(m."costAccount",''),ac."costAccount") AS "costAccount",COALESCE(NULLIF(m."thirdPartyAccount",''),ac."thirdPartyAccount") AS "thirdPartyAccount" FROM @schema."InvoicesProduct" p LEFT JOIN @schema."Product" m ON m.id=p."productId" LEFT JOIN @schema."AccountingClassification" ac ON ac.id=m."accountingClassificationId" WHERE p."invoiceId"=? ORDER BY p.id`,
    inv.id,
  )
  const taxes = await db.query(
    `SELECT t.id,t."chargeAndTaxId",t."explicitAmount",t."isMain",p."mainTaxId",m.code,m.name FROM @schema."InvoicesProductTax" t JOIN @schema."InvoicesProduct" p ON p.id=t."invoiceProductId" LEFT JOIN @schema."ChargeAndTax" m ON m.id=t."chargeAndTaxId" WHERE p."invoiceId"=? ORDER BY t.id`,
    inv.id,
  )
  const corrections: Record<string, Mapping> = parse(row.corrections) || {}
  const original = buildVoucher(source, cfg, inv, products, taxes, corrections)
  if (edits) {
    requireCheck(Array.isArray(edits) && edits.length === original.lines.length, 'Detalle incompleto.')
    for (const [n, line] of original.lines.entries()) {
      requireCheck(line.key === edits[n].key, 'Los servicios cambiaron. Recargue el asiento.')
      corrections[line.key] = mapping(edits[n])
    }
  }
  const voucher = edits ? buildVoucher(source, cfg, inv, products, taxes, corrections) : original
  return { voucher, corrections, source, cfg, version: digest(original) }
}
export async function accountingView(
  db: DB,
  user: number,
  id: number,
  page = 0,
  phase = '',
  extra?: { dateFrom?: string; dateTo?: string; search?: string },
) {
  const access = await scope(db, user)
  if (!(await installed(db)))
    throw new PostingError('Instale la actualización ContabilidadFacturas de este motor.')
  const { config, revision } = await setup(db)
  const source = await sourceOf(db)
  const filters = ["p.kind='SALE'"],
    args: any[] = []
  if (access.branch) {
    filters.push('i."branchId"=?')
    args.push(access.branch)
  }
  if (phase) {
    filters.push('p.phase=?')
    args.push(phase)
  }
  if (extra?.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(extra.dateFrom)) {
    filters.push(db.ms ? 'CAST(i.date AS DATE) >= ?' : 'i.date::date >= ?::date')
    args.push(extra.dateFrom)
  }
  if (extra?.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(extra.dateTo)) {
    filters.push(db.ms ? 'CAST(i.date AS DATE) <= ?' : 'i.date::date <= ?::date')
    args.push(extra.dateTo)
  }
  if (extra?.search && extra.search.trim()) {
    const q = '%' + extra.search.trim().toLowerCase() + '%'
    filters.push('(LOWER(COALESCE(i."internalNumber",\'\')) LIKE ? OR LOWER(COALESCE(c.name,\'\')) LIKE ? OR LOWER(COALESCE(c.document,\'\')) LIKE ?)')
    args.push(q, q, q)
  }
  const offset = 25 * Math.max(0, Math.min(100000, Math.trunc(page) || 0))
  const list = await db.query(
    `SELECT i."internalNumber",i."totalAmount",i.currency,i.date AS "invoiceDate",c.name AS "clientName",p."invoiceId",p.phase,p.note,p.receipt,p."updatedAt" FROM @schema."InvoicePosting" p JOIN @schema."Invoices" i ON i.id=p."invoiceId" LEFT JOIN @schema."Client" c ON c.id=i."clientId" WHERE ${filters.join(' AND ')} ORDER BY p."invoiceId" DESC ${db.ms ? 'OFFSET ' + offset + ' ROWS FETCH NEXT 26 ROWS ONLY' : 'LIMIT 26 OFFSET ' + offset}`,
    ...args,
  )
  let detail = null
  if (id) {
    const inv = await documentData(db, id, access.branch)
    const row = await getRow(db, id)
    if (!row) throw new PostingError('Esta factura no tiene comprobante de KOREX asignado.')
    const current = editable.includes(row.phase) ? await preview(db, row, inv) : null
    const events = await db.query(
      `SELECT phase,detail,"userId","createdAt" FROM @schema."PostingEvent" WHERE "invoiceId"=? AND ${sale} ORDER BY id DESC`,
      id,
    )
    detail = {
      id,
      phase: row.phase,
      note: row.note,
      revision: row.revision,
      voucher: current?.voucher || parse(row.payload),
      version: current?.version,
      receipt: parse(row.receipt),
      events,
    }
  }
  return {
    source,
    access,
    enabled: config.mode !== 'off',
    config: access.manage ? config : undefined,
    revision,
    detail,
    list: list.slice(0, 25).map(({ receipt, ...item }) => ({ ...item, number: parse(receipt)?.number })),
    more: list.length > 25,
  }
}
async function transition(
  db: DB,
  row: any,
  user: number,
  phase: string,
  note: string,
  fields: Record<string, string | null> = {},
) {
  const extra = Object.keys(fields)
    .map((k) => ',"' + k + '"=?')
    .join('')
  const result = await db.query(
    `UPDATE @schema."InvoicePosting" SET phase=?,note=?,revision=revision+1,"updatedAt"=${now(db)}${extra}
    ${db.ms ? 'OUTPUT inserted.revision' : ''} WHERE "invoiceId"=? AND ${sale} AND revision=? AND phase=? ${db.ms ? '' : 'RETURNING revision'}`,
    phase,
    note,
    ...Object.values(fields),
    row.invoiceId,
    row.revision,
    row.phase,
  )
  requireCheck(result.length === 1, 'Otro usuario procesó el comprobante. Actualice la consulta.')
  await event(
    db,
    user,
    row.invoiceId,
    phase,
    note +
      (fields.settings ? ' · Tipo ' + parse(fields.settings).document : '') +
      (fields.receipt ? ' ' + fields.receipt : '') +
      (fields.corrections ? ' ' + fields.corrections : ''),
  )
  return { id: row.invoiceId, phase, note, revision: result[0].revision }
}
export async function prepare(db: DB, user: number, id: number, cmd: any, automatic = false) {
  if (!(await installed(db))) {
    if (automatic && !process.env.KOREX_ACCOUNTING_SOURCE) return null
    throw new PostingError('Falta instalar la migración de contabilidad.')
  }
  const row = await getRow(db, id, true)
  if (!row) {
    if (automatic && (await setup(db)).config.mode === 'off') return null
    throw new PostingError('No se encontró el comprobante. Verifique la instalación de la cola contable.')
  }
  const access = await scope(db, user)
  const inv = await documentData(db, id, access.branch)
  if (!automatic) {
    requireCheck(access.send || access.manage, 'Sin permiso para enviar comprobantes.')
    requireCheck(cmd.revision === row.revision, 'El comprobante cambió. Actualice la pantalla.')
  }
  if (cmd.action === 'reconcile') {
    requireCheck(access.manage, 'Requiere permiso de conciliación.')
    const elapsed = await db.query(
      `SELECT revision FROM @schema."InvoicePosting" WHERE "invoiceId"=? AND ${sale} AND "updatedAt" < ${db.ms ? 'DATEADD(minute,-2,SYSUTCDATETIME())' : "(now() AT TIME ZONE 'UTC') - interval '2 minutes'"}`,
      id,
    )
    requireCheck(
      ['UNKNOWN', 'RECEIVED'].includes(row.phase) || (row.phase === 'SENDING' && elapsed.length),
      'El envío sigue en proceso o ya se confirmó.',
    )
    const reason = String(cmd.reason || '')
      .trim()
      .slice(0, 500)
    requireCheck(reason.length >= 8, 'Registre la evidencia de la consulta en Contabilidad.')
    if (cmd.absent === true) {
      requireCheck(row.phase !== 'RECEIVED', 'Contabilidad ya aceptó el comprobante.')
      return { state: await transition(db, row, user, 'ERROR', 'Sin registro en destino. ' + reason) }
    }
    const number = String(cmd.number || '').trim(),
      remoteId = String(cmd.remoteId || '').trim()
    const posted: Voucher = parse(row.payload)
    requireCheck(
      number && remoteId && Number(cmd.amount) === posted.amount && cmd.confirmed === true,
      'Verifique el número, identificador y total en destino.',
    )
    const remoteKey = digest([posted.company, remoteId])
    const receipt = JSON.stringify({ ...parse(row.receipt), number, remoteId, manual: true })
    return {
      state: await transition(db, row, user, 'POSTED', 'Conciliación manual. ' + reason, { receipt, remoteKey }),
    }
  }
  requireCheck(editable.includes(row.phase), 'El comprobante ya se procesó o necesita conciliación.')
  const { config } = await setup(db)
  const old: Settings = parse(row.settings)
  if (cmd.action === 'refresh') {
    requireCheck(
      access.manage && config.company === old.company && config.mode !== 'off',
      'Revise los permisos y la empresa de la plantilla.',
    )
    const binding = destination(await sourceOf(db)).binding
    requireCheck(old.binding === binding, 'El destino contable cambió.')
    return {
      state: await transition(db, row, user, 'PENDING', 'Se aplicó la plantilla actual.', {
        settings: JSON.stringify({ ...config, binding }),
        corrections: null,
      }),
    }
  }
  const p = await preview(db, row, inv, cmd.lines)
  if (!automatic) {
    requireCheck(p.version === cmd.version, 'La factura cambió. Recargue el asiento.')
    if (!access.manage) requireCheck(!cmd.lines, 'Sin permiso para corregir cuentas.')
  }
  const changed: Record<string, string> = { corrections: JSON.stringify(p.corrections) }
  if (cmd.document !== undefined) {
    requireCheck(!automatic && access.manage, 'Sin permiso para cambiar el tipo de comprobante.')
    const document = typeof cmd.document === 'string' ? cmd.document.trim() : ''
    requireCheck(document && document.length <= 20, 'Seleccione un tipo de comprobante válido.')
    if (document !== p.cfg.document) {
      changed.settings = JSON.stringify({ ...p.cfg, document })
      p.voucher.document = document
    }
  }
  if (p.voucher.errors.length)
    return { state: await transition(db, row, user, 'ERROR', p.voucher.errors.join(' · ').slice(0, 800), changed) }
  if (cmd.action === 'save' || (automatic && p.cfg.mode !== 'auto')) {
    return {
      state: await transition(db, row, user, 'PENDING', 'Asiento validado. Pendiente de confirmación.', changed),
    }
  }
  requireCheck(automatic || cmd.action === 'send', 'Acción inválida.')
  requireCheck(
    config.mode !== 'off' && config.company === p.cfg.company,
    'Integración pausada o empresa diferente.',
  )
  const dest = destination(p.source)
  requireCheck(dest.binding === p.cfg.binding, 'Cambió el destino o el usuario contable. Envío bloqueado.')
  const state = await transition(db, row, user, 'SENDING', 'Envío iniciado.', {
    ...changed,
    payload: JSON.stringify(p.voucher),
    receipt: null,
  })
  return { state, send: { voucher: p.voucher, dest } }
}

export async function finish(db: DB, user: number, id: number, revision: number, outcome: Outcome) {
  const row = await getRow(db, id, true)
  requireCheck(
    row?.phase === 'SENDING' && row.revision === revision,
    'Respuesta tardía. Verifique la conciliación.',
  )
  return transition(db, row, user, outcome.phase, outcome.note, {
    receipt: JSON.stringify(outcome.receipt || {}),
    remoteKey: outcome.phase === 'POSTED' ? digest([parse(row.payload).company, outcome.receipt?.id]) : null,
  })
}
export async function processInvoice(
  user: number,
  id: number,
  cmd: any = {},
  automatic = false,
  run = withAgencyDB,
) {
  if (cmd.action === 'lookup') {
    const { row, dest } = await run(false, async (db) => {
      const access = await scope(db, user)
      requireCheck(access.manage || access.send, 'Sin acceso a conciliación.')
      await documentData(db, id, access.branch)
      const row = await getRow(db, id)
      requireCheck(
        row?.revision === cmd.revision && ['UNKNOWN', 'RECEIVED', 'SENDING'].includes(row.phase),
        'Actualice el comprobante.',
      )
      const dest = destination(await sourceOf(db))
      requireCheck(dest.binding === parse(row.settings).binding, 'El destino contable cambió.')
      return { row, dest }
    })
    const outcome = await transmit(parse(row.payload), dest, true)
    if (outcome.phase !== 'POSTED') throw new PostingError(outcome.note)
    return run(true, (db) =>
      transition(db, row, user, 'POSTED', outcome.note, {
        receipt: JSON.stringify(outcome.receipt),
        remoteKey: digest([parse(row.payload).company, outcome.receipt?.id]),
      }),
    )
  }
  const result = await run(true, (db) => prepare(db, user, id, cmd, automatic))
  if (!result?.send) return result?.state || null
  const outcome = await transmit(result.send.voucher, result.send.dest)
  return run(true, (db) => finish(db, user, id, result.state.revision, outcome))
}
export async function protectedInvoice(ids: number[], editing = false) {
  return withAgencyDB(false, async (db) => {
    if (!(await installed(db))) return false
    for (let n = 0; n < ids.length; n += 500) {
      const chunk = ids.slice(n, n + 500)
      const rows = await db.query(
        `SELECT phase FROM @schema."InvoicePosting" WHERE "invoiceId" IN (${chunk.map(() => '?')})`,
        ...chunk,
      )
      if (rows.some((row) => !editing || !editable.includes(row.phase))) return true
    }
    return false
  })
}
