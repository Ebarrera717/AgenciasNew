// QA_POSTGRES_DB and QA_SQLSERVER_DB must name existing, migrated test databases.
// Always rolls back. Identity sequences may advance. Never calls export services.
require('dotenv').config({ quiet: true })
const ts = require('typescript'),
  fs = require('fs'),
  assert = require('node:assert/strict')
require.extensions['.ts'] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText,
    file,
  )
const { getSQLServerConnection } = require('../src/lib/sqlserver.ts')
const { adapter, billBookings, searchBookings } = require('../src/lib/booking-db.ts')
const { decryptUrlPasswords } = require('../src/lib/security.ts')
function dbUrl(name) {
  const url = new URL(decryptUrlPasswords(process.env.DATABASE_URL_POSTGRES))
  url.pathname = '/' + name
  return url.href
}
async function run(ms, mode, nested = false) {
  const expected = process.env[ms ? 'QA_SQLSERVER_DB' : 'QA_POSTGRES_DB']
  if (!expected || !/(^|_)(test|qa|pruebas)(_|$)/i.test(expected))
    throw Error('Indique una base de pruebas explícita')
  const c = ms ? await getSQLServerConnection() : new (require('pg').Client)({ connectionString: dbUrl(expected) })
  if (!ms) await c.connect()
  const tx = ms ? c.transaction() : { $queryRawUnsafe: async (q, ...args) => (await c.query(q, args)).rows }
  let open = false
  try {
    const start = async () => {
      if (ms) await tx.begin()
      else await c.query('BEGIN')
      open = true
    }
    const db = adapter(ms, tx),
      q = db.query
    await start()
    assert.equal((await q(ms ? 'select DB_NAME() as db' : 'select current_database() as db'))[0].db, expected)
    const active = ms ? '1' : 'true'
    const [u] = await q('select id,"branchId" from @schema."User" where "isActive"=' + active + ' order by id')
    if (process.argv.includes('--catalog')) {
      assert.ok(process.argv.includes('--real-korex'))
      assert.ok(process.argv.includes('--accounting'))
    }
    const [br] = await q(
      'select id,code from @schema."Branch" where "isActive"=' +
        active +
        (u.branchId ? ' and id=' + Number(u.branchId) : '') +
        ' order by id',
    )
    const [cl] = await q('select id,document from @schema."Client" where "isActive"=' + active + ' order by id')
    if (process.argv.includes('--real-korex')) {
      cl.document = 'QA01'
      await q('UPDATE @schema."Client" SET document=? WHERE id=?', cl.document, cl.id)
    }
    const [pv] = await q(
      'select id,code from @schema."Provider" where "isActive"=' + active + ' and code is not null order by id',
    )
    const [prod] = await q('select id from @schema."Product" where "isActive"=' + active + ' order by id')
    const nonce = require('crypto').randomInt(10000000, 99999999)
    const prefix = 'QAR' + nonce
    const [tar, other] = await q(
      'SELECT id,code FROM @schema."ChargeAndTax" ORDER BY CASE WHEN code=\'TAR\' THEN 0 ELSE 1 END,id',
    )
    assert.ok(tar && other, 'Se requieren dos conceptos de impuestos')
    async function insert(t, fields, vals) {
      return (
        await q(
          'INSERT INTO @schema."' +
            t +
            '" (' +
            fields.map((k) => '"' + k + '"').join(',') +
            ') ' +
            (ms ? 'OUTPUT inserted.id' : '') +
            ' VALUES (' +
            vals.map(() => '?') +
            ') ' +
            (ms ? '' : 'RETURNING id'),
          ...vals,
        )
      )[0].id
    }
    for (let n = 1; n <= 4; n++) {
      const id = await insert(
        'BookingGDS',
        ['code', 'type', 'blanch', 'currency', 'exchangeRate', 'tiquetPrinter', 'seller', 'client'],
        [prefix + n, 'GDS', br.code, 'COP', 1, 'QA', 'QA', cl.document],
      )
      const pid = await insert(
        'BookingProductGDS',
        ['bookingId', 'code', 'quantity', 'price', 'type', 'description', 'provider'],
        [
          id,
          '9751' + nonce + n,
          n === 2 ? 2 : 1,
          n === 2 ? 100000 : n * 100000,
          'flight',
          'Bogo - Cali ' + n,
          pv.code,
        ],
      )
      await insert(
        'BookingProductPassangerGDS',
        ['bookingProductId', 'firstnm', 'lastnm', 'identification'],
        [pid, n < 3 ? 'Ana' : 'Luis', 'Prueba', n === 3 ? 'QA002' : 'QA001'],
      )
    }
    const find = async (params) =>
      (await searchBookings(db, u.id, new URLSearchParams('record=' + prefix + '&' + params))).data
        .flatMap((b) => b.items)
        .sort((a, b) => a.id - b.id)
    const ps = await find('')
    assert.equal(ps.length, 4)
    assert.equal((await find('passenger=QA001')).length, 3)
    const body = (ns, confirm = false) => ({
      clientId: String(cl.id),
      branchId: String(br.id),
      currency: 'COP',
      exchangeRate: 1,
      totalAmount: ns.reduce((a, n) => a + ps[n].price * ps[n].quantity, 0),
      date: new Date().toISOString().slice(0, 10),
      serie: 'QAT',
      consecutivo: String(nonce),
      confirmDifferentPassengers: confirm,
      items: ns.map((i) => ({
        ...ps[i],
        id: undefined,
        price: ps[i].price - 5000 / ps[i].quantity,
        mainTaxId: tar.id,
        appliedTaxes: [
          { chargeAndTaxId: tar.id, explicitAmount: ps[i].price * ps[i].quantity - 5000 },
          { chargeAndTaxId: other.id, explicitAmount: 5000 },
        ],
        bookingProductId: ps[i].id,
        bookingVersion: ps[i].version,
        providerId: String(pv.id),
        productId: String(prod.id),
        serviceType: 'Tiquete',
        passengers: ps[i].passengers.map((x) => ({ ...x, name: x.firstName + ' ' + x.lastName })),
        payments: [],
        itinerariesItineraryList: [],
        variables: [],
      })),
    })
    if (!ms && mode === 'same' && process.argv.includes('--test-fees')) {
      const products = await q(`SELECT id,code FROM public."Product" WHERE code IN ('TKTN','TAN')`)
      const ticket = products.find(p => p.code === 'TKTN').id
      const fee = products.find(p => p.code === 'TAN').id
      const sale = body([0])
      const line = { ...sale.items[0], productId: ticket, reservationCode: prefix + '1' }
      const charge = { ...line, productId: fee }
      const call = async items => (await q(
        "CALL public.spInvoicesCrear(?::JSONB, ?::INT, 0::INT, ''::TEXT)",
        JSON.stringify({ ...sale, totalAmount: items.length * 100000, items }), u.id
      ))[0]
      for (const invalid of [[line,line],[line,charge,charge],[line,{...charge,reservationCode:prefix+'2'}]]) {
        await c.query('SAVEPOINT duplicate_test')
        const rejected = await call(invalid)
        assert.match(rejected.p_mensaje_resultado, /ya está facturado/)
        await c.query('ROLLBACK TO SAVEPOINT duplicate_test')
      }
      const ok = await call([line,charge])
      assert.ok(ok.p_invoice_id > 0, ok.p_mensaje_resultado)
      const repeat = await call([line])
      assert.match(repeat.p_mensaje_resultado, /ya está facturado/)
      console.log('PostgreSQL OK: tarifa asociada, duplicados y factura anterior')
      return
    }
    if (process.argv.includes('--catalog')) {
      const check = await require('./test-accounting.cjs')(db, u.id, mode, expected, other)
      const sale = await billBookings(db, u.id, body([0, 1]))
      return await check(sale.id)
    }
    await assert.rejects(billBookings(db, u.id, body([0, 3])), /nombres diferentes/)
    await assert.rejects(billBookings(db, u.id, body([0, 3], true)), /nombres diferentes/)
    const disguised = body([0, 3], true)
    disguised.items[1].passengers = disguised.items[0].passengers
    await assert.rejects(billBookings(db, u.id, disguised), /nombres diferentes/)
    const edited = body([0, 1], true)
    Object.assign(edited.items[1].passengers[0], { firstName: 'Eva', name: 'Eva Prueba' })
    await assert.rejects(billBookings(db, u.id, edited), /nombres diferentes/)
    const changedDocument = body([0, 1], true)
    changedDocument.items[1].passengers[0].document = 'QA002'
    await assert.rejects(billBookings(db, u.id, changedDocument), /no coinciden/)
    const stale = body([0, 1], true)
    const updateName = (name) =>
      q('UPDATE @schema."BookingProductPassangerGDS" SET firstnm=? WHERE "bookingProductId"=?', name, ps[1].id)
    await updateName('Eva')
    await assert.rejects(billBookings(db, u.id, stale), /nombres diferentes/)
    await updateName('Ana')
    assert.equal((await find('')).length, 4)
    assert.equal((await find('state=billed')).length, 0)
    const falseConfirmation = body([0, 2])
    falseConfirmation.confirmDifferentPassengers = 'false'
    await assert.rejects(billBookings(db, u.id, falseConfirmation), /pasajeros son diferentes/)
    await assert.rejects(billBookings(db, u.id, body([0, 2])), /pasajeros son diferentes/)
    let payload = mode === 'different' ? body([0, 2], true) : body([0, 1])
    if (mode === 'incorrectTotal') {
      await assert.rejects(
        billBookings(db, u.id, { ...payload, totalAmount: payload.totalAmount * 2 }),
        /total guardado difiere/,
      )
      console.log(ms ? 'SQL Server' : 'PostgreSQL', mode, 'OK')
      return
    }
    const check = process.argv.includes('--accounting')
      ? await require('./test-accounting.cjs')(db, u.id, mode, expected, other)
      : null
    const r = process.argv.includes('--visual')
      ? await require('./qa-booking-screen.cjs')({
          u,
          nested,
          ms,
          mode,
          prefix,
          cl,
          br,
          prod,
          pv,
          tar,
          other,
          search: (params) => searchBookings(db, u.id, params),
          save: async (data) => {
            assert.deepEqual(
              data.items.map((i) => i.bookingProductId).sort(),
              payload.items.map((i) => i.bookingProductId).sort(),
            )
            payload = data
            return billBookings(db, u.id, data)
          },
        })
      : await billBookings(db, u.id, payload)
    if (check) await check(r.id)
    assert.equal((await billBookings(db, u.id, payload)).retry, true)
    assert.equal((await find('')).length, 2)
    assert.equal((await find('state=billed')).length, 2)
    const [saved] = await q('SELECT "totalAmount" FROM @schema."Invoices" WHERE id=?', r.id)
    assert.equal(Number(saved.totalAmount), mode === 'different' ? 400000 : 300000)
    assert.equal(
      (
        await q(
          'SELECT x.document FROM @schema."InvoicesProductPasenger" x JOIN @schema."InvoicesProduct" p ON p.id=x."invoiceProductId" WHERE p."invoiceId"=? AND x.document=?',
          r.id,
          'QA001',
        )
      ).length,
      mode === 'different' ? 1 : 2,
    )
    const persisted = await q(
      'SELECT x.document FROM @schema."InvoicesProductPasenger" x JOIN @schema."InvoicesProduct" p ON p.id=x."invoiceProductId" WHERE p."invoiceId"=?',
      r.id,
    )
    assert.deepEqual(persisted.map((row) => row.document).sort(), [
      'QA001',
      mode === 'different' ? 'QA002' : 'QA001',
    ])
    console.log(
      ms ? 'SQL Server' : 'PostgreSQL',
      mode,
      process.argv.includes('--visual') ? (nested ? 'Facturas' : 'Reservas') : 'API',
      'OK',
      saved.totalAmount,
    )
  } finally {
    if (open && !tx._aborted) await (ms ? tx.rollback() : c.query('ROLLBACK'))
    await (ms ? c.close() : c.end())
  }
}
async function main() {
  if (process.argv.includes('--visual')) {
    assert.equal(process.argv.length, 3, 'Ejecute --visual sin otras opciones')
    assert.ok(process.env.QA_IMAGES, 'Indique la carpeta de capturas QA_IMAGES')
  }
  for (const ms of process.argv.includes('--real-korex') ? [process.env.QA_ENGINE === 'sqlserver'] : [false, true])
    for (const mode of process.argv.includes('--catalog') ? ['same'] : ['same', 'different', 'incorrectTotal'])
      for (const nested of process.argv.includes('--visual') && mode !== 'incorrectTotal'
        ? [false, true]
        : [false])
        await run(ms, mode, nested)
}
main()
  .then(() => {
    if (process.argv.includes('--visual') || process.argv.includes('--real-korex')) process.exit(0)
  })
  .catch((e) => {
    console.error(e.stack)
    if (process.argv.includes('--visual') || process.argv.includes('--real-korex')) process.exit(1)
    process.exitCode = 1
  })
