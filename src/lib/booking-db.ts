import { createHash } from 'crypto'
import prisma from './prisma'
import { getSQLServerConnection, isSQLServerMode } from './sqlserver'
import { normalizeRolePermissions, isSuperAdminRole } from './permissions'
import { norm, validateSelection, passengerSet, passengerName } from './booking-rules'

export class ReservationError extends Error {}
const hash = (value: any) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
export function adapter(ms: boolean, tx: any) {
  async function query(sql: string, ...args: any[]): Promise<any[]> {
    let n = 0
    const statement = sql
      .replace(/@schema\./g, ms ? 'dbo.' : 'public.')
      .replace(/\?/g, () => (ms ? '@v' + ++n : '$' + ++n))
    if (!ms) return tx.$queryRawUnsafe(statement, ...args)
    const req = tx.request()
    args.forEach((v, i) => req.input('v' + (i + 1), v))
    return (await req.query(statement)).recordset || []
  }
  return { ms, tx, query }
}
type DB = ReturnType<typeof adapter>
export async function withBookingDB<T>(write: boolean, run: (db: DB) => Promise<T>): Promise<T> {
  if (!isSQLServerMode())
    return prisma.$transaction((tx) => run(adapter(false, tx)), {
      timeout: 30000,
      isolationLevel: write ? 'Serializable' : 'RepeatableRead',
    })
  const pool = await getSQLServerConnection()
  const tx = pool.transaction()
  let rolled = false
  tx.on('rollback', () => {
    rolled = true
  })
  try {
    await tx.begin(write ? 4 : 2) // mssql SERIALIZABLE / READ_COMMITTED
    try {
      const result = await run(adapter(true, tx))
      await tx.commit()
      return result
    } catch (e) {
      if (!rolled) await tx.rollback()
      throw e
    }
  } finally {
    await pool.close()
  }
}
async function access(db: DB, user: number) {
  const [u] = await db.query(
    `SELECT u."branchId",b.code,r.name,r.permissions FROM @schema."User" u
        JOIN @schema."Role" r ON r.id=u."roleId" LEFT JOIN @schema."Branch" b ON b.id=u."branchId"
        WHERE u.id=? AND u."isActive"=${db.ms ? 1 : 'true'} AND r."isActive"=${db.ms ? 1 : 'true'}`,
    user,
  )
  if (!u) throw new ReservationError('Usuario o rol inactivo.')
  const permissions = normalizeRolePermissions(
    typeof u.permissions === 'string' ? JSON.parse(u.permissions) : u.permissions,
    u.name,
  )
  if (!permissions.modules.invoices) throw new ReservationError('Sin permiso para consultar reservas.')
  return {
    branch: isSuperAdminRole(u.name) ? null : u.branchId,
    code: u.code,
    create: permissions.actions['invoices.create'],
  }
}
const cancelled = (a: string) =>
  `UPPER(LTRIM(RTRIM(COALESCE(${a}.state,'')))) IN ('ANULADO','ANULADA','CANCELADO','CANCELADA','CANCELLED','CANCELED','VOID')`
const billed = `(p."invoiceId" IS NOT NULL OR UPPER(COALESCE(p.state,'')) IN ('FACTURADO','FACTURADA'))`
const active = `NOT (${cancelled('b')} OR ${cancelled('p')})`
const pending = `(${active} AND NOT ${billed})`
const exists = (condition: string) =>
  `EXISTS (SELECT 1 FROM @schema."BookingProductGDS" p WHERE p."bookingId"=b.id AND ${condition})`
const fields =
  'b.id,b.code,b.client,b.blanch,b.currency,b."exchangeRate",b.implant,b.seller,b."tiquetPrinter",b.date,b.observation,b.state'
export async function searchBookings(db: DB, user: number, f: URLSearchParams, selected?: number[]) {
  const scope = await access(db, user)
  const args: any[] = [],
    where = ['1=1']
  if (scope.branch) {
    where.push('UPPER(b.blanch) IN (?,?)')
    args.push(norm(scope.code), String(scope.branch))
  }
  const like = (key: string, expr: string) => {
    const value = norm(f.get(key))
    if (!value) return '1=1'
    args.push(value)
    return db.ms ? 'CHARINDEX(?,UPPER(' + expr + '))>0' : 'STRPOS(UPPER(' + expr + '),?)>0'
  }
  where.push(like('client', 'b.client'), like('branch', 'b.blanch'))
  if (f.get('record'))
    where.push('(' + like('record', 'b.code') + ' OR ' + exists(like('record', 'p."reservationCode"')) + ')')
  if (f.get('from')) {
    where.push('CAST(b.date AS DATE)>=CAST(? AS DATE)')
    args.push(f.get('from'))
  }
  if (f.get('to')) {
    where.push('CAST(b.date AS DATE)<=CAST(? AS DATE)')
    args.push(f.get('to'))
  }
  const filters = [like('ticket', 'p.code')]
  if (f.get('airline'))
    filters.push('(' + like('airline', 'p.provider') + ' OR ' + like('airline', 'p.prestadoracode') + ')')
  if (f.get('passenger'))
    filters.push(
      'EXISTS (SELECT 1 FROM @schema."BookingProductPassangerGDS" x WHERE x."bookingProductId"=p.id AND ' +
        like('passenger', `CONCAT(x.firstnm,' ',x.lastnm,' ',x.identification)`) +
        ')',
    )
  const state = f.get('state') || 'pending'
  if (selected) {
    if (!selected.length || selected.length > 100 || !selected.every((i) => Number.isSafeInteger(i) && i > 0))
      throw new ReservationError('Selección inválida o superior a 100 servicios.')
    where.push(exists('p.id IN (' + selected.map(() => '?').join(',') + ')'))
    args.push(...selected)
  } else {
    if (state === 'pending' || state === 'partial') filters.push(pending)
    if (state === 'partial' || state === 'billed') where.push(exists(active + ' AND ' + billed))
    if (state === 'billed') where.push('NOT ' + exists(pending))
    if (state === 'cancelled') where.push('NOT ' + exists(active))
    if (!['cancelled', 'all'].includes(state) || f.get('ticket') || f.get('passenger') || f.get('airline'))
      where.push(exists(filters.join(' AND ')))
  }
  const offset = Math.max(0, Math.min(1000000, parseInt(f.get('page') || '0') || 0)) * 50
  const limit = selected
    ? ''
    : db.ms
      ? ' OFFSET ' + offset + ' ROWS FETCH NEXT 51 ROWS ONLY'
      : ' LIMIT 51 OFFSET ' + offset
  const rows = await db.query(
    `SELECT ${fields} FROM @schema."BookingGDS" b WHERE ${where.join(' AND ')} ORDER BY b.id DESC${limit}`,
    ...args,
  )
  const data = selected ? rows : rows.slice(0, 50)
  if (data.length) {
    const ids = data.map((b) => Number(b.id))
    const products = await db.query(
      `SELECT p.*,i."internalNumber",CASE WHEN ${pending} THEN 1 ELSE 0 END AS available,
            CASE WHEN ${active} THEN 1 ELSE 0 END AS valid
            FROM @schema."BookingProductGDS" p ${selected && db.ms ? 'WITH (UPDLOCK,HOLDLOCK)' : ''}
            JOIN @schema."BookingGDS" b ON p."bookingId"=b.id LEFT JOIN @schema."Invoices" i ON i.id=p."invoiceId"
            WHERE b.id IN (${ids.map(() => '?')}) ORDER BY p.id ${selected && !db.ms ? 'FOR UPDATE OF p' : ''}`,
      ...ids,
    )
    const tables = [
      ['passengers', 'Passanger', 'x.firstnm AS "firstName",x.lastnm AS "lastName",x.identification AS document'],
      ['itinerary', 'Itinerary', 'x.*'],
      ['appliedTaxes', 'Tax', 'x.*'],
      ['variables', 'Variable', 'x.*'],
      ['payments', 'Payment', 'x.code,x.name,x.amount'],
    ]
    const byId = new Map(products.map((p) => [p.id, p]))
    for (const [key, table, columns] of tables) {
      for (const p of products) p[key] = []
      const children = await db.query(
        `SELECT x."bookingProductId" AS parent,${columns}
                FROM @schema."BookingProduct${table}GDS" x JOIN @schema."BookingProductGDS" p ON p.id=x."bookingProductId"
                WHERE p."bookingId" IN (${ids.map(() => '?')}) ORDER BY x.id`,
        ...ids,
      )
      for (const child of children) byId.get(child.parent)?.[key].push(child)
    }
    for (const b of data) {
      b.items = products.filter((p) => p.bookingId === b.id)
      for (const p of b.items) {
        p.itinerary.sort((a: any, c: any) => a.orden - c.orden)
        p.version = hash([fields.split(',').map((k) => b[k.slice(2).replaceAll('"', '')]), p])
        if (!selected) {
          delete p.billingHash
          delete p.billedBy
        }
        Object.assign(p, {
          client: b.client,
          blanch: b.blanch,
          currency: b.currency,
          exchangeRate: b.exchangeRate,
          implant: b.implant,
          bookingCode: b.code,
          reservationCode: p.reservationCode || b.code,
          ticketCode: p.code || '',
        })
      }
    }
  }
  return { data, more: !selected && rows.length > 50, canCreate: scope.create }
}

export async function billBookings(db: DB, user: number, body: any) {
  const lines = body.items.filter((i: any) => i.bookingProductId || i.isGDS)
  const ids = lines.map((i: any) => Number(i.bookingProductId))
  if (new Set(ids).size !== ids.length) throw new ReservationError('Servicio duplicado.')
  const result = await searchBookings(db, user, new URLSearchParams(), ids)
  if (!result.canCreate) throw new ReservationError('Sin permiso de facturación.')
  const index = new Map(result.data.flatMap((b) => b.items).map((p) => [p.id, p]))
  const items = ids.map((id: number) => index.get(id))
  if (items.some((p: any) => !p)) throw new ReservationError('Servicio inexistente o fuera de su sucursal.')
  const signature = hash([user, body])
  const first = items[0]
  if (first.invoiceId && items.every((p: any) => p.invoiceId === first.invoiceId && p.billingHash === signature))
    return { id: first.invoiceId, retry: true, message: 'Factura ya guardada.' }
  const issue = validateSelection(items, body.confirmDifferentPassengers === true)
  if (issue) throw new ReservationError(issue)
  const [client] = await db.query(
    'SELECT id,document,name FROM @schema."Client" WHERE id=?',
    Number(body.clientId),
  )
  const [branch] = await db.query('SELECT id,code FROM @schema."Branch" WHERE id=?', Number(body.branchId))
  if (first.implant) {
    const [implant] = await db.query(
      'SELECT id,code,name FROM @schema."Implant" WHERE id=?',
      Number(body.implantId),
    )
    if (!implant || ![implant.id, implant.code, implant.name].some((v) => norm(v) === norm(first.implant)))
      throw new ReservationError('El implant no corresponde a las reservas.')
  }
  if (
    !client ||
    ![client.id, client.document, client.name].some((v) => norm(v) === norm(first.client)) ||
    !branch ||
    ![branch.id, branch.code].some((v) => norm(v) === norm(first.blanch)) ||
    norm(body.currency) !== norm(first.currency) ||
    Number(body.exchangeRate) !== Number(first.exchangeRate)
  )
    throw new ReservationError('El cliente, sucursal, moneda o tasa no corresponde a las reservas.')
  for (const [n, p] of items.entries()) {
    const line = lines[n]
    const total =
      Number(line.price) * Number(line.quantity) +
      (line.appliedTaxes || []).reduce(
        (sum: number, t: any) =>
          sum + (Number(t.chargeAndTaxId) === Number(line.mainTaxId) ? 0 : Number(t.explicitAmount)),
        0,
      )
    if (
      !line.productId ||
      !line.providerId ||
      !Number.isFinite(total) ||
      Math.abs(total - p.price * p.quantity) > 0.005 ||
      line.bookingVersion !== p.version ||
      Number(line.quantity) !== p.quantity ||
      norm(line.ticketCode) !== norm(p.ticketCode) ||
      norm(line.reservationCode) !== norm(p.reservationCode) ||
      !Array.isArray(line.passengers) ||
      passengerSet(line) !== passengerSet(p) ||
      line.passengers.some(
        (x: any, i: number) =>
          passengerName(x) !== passengerName(p.passengers[i]) ||
          norm(x.document) !== norm(p.passengers[i].document) ||
          norm(x.firstName) !== norm(p.passengers[i].firstName) ||
          norm(x.lastName) !== norm(p.passengers[i].lastName),
      )
    )
      throw new ReservationError(
        'Revise producto, proveedor, pasajeros e importes de ' +
          p.bookingCode +
          '. Si cambió la reserva vuelva a cargarla.',
      )
  }
  const [row] = db.ms
    ? (
        await db.tx
          .request()
          .input('p_data', JSON.stringify(body))
          .input('p_acting_user_id', user)
          .execute('dbo.spInvoicesCrear')
      ).recordset
    : await db.query("CALL public.spInvoicesCrear(?::JSONB, ?::INT, 0::INT, ''::TEXT)", JSON.stringify(body), user)
  const id = Number(row?.p_invoice_id)
  if (!(id > 0) || row?.p_mensaje_resultado?.startsWith('ERROR'))
    throw new ReservationError(row?.p_mensaje_resultado || 'Error al crear factura.')
  const [invoice] = await db.query(
    `SELECT i."totalAmount", COALESCE(i."chargesAndTaxes",0)
       + COALESCE((SELECT SUM(p.price*p.quantity) FROM @schema."InvoicesProduct" p
                   WHERE p."invoiceId"=i.id),0)
       + COALESCE((SELECT SUM(t."explicitAmount") FROM @schema."InvoicesProductTax" t
                   JOIN @schema."InvoicesProduct" p ON p.id=t."invoiceProductId"
                   WHERE p."invoiceId"=i.id AND (t."isMain" IS NULL OR t."isMain"=${db.ms ? 0 : 'false'})),0)
       AS calculated FROM @schema."Invoices" i WHERE i.id=?`,
    id,
  )
  if (
    !invoice ||
    !Number.isFinite(body.totalAmount) ||
    invoice.totalAmount == null ||
    Math.abs(Number(invoice.totalAmount) - body.totalAmount) > 0.005 ||
    Math.abs(Number(invoice.calculated) - body.totalAmount) > 0.005
  ) {
    throw new ReservationError(
      'El total guardado difiere del formulario. Revise la tarifa y los impuestos. Se revirtió la factura.',
    )
  }
  const saved = await db.query(
    'SELECT id,"ticketCode","reservationCode","productId" FROM @schema."InvoicesProduct" WHERE "invoiceId"=? ORDER BY id',
    id,
  )
  if (saved.length !== body.items.length) throw new ReservationError('No se guardaron todas las líneas.')
  for (const [n, p] of items.entries()) {
    const line = lines[n],
      target = saved[body.items.indexOf(line)]
    if (
      norm(target.ticketCode) !== norm(p.ticketCode) ||
      norm(target.reservationCode) !== norm(p.reservationCode) ||
      Number(target.productId) !== Number(line.productId)
    )
      throw new ReservationError('No se pudo verificar el vínculo con la línea de factura.')
    const updated = await db.query(
      `UPDATE @schema."BookingProductGDS" SET state='FACTURADO',"invoiceId"=?,"invoiceProductId"=?,"billedBy"=?,"billingHash"=?
            ${db.ms ? 'OUTPUT inserted.id' : ''} WHERE id=? AND "invoiceId" IS NULL ${db.ms ? '' : 'RETURNING id'}`,
      id,
      target.id,
      user,
      signature,
      p.id,
    )
    if (updated.length !== 1) throw new ReservationError('El servicio ya fue facturado.')
  }
  return { id, retry: false, message: row.p_mensaje_resultado }
}
