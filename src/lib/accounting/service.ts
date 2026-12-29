import { withAgencyDB, type DB } from '../agency-db'
import { isSuperAdminRole, normalizeRolePermissions } from '../permissions'
import { encryptPassword, decryptPassword } from '../security'
import {
  buildVoucher,
  planAccounts,
  queryCatalog,
  destination,
  digest,
  mapping,
  parsePairingCode,
  PostingError,
  settings,
  transmit,
  validateVoucherAgainstCatalog,
  type DbConnection,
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
async function setupRaw(db: DB) {
  const [row] = await db.query('SELECT settings,revision FROM @schema."AccountingSetup" WHERE id=1')
  if (!row) throw new PostingError('Falta la configuración de contabilidad.')
  return { raw: parse(row.settings) || {}, revision: row.revision }
}
async function setup(db: DB) {
  const { raw, revision } = await setupRaw(db)
  return { config: settings(raw), revision, raw }
}
async function loadDbConnection(db: DB): Promise<DbConnection | null> {
  try {
    const [row] = await db.query('SELECT settings FROM @schema."AccountingSetup" WHERE id=1')
    const raw = row?.settings ? parse(row.settings) : null
    const conn = raw?.connection
    if (conn && conn.url && conn.secret && Number(conn.userId) > 0) {
      return {
        url: String(conn.url).trim().replace(/\/$/, ''),
        secret: decryptPassword(String(conn.secret).trim()),
        userId: Number(conn.userId),
        ...(Number(conn.company) > 0 ? { company: Number(conn.company) } : {}),
      }
    }
  } catch {}
  return null
}
export async function resolveDestination(db: DB) {
  const source = await sourceOf(db)
  const dbConn = await loadDbConnection(db)
  return destination(source, dbConn)
}
export async function getConnectionStatus(db: DB) {
  const source = await sourceOf(db)
  const dbConn = await loadDbConnection(db)
  if (dbConn) {
    return {
      configured: true,
      origin: 'db' as const,
      source,
      url: dbConn.url,
      userId: dbConn.userId,
      company: dbConn.company || 0,
    }
  }
  const envUrl = String(process.env.KOREX_ACCOUNTING_URL || '').trim().replace(/\/$/, '')
  const envSecret = String(process.env.KOREX_WEBHOOK_SECRET || '').trim()
  const envUserId = Number(process.env.KOREX_ACCOUNTING_USER_ID || 0)
  const envSource = String(process.env.KOREX_ACCOUNTING_SOURCE || '').trim()
  if (envUrl && envSecret && envUserId > 0 && envSource === source) {
    return {
      configured: true,
      origin: 'env' as const,
      source,
      url: envUrl,
      userId: envUserId,
      company: 0,
    }
  }
  return { configured: false, origin: 'none' as const, source, url: '', userId: 0, company: 0 }
}
export async function savePairingConnection(
  db: DB,
  user: number,
  input: { pairingCode?: string; url?: string; secret?: string; userId?: number; company?: number },
) {
  requireCheck((await scope(db, user)).manage, 'Sin permiso para configurar contabilidad.')
  const existingDbConn = await loadDbConnection(db)
  let conn: DbConnection
  if (input.pairingCode && String(input.pairingCode).trim()) {
    conn = parsePairingCode(String(input.pairingCode))
  } else {
    const url = String(input.url || existingDbConn?.url || '').trim().replace(/\/$/, '')
    const secret = String(input.secret || existingDbConn?.secret || '').trim()
    const userId = Number(input.userId || existingDbConn?.userId || 1)
    const company = Number(input.company || existingDbConn?.company || 0)
    if (!url) throw new PostingError('Indique la URL de KOREX Contabilidad (ej. http://localhost:3003).')
    if (!secret || secret.length < 8)
      throw new PostingError('Indique el secreto/token de integración (mínimo 8 caracteres).')
    if (!Number.isSafeInteger(userId) || userId <= 0)
      throw new PostingError('Indique un ID de usuario de integración válido.')
    conn = { url, secret, userId, ...(company > 0 ? { company } : {}) }
  }

  const { raw, revision } = await setupRaw(db)
  const source = await sourceOf(db)
  const dest = destination(source, conn)
  const nextRaw = {
    ...raw,
    ...(conn.company && conn.company > 0 ? { company: conn.company } : {}),
    ...(raw.mode && raw.mode !== 'off' ? { binding: dest.binding } : {}),
    connection: {
      url: conn.url,
      secret: encryptPassword(conn.secret),
      userId: conn.userId,
      ...(conn.company && conn.company > 0 ? { company: conn.company } : {}),
      updatedAt: new Date().toISOString(),
    },
  }
  await db.query(
    `UPDATE @schema."AccountingSetup" SET settings=?,revision=revision+1 WHERE id=1 AND revision=?`,
    JSON.stringify(nextRaw),
    revision,
  )

  // Activar automáticamente SISTEMA_CONTABLE = 'KOREX_CONTABILIDAD' en SystemParameter (multibase)
  if (db.ms) {
    await db.query(`
      IF EXISTS (SELECT 1 FROM dbo.[SystemParameter] WHERE UPPER([code]) = N'SISTEMA_CONTABLE')
        UPDATE dbo.[SystemParameter] SET [value] = N'KOREX_CONTABILIDAD' WHERE UPPER([code]) = N'SISTEMA_CONTABLE';
      ELSE
        INSERT INTO dbo.[SystemParameter] ([code], [name], [value])
        VALUES (N'SISTEMA_CONTABLE', N'Sistema de Interfase Contable (NINGUNA / ZEUS / KOREX_CONTABILIDAD)', N'KOREX_CONTABILIDAD');
    `)
  } else {
    await db.query(
      `INSERT INTO public."SystemParameter" (code, name, value)
       VALUES ('SISTEMA_CONTABLE', 'Sistema de Interfase Contable (NINGUNA / ZEUS / KOREX_CONTABILIDAD)', 'KOREX_CONTABILIDAD')
       ON CONFLICT (code) DO UPDATE SET value = 'KOREX_CONTABILIDAD'`,
    )
  }

  await event(db, user, null, 'PAIRING', JSON.stringify({ url: conn.url, userId: conn.userId, company: conn.company || 0 }))
  return { dest, conn, status: await getConnectionStatus(db) }
}
export async function disconnectPairing(db: DB, user: number) {
  requireCheck((await scope(db, user)).manage, 'Sin permiso para configurar contabilidad.')
  const { raw, revision } = await setupRaw(db)
  const { connection: _removed, ...rest } = raw
  await db.query(
    `UPDATE @schema."AccountingSetup" SET settings=?,revision=revision+1 WHERE id=1 AND revision=?`,
    JSON.stringify(rest),
    revision,
  )
  await event(db, user, null, 'UNPAIR', 'Conexión eliminada de BD.')
  return getConnectionStatus(db)
}
export async function catalogDestination(db: DB, user: number) {
  requireCheck((await scope(db, user)).manage, 'Sin permiso para consultar cuentas.')
  return resolveDestination(db)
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
  if (!cfg.sales && !Object.keys(cfg.rules).some((k) => k.startsWith('product:') && cfg.rules[k].account)) {
    const hasMasterAccounts = await run(false, async (db) => {
      try {
        const [p] = await db.query(
          `SELECT COUNT(*) AS cnt FROM @schema."Product" WHERE NULLIF(LTRIM(RTRIM(COALESCE("incomeAccount",''))),'') IS NOT NULL OR NULLIF(LTRIM(RTRIM(COALESCE("thirdPartyAccount",''))),'') IS NOT NULL`,
        )
        if (Number(p?.cnt) > 0) return true
      } catch {}
      try {
        const [t] = await db.query(
          `SELECT COUNT(*) AS cnt FROM @schema."ChargeAndTax" WHERE NULLIF(LTRIM(RTRIM(COALESCE("accountingAccount",''))),'') IS NOT NULL`,
        )
        if (Number(t?.cnt) > 0) return true
      } catch {}
      return false
    })
    requireCheck(
      hasMasterAccounts,
      'Seleccione la cuenta de ventas predeterminada, defina reglas por producto o configure cuentas en los maestros de Productos/Cargos.',
    )
  }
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
  if (cfg.mode !== 'off') cfg.binding = (await resolveDestination(db)).binding
  if (binding) requireCheck(binding === cfg.binding, 'Cambió el destino de la configuración.')
  const { raw: currentRaw } = await setupRaw(db)
  const merged = currentRaw.connection ? { ...cfg, connection: currentRaw.connection } : cfg
  const rows = await db.query(
    `UPDATE @schema."AccountingSetup" SET settings=?,revision=revision+1 ${db.ms ? 'OUTPUT inserted.revision' : ''} WHERE id=1 AND revision=? ${db.ms ? '' : 'RETURNING revision'}`,
    JSON.stringify(merged),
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
    `SELECT i.id,i."internalNumber",i.date,i.currency,i."totalAmount",i."chargesAndTaxes",i."branchId",i."implantId",i."costCenter",i."zeusInvoiceNumber",i.state,c.document,c."accountingAccount" AS "clientAccountingAccount",br."costCenter" AS "branchCostCenter",im."costCenter" AS "implantCostCenter",s."costCenter" AS "sellerCostCenter",tp."costCenter" AS "ticketPrinterCostCenter" FROM @schema."Invoices" i LEFT JOIN @schema."Client" c ON c.id=i."clientId" LEFT JOIN @schema."Branch" br ON br.id=i."branchId" LEFT JOIN @schema."Implant" im ON im.id=i."implantId" LEFT JOIN @schema."Seller" s ON s.id=i."sellerId" LEFT JOIN @schema."TicketPrinter" tp ON tp.id=i."ticketPrinterId" WHERE i.id=?`,
    id,
  )
  if (!inv || (branch && inv.branchId !== branch)) throw new PostingError('Factura no disponible en su sucursal.')
  return inv
}
async function preview(db: DB, row: any, inv: any, edits?: any) {
  const source = await sourceOf(db)
  const cfg: Settings = parse(row.settings)
  const products = await db.query(
    `SELECT p.id,p.quantity,p.price,p."productId",p."providerId",prov.code AS "providerCode",prov.name AS "providerName",m.code,m.description,m."costCenter",COALESCE(m."accountingTreatment",ac.treatment) AS "accountingTreatment",COALESCE(NULLIF(m."incomeAccount",''),ac."incomeAccount") AS "incomeAccount",COALESCE(NULLIF(m."costAccount",''),ac."costAccount") AS "costAccount",COALESCE(NULLIF(m."thirdPartyAccount",''),ac."thirdPartyAccount") AS "thirdPartyAccount",mt."accountingAccount" AS "mainTaxAccountingAccount" FROM @schema."InvoicesProduct" p LEFT JOIN @schema."Product" m ON m.id=p."productId" LEFT JOIN @schema."AccountingClassification" ac ON ac.id=m."accountingClassificationId" LEFT JOIN @schema."ChargeAndTax" mt ON mt.id=p."mainTaxId" LEFT JOIN @schema."Provider" prov ON prov.id=p."providerId" WHERE p."invoiceId"=? ORDER BY p.id`,
    inv.id,
  )
  const taxes = await db.query(
    `SELECT t.id,t."invoiceProductId",t."chargeAndTaxId",t."explicitAmount",t."isMain",p."mainTaxId",m.code,m.name,m."accountingAccount",COALESCE(ct.operation,'ADD') AS operation FROM @schema."InvoicesProductTax" t JOIN @schema."InvoicesProduct" p ON p.id=t."invoiceProductId" LEFT JOIN @schema."ChargeAndTax" m ON m.id=t."chargeAndTaxId" LEFT JOIN @schema."ChargeType" ct ON UPPER(ct.code)=UPPER(m.type) WHERE p."invoiceId"=? ORDER BY t.id`,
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
    connectionStatus: await getConnectionStatus(db),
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
    const binding = (await resolveDestination(db)).binding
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
  const dest = await resolveDestination(db)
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
      const dest = await resolveDestination(db)
      requireCheck(dest.binding === parse(row.settings).binding, 'El destino contable cambió.')
      return { row, dest }
    })
    const outcome = await transmit(parse(row.payload), dest, true)
    if (outcome.phase !== 'POSTED') {
      const diag = await validateVoucherAgainstCatalog(dest, parse(row.payload))
      const enriched = diag.length ? `${outcome.note} | Diagnóstico: ${diag.join(' · ')}` : outcome.note
      throw new PostingError(enriched)
    }
    return run(true, (db) =>
      transition(db, row, user, 'POSTED', outcome.note, {
        receipt: JSON.stringify(outcome.receipt),
        remoteKey: digest([parse(row.payload).company, outcome.receipt?.id]),
      }),
    )
  }
  const result = await run(true, (db) => prepare(db, user, id, cmd, automatic))
  if (!result?.send) return result?.state || null
  // Validación en vivo contra catálogos de KOREX antes de transmitir:
  // si falta un tercero, cuenta, centro o tipo de comprobante, se detiene en ERROR
  // (habilita reintento directo) con el motivo exacto en pantalla sin ir a Contabilidad.
  const catalogErrors = await validateVoucherAgainstCatalog(result.send.dest, result.send.voucher)
  if (catalogErrors.length > 0) {
    return run(true, (db) =>
      finish(db, user, id, result.state.revision, {
        phase: 'ERROR',
        note: catalogErrors.join(' · ').slice(0, 800),
      }),
    )
  }
  const outcome = await transmit(result.send.voucher, result.send.dest)
  if (outcome.phase === 'UNKNOWN') {
    const diag = await validateVoucherAgainstCatalog(result.send.dest, result.send.voucher)
    if (diag.length > 0) {
      outcome.note = `${outcome.note} | Diagnóstico: ${diag.join(' · ')}`.slice(0, 800)
    }
  }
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

export async function previewDraft(db: DB, user: number, draft: any) {
  await scope(db, user)
  const [paramRow] = await db.query(
    `SELECT [value] FROM @schema."SystemParameter" WHERE UPPER([code]) = 'VALIDAR_COMPROBANTE_ANTES_FACTURAR'`.replace(
      /\[value\]/g,
      db.ms ? '[value]' : '"value"',
    ).replace(/\[code\]/g, db.ms ? '[code]' : '"code"'),
  )
  const rawVal = String(paramRow?.value ?? '0').trim().toUpperCase()
  const enabled = ['1', 'TRUE', 'SI', 'S', 'ON'].includes(rawVal)
  if (!enabled) {
    return { enabled: false }
  }

  let cfg: Settings
  try {
    const s = await setup(db)
    cfg = s.config
  } catch (e: any) {
    return {
      enabled: true,
      balanced: false,
      totalDebit: 0,
      totalCredit: 0,
      voucher: {
        reference: 'PREVIEW',
        date: draft?.date ? String(draft.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
        number: draft?.internalNumber || 'BORRADOR',
        company: 0,
        document: '',
        amount: Number(draft?.totalAmount || 0),
        lines: [],
        errors: [e?.message || 'Falta la configuración de contabilidad (AccountingSetup).'],
      },
    }
  }

  const clientId = Number(draft?.clientId) || 0
  const branchId = Number(draft?.branchId) || 0
  const implantId = Number(draft?.implantId) || 0
  const sellerId = Number(draft?.sellerId) || 0
  const ticketPrinterId = Number(draft?.ticketPrinterId) || 0

  const [client] = clientId
    ? await db.query(`SELECT document, "accountingAccount" FROM @schema."Client" WHERE id=?`, clientId)
    : [null]
  const [branch] = branchId
    ? await db.query(`SELECT "costCenter" FROM @schema."Branch" WHERE id=?`, branchId)
    : [null]
  const [implant] = implantId
    ? await db.query(`SELECT "costCenter" FROM @schema."Implant" WHERE id=?`, implantId)
    : [null]
  const [seller] = sellerId
    ? await db.query(`SELECT "costCenter" FROM @schema."Seller" WHERE id=?`, sellerId)
    : [null]
  const [ticketPrinter] = ticketPrinterId
    ? await db.query(`SELECT "costCenter" FROM @schema."TicketPrinter" WHERE id=?`, ticketPrinterId)
    : [null]

  const items: any[] = Array.isArray(draft?.items) ? draft.items : []
  const productIds = Array.from(new Set(items.map((it) => Number(it.productId)).filter((n) => n > 0)))
  const providerIds = Array.from(new Set(items.map((it) => Number(it.providerId)).filter((n) => n > 0)))
  const taxIdsSet = new Set<number>()
  for (const it of items) {
    if (Number(it.mainTaxId) > 0) taxIdsSet.add(Number(it.mainTaxId))
    for (const t of Array.isArray(it.appliedTaxes) ? it.appliedTaxes : []) {
      const tid = Number(t.chargeAndTaxId ?? t.id)
      if (tid > 0) taxIdsSet.add(tid)
    }
  }
  const taxIds = Array.from(taxIdsSet)

  const productMap = new Map<number, any>()
  if (productIds.length > 0) {
    const placeholders = productIds.map(() => '?').join(', ')
    const rows = await db.query(
      `SELECT m.id, m.code, m.description, m."costCenter", COALESCE(m."accountingTreatment", ac.treatment) AS "accountingTreatment", COALESCE(NULLIF(m."incomeAccount",''), ac."incomeAccount") AS "incomeAccount", COALESCE(NULLIF(m."costAccount",''), ac."costAccount") AS "costAccount", COALESCE(NULLIF(m."thirdPartyAccount",''), ac."thirdPartyAccount") AS "thirdPartyAccount" FROM @schema."Product" m LEFT JOIN @schema."AccountingClassification" ac ON ac.id=m."accountingClassificationId" WHERE m.id IN (${placeholders})`,
      ...productIds,
    )
    for (const r of rows || []) productMap.set(Number(r.id), r)
  }

  const providerMap = new Map<number, any>()
  if (providerIds.length > 0) {
    const placeholders = providerIds.map(() => '?').join(', ')
    const rows = await db.query(
      `SELECT id, code, name FROM @schema."Provider" WHERE id IN (${placeholders})`,
      ...providerIds,
    )
    for (const r of rows || []) providerMap.set(Number(r.id), r)
  }

  const taxMap = new Map<number, any>()
  if (taxIds.length > 0) {
    const placeholders = taxIds.map(() => '?').join(', ')
    const rows = await db.query(
      `SELECT t.id, t.code, t.name, t."accountingAccount", COALESCE(ct.operation,'ADD') AS operation FROM @schema."ChargeAndTax" t LEFT JOIN @schema."ChargeType" ct ON UPPER(ct.code)=UPPER(t.type) WHERE t.id IN (${placeholders})`,
      ...taxIds,
    )
    for (const r of rows || []) taxMap.set(Number(r.id), r)
  }

  const products: any[] = []
  const taxes: any[] = []
  let taxSeq = 1

  for (let idx = 0; idx < items.length; idx++) {
    const it = items[idx]
    const pid = Number(it.productId) || 0
    const prid = Number(it.providerId) || 0
    const pm = productMap.get(pid) || {}
    const prv = providerMap.get(prid) || {}
    const mainTaxId = Number(it.mainTaxId) || 0
    const mainTax = mainTaxId ? taxMap.get(mainTaxId) : null
    products.push({
      id: idx + 1,
      productId: pid,
      providerId: prid || null,
      providerCode: prv.code || '',
      providerName: prv.name || '',
      code: pm.code || String(pid || idx + 1),
      description: it.descripcion || pm.description || '',
      ticketCode: it.ticketCode || '',
      quantity: Number(it.quantity) || 1,
      price: Number(it.price) || 0,
      accountingTreatment: pm.accountingTreatment || '',
      incomeAccount: pm.incomeAccount || '',
      costAccount: pm.costAccount || '',
      thirdPartyAccount: pm.thirdPartyAccount || '',
      costCenter: pm.costCenter || '',
      mainTaxAccountingAccount: mainTax?.accountingAccount || '',
    })
    for (const t of Array.isArray(it.appliedTaxes) ? it.appliedTaxes : []) {
      const tid = Number(t.chargeAndTaxId ?? t.id) || 0
      const amt = Number(t.explicitAmount ?? t.amount ?? 0)
      const tm = taxMap.get(tid) || {}
      taxes.push({
        id: taxSeq++,
        invoiceProductId: idx + 1,
        chargeAndTaxId: tid,
        explicitAmount: amt,
        isMain: Boolean(t.isMain) || (mainTaxId > 0 && tid === mainTaxId),
        mainTaxId,
        code: tm.code || String(tid),
        name: tm.name || t.name || '',
        accountingAccount: tm.accountingAccount || '',
        operation: tm.operation || 'ADD',
      })
    }
  }

  const inv = {
    id: 0,
    internalNumber: draft?.internalNumber || 'PREVISUALIZACIÓN',
    date: draft?.date ? new Date(draft.date).toISOString() : new Date().toISOString(),
    currency: draft?.currency || 'COP',
    totalAmount: Number(draft?.totalAmount) || 0,
    chargesAndTaxes: Number(draft?.chargesAndTaxes) || 0,
    branchId: branchId || null,
    implantId: implantId || null,
    costCenter: typeof draft?.costCenter === 'string' ? draft.costCenter.trim() : '',
    zeusInvoiceNumber: null,
    state: 'NUEVO',
    document: client?.document || '',
    clientAccountingAccount: client?.accountingAccount || '',
    branchCostCenter: branch?.costCenter || '',
    implantCostCenter: implant?.costCenter || '',
    sellerCostCenter: seller?.costCenter || '',
    ticketPrinterCostCenter: ticketPrinter?.costCenter || '',
  }

  const source = await sourceOf(db)
  const voucher = buildVoucher(source, cfg, inv, products, taxes, {})

  // Validación directa en vivo contra KOREX Contabilidad (comprobante, cuentas, terceros, centros de costo)
  if (voucher.company > 0 && voucher.lines.length > 0 && !voucher.errors.length) {
    try {
      const dest = await resolveDestination(db)
      const catalogErrors = await validateVoucherAgainstCatalog(dest, voucher)
      if (catalogErrors.length > 0) {
        voucher.errors.push(...catalogErrors)
      }
    } catch (err: any) {
      voucher.errors.push(
        'Validación con KOREX Contabilidad: ' + (err?.message || 'No se pudo conectar con Contabilidad.'),
      )
    }
  }

  const totalDebit = Number(voucher.lines.reduce((s, l) => s + Number(l.debit || 0), 0).toFixed(2))
  const totalCredit = Number(voucher.lines.reduce((s, l) => s + Number(l.credit || 0), 0).toFixed(2))

  return {
    enabled: true,
    mode: cfg.mode,
    voucher,
    totalDebit,
    totalCredit,
    balanced: Math.abs(totalDebit - totalCredit) < 0.005,
  }
}

/**
 * Sincroniza en tiempo real los terceros activos desde KOREX Contabilidad hacia
 * las tablas locales Client y Provider (manteniendo integridad de FKs clientId/providerId).
 * Retorna el conjunto de códigos activos en KOREX para filtrar los desplegables.
 */
let korexThirdPartiesCache: {
  at: number
  value: {
    synced: boolean
    korexBaseUrl: string
    activeCodes: Set<string>
    activeClientCodes: Set<string>
    activeProviderCodes: Set<string>
    activeSellerCodes: Set<string>
    total: number
    createdClients: number
    createdProviders: number
    createdSellers: number
  }
} | null = null

export async function syncKorexThirdPartiesIntoDb(
  target: 'clients' | 'providers' | 'sellers' | 'both' | 'all' = 'all',
  force = false,
): Promise<{
  synced: boolean
  korexBaseUrl: string
  activeCodes: Set<string>
  activeClientCodes: Set<string>
  activeProviderCodes: Set<string>
  activeSellerCodes: Set<string>
  total: number
  createdClients: number
  createdProviders: number
  createdSellers: number
}> {
  const empty = {
    synced: false,
    korexBaseUrl: '',
    activeCodes: new Set<string>(),
    activeClientCodes: new Set<string>(),
    activeProviderCodes: new Set<string>(),
    activeSellerCodes: new Set<string>(),
    total: 0,
    createdClients: 0,
    createdProviders: 0,
    createdSellers: 0,
  }
  if (!force && korexThirdPartiesCache && Date.now() - korexThirdPartiesCache.at < 30_000) {
    return korexThirdPartiesCache.value
  }
  try {
    const result = await withAgencyDB(true, async (db) => {
      const colCode = db.ms ? '[code]' : '"code"'
      const colVal = db.ms ? '[value]' : '"value"'
      const [param] = await db.query(
        `SELECT ${colVal} AS val FROM @schema."SystemParameter" WHERE UPPER(${colCode}) = 'SISTEMA_CONTABLE'`,
      )
      const activeSystem = String(param?.val || '').trim().toUpperCase()
      if (activeSystem !== 'KOREX_CONTABILIDAD') return empty

      const [setupRow] = await db.query(`SELECT settings FROM @schema."AccountingSetup" WHERE id=1`)
      const raw = setupRow?.settings ? parse(setupRow.settings) : null
      const company = Number(raw?.company || raw?.connection?.company || 0)
      if (!company || company <= 0) return empty

      const dest = await resolveDestination(db)
      let korexBaseUrl = ''
      try {
        const u = new URL(dest.url)
        korexBaseUrl = `${u.protocol}//${u.host}`
      } catch {}

      const activeCodes = new Set<string>()
      const activeClientCodes = new Set<string>()
      const activeProviderCodes = new Set<string>()
      const activeSellerCodes = new Set<string>()
      let createdClients = 0
      let createdProviders = 0
      let createdSellers = 0

      // 1. Sincronizar VENDEDORES reales desde dbo.Salesperson / public.Salesperson de Korex_Contabilidad
      const sellerCodeToId = new Map<string, number>()
      try {
        let spAfter = ''
        for (let page = 0; page < 20; page++) {
          const spRes = await queryCatalog(dest, company, { search: '', after: spAfter }, 'salesperson')
          for (const sp of spRes.items) {
            const spCode = String(sp.code || '').trim()
            const spName = String(sp.name || '').trim()
            if (!spCode || !spName) continue
            const up = spCode.toUpperCase()
            activeSellerCodes.add(up)
            const existing = await db.query(
              `SELECT id, name FROM @schema."Seller" WHERE UPPER(LTRIM(RTRIM(COALESCE(code,'')))) = UPPER(?)`,
              spCode,
            )
            if (existing?.length) {
              const sid = Number(existing[0].id)
              sellerCodeToId.set(up, sid)
              if (String(existing[0].name || '').trim() !== spName) {
                await db.query(
                  db.ms
                    ? `UPDATE dbo.[Seller] SET [name] = ?, [isActive] = 1 WHERE [id] = ?`
                    : `UPDATE public."Seller" SET name = ?, "isActive" = true WHERE id = ?`,
                  spName,
                  sid,
                )
              }
            } else {
              const ins = await db.query(
                db.ms
                  ? `INSERT INTO dbo.[Seller] ([code], [name], [isActive]) OUTPUT INSERTED.id VALUES (?, ?, 1)`
                  : `INSERT INTO public."Seller" (code, name, "isActive") VALUES (?, ?, true) RETURNING id`,
                spCode,
                spName,
              )
              const sid = Number(ins?.[0]?.id)
              if (sid) sellerCodeToId.set(up, sid)
              createdSellers++
            }
          }
          if (!spRes.more || !spRes.items.length) break
          spAfter = spRes.items[spRes.items.length - 1].code
        }
      } catch (spErr: any) {
        console.warn('[syncKorexThirdPartiesIntoDb] SALESPERSON_LIST:', spErr?.message || spErr)
      }

      // Cargar mapa local completo de vendedores por código para asignar Client.sellerId
      if (sellerCodeToId.size === 0) {
        const localSellers = await db.query(`SELECT id, code FROM @schema."Seller"`)
        for (const s of localSellers || []) {
          if (s.code) sellerCodeToId.set(String(s.code).trim().toUpperCase(), Number(s.id))
        }
      }

      // 2. Sincronizar TERCEROS (Clientes y Proveedores) con paymentDays, salespersonCode y cuentas desde ThirdPartySubdivision
      const allItems: Array<{
        code: string
        name: string
        hasFlags: boolean
        isCustomer: boolean
        isSupplier: boolean
        paymentDays: number
        salespersonCode: string | null
        receivableAccount: string | null
        payableAccount: string | null
      }> = []
      let after = ''
      for (let page = 0; page < 50; page++) {
        const res = await queryCatalog(dest, company, { search: '', after }, 'thirdParty')
        for (const it of res.items) {
          if (it.code && it.name) {
            const hasFlags =
              it.isCustomer !== undefined || it.isSupplier !== undefined || it.isEmployee !== undefined
            allItems.push({
              code: it.code.trim(),
              name: it.name.trim(),
              hasFlags,
              isCustomer: Boolean(it.isCustomer),
              isSupplier: Boolean(it.isSupplier),
              paymentDays: Number(it.paymentDays) || 0,
              salespersonCode: it.salespersonCode ? String(it.salespersonCode).trim().toUpperCase() : null,
              receivableAccount: it.receivableAccount ? String(it.receivableAccount).trim().slice(0, 30) : null,
              payableAccount: it.payableAccount ? String(it.payableAccount).trim().slice(0, 30) : null,
            })
          }
        }
        if (!res.more || !res.items.length) break
        after = res.items[res.items.length - 1].code
      }

      const syncClients = target === 'clients' || target === 'both' || target === 'all'
      const syncProviders = target === 'providers' || target === 'both' || target === 'all'
      for (const item of allItems) {
        const upCode = item.code.toUpperCase()
        activeCodes.add(upCode)
        const shouldBeClient = !item.hasFlags || item.isCustomer
        const shouldBeProvider = !item.hasFlags || item.isSupplier
        if (shouldBeClient) activeClientCodes.add(upCode)
        if (shouldBeProvider) activeProviderCodes.add(upCode)

        if (syncClients && shouldBeClient) {
          const mappedSellerId = item.salespersonCode ? (sellerCodeToId.get(item.salespersonCode) ?? null) : null
          const existing = await db.query(
            `SELECT id, name, "creditDays", "sellerId", "accountingAccount" FROM @schema."Client" WHERE UPPER(LTRIM(RTRIM(COALESCE(document,'')))) = UPPER(?)`,
            item.code,
          )
          if (!existing?.length) {
            await db.query(
              db.ms
                ? `INSERT INTO dbo.[Client] ([document], [name], [creditDays], [sellerId], [accountingAccount], [isActive]) VALUES (?, ?, ?, ?, ?, 1)`
                : `INSERT INTO public."Client" (document, name, "creditDays", "sellerId", "accountingAccount", "isActive") VALUES (?, ?, ?, ?, ?, true)`,
              item.code,
              item.name,
              item.paymentDays,
              mappedSellerId,
              item.receivableAccount,
            )
            createdClients++
          } else {
            const cur = existing[0]
            const needsUpdate =
              String(cur.name || '').trim() !== item.name ||
              (item.paymentDays > 0 && Number(cur.creditDays || 0) !== item.paymentDays) ||
              (mappedSellerId !== null && Number(cur.sellerId || 0) !== mappedSellerId) ||
              (item.receivableAccount && String(cur.accountingAccount || '').trim() !== item.receivableAccount)
            if (needsUpdate) {
              await db.query(
                db.ms
                  ? `UPDATE dbo.[Client] SET [name] = ?, [creditDays] = ?, [sellerId] = COALESCE(?, [sellerId]), [accountingAccount] = COALESCE(?, [accountingAccount]), [isActive] = 1 WHERE [id] = ?`
                  : `UPDATE public."Client" SET name = ?, "creditDays" = ?, "sellerId" = COALESCE(?, "sellerId"), "accountingAccount" = COALESCE(?, "accountingAccount"), "isActive" = true WHERE id = ?`,
                item.name,
                item.paymentDays > 0 ? item.paymentDays : Number(cur.creditDays || 0),
                mappedSellerId,
                item.receivableAccount,
                Number(cur.id),
              )
            }
          }
        }
        if (syncProviders && shouldBeProvider) {
          const existing = await db.query(
            `SELECT id, name, "accountingAccount" FROM @schema."Provider" WHERE UPPER(LTRIM(RTRIM(COALESCE(code,'')))) = UPPER(?)`,
            item.code,
          )
          if (!existing?.length) {
            await db.query(
              db.ms
                ? `INSERT INTO dbo.[Provider] ([code], [name], [accountingAccount], [isActive]) VALUES (?, ?, ?, 1)`
                : `INSERT INTO public."Provider" (code, name, "accountingAccount", "isActive") VALUES (?, ?, ?, true)`,
              item.code,
              item.name,
              item.payableAccount,
            )
            createdProviders++
          } else {
            const cur = existing[0]
            const needsUpdate =
              String(cur.name || '').trim() !== item.name ||
              (item.payableAccount && String(cur.accountingAccount || '').trim() !== item.payableAccount)
            if (needsUpdate) {
              await db.query(
                db.ms
                  ? `UPDATE dbo.[Provider] SET [name] = ?, [accountingAccount] = COALESCE(?, [accountingAccount]), [isActive] = 1 WHERE [id] = ?`
                  : `UPDATE public."Provider" SET name = ?, "accountingAccount" = COALESCE(?, "accountingAccount"), "isActive" = true WHERE id = ?`,
                item.name,
                item.payableAccount,
                Number(cur.id),
              )
            }
          }
        }
      }
      return {
        synced: true,
        korexBaseUrl,
        activeCodes,
        activeClientCodes,
        activeProviderCodes,
        activeSellerCodes,
        total: allItems.length,
        createdClients,
        createdProviders,
        createdSellers,
      }
    })
    if (result.synced) {
      korexThirdPartiesCache = { at: Date.now(), value: result }
    }
    return result
  } catch (err: any) {
    console.warn('[syncKorexThirdPartiesIntoDb]', err?.message || err)
    return empty
  }
}
