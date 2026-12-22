// Ejecutar desde test-booking-invoices.cjs --accounting dentro de su transacción de QA.
const assert = require('node:assert/strict')
const { configure, accountingView, processInvoice } = require('../src/lib/accounting/service')
module.exports = async function setup(db, user, mode, expected, other) {
  const q = db.query
  const sql = require('fs').readFileSync(
    'SQL/' + (db.ms ? 'SqlServer' : 'PostgreSQL') + '/ContabilidadFacturas.sql',
    'utf8',
  )
  for (let i = 0; i < 2; i++) for (const batch of sql.split(/^GO\s*$/gm)) if (batch.trim()) await q(batch)
  await q(
    `UPDATE @schema."Role" SET name='SUPERADMIN QA' WHERE id=(SELECT "roleId" FROM @schema."User" WHERE id=?)`,
    user,
  )
  const real = process.argv.includes('--real-korex')
  if (real) assert.match(process.env.QA_PORT, /^\d+$/)
  Object.assign(process.env, {
    KOREX_ACCOUNTING_SOURCE: (db.ms ? 'sqlserver/' : 'postgresql/') + expected,
    KOREX_ACCOUNTING_URL: real ? 'http://127.0.0.1:' + process.env.QA_PORT : 'http://127.0.0.1:19099',
    KOREX_ACCOUNTING_USER_ID: '1',
    KOREX_WEBHOOK_SECRET: real ? process.env.QA_KEY : 'local-only',
  })
  if (process.argv.includes('--catalog')) return require('./test-account-catalog.cjs')(db, user)
  const auto = mode === 'different'
  const cfg = {
    mode: auto ? 'auto' : 'review',
    company: 1,
    document: 'FV',
    receivable: '1305',
    sales: '4100',
    center: real ? 'QA' : '',
    rules: auto ? { ['tax:' + (other.code || other.id)]: { account: '2408' } } : {},
  }
  const view = await accountingView(db, user, 0)
  const origin = process.env.KOREX_ACCOUNTING_SOURCE
  process.env.KOREX_ACCOUNTING_SOURCE = (db.ms ? 'postgresql/' : 'sqlserver/') + expected
  await assert.rejects(configure(db, user, { revision: view.revision, config: cfg }), /no coincide/)
  process.env.KOREX_ACCOUNTING_SOURCE = origin
  await configure(db, user, { revision: view.revision, config: cfg })
  return async (id) => {
    const load = async () => (await accountingView(db, user, id)).detail
    const act = (cmd, automatic = false) => processInvoice(user, id, cmd, automatic, async (_, fn) => fn(db))
    if (real) {
      const state = await act({}, true)
      let d = await load()
      const send = (account) =>
        act({
          action: 'send',
          revision: d.revision,
          version: d.version,
          lines: d.voucher.lines.map((l) => ({ ...l, account: l.account || account })),
        })
      if (auto) {
        assert.equal(state.phase, 'UNKNOWN', JSON.stringify(state))
        await assert.rejects(send(), /conciliación/)
        const result = await act({ action: 'lookup', revision: d.revision })
        assert.equal(result.phase, 'POSTED', JSON.stringify(result))
      } else {
        assert.equal(state.phase, 'ERROR')
        const bad = await send('99999')
        assert.match(bad.note, /auxiliar/, JSON.stringify(bad))
        d = await load()
        const ok = await act({
          action: 'send',
          revision: d.revision,
          version: d.version,
          lines: d.voucher.lines.map((l) => ({ ...l, account: l.account === '99999' ? '2408' : l.account })),
        })
        assert.equal(ok.phase, 'POSTED', JSON.stringify(ok))
      }
      d = await load()
      assert.equal(d.phase, 'POSTED')
      assert.ok(d.receipt.number && d.receipt.id)
      await assert.rejects(send())
      console.log('Origen confirmado', d.receipt.number, d.receipt.status, d.voucher.amount)
      return
    }
    const original = global.fetch
    const calls = []
    global.fetch = async (url, req) => {
      calls.push({ url, req })
      const ok = calls.length > 1
      if (auto && ok) {
        const entry = JSON.parse(req.body).entries[0]
        const amount = entry.lines.reduce((sum, l) => sum + l.debit, 0)
        return Response.json({
          success: true,
          totalRows: 1,
          successRows: 1,
          failedRows: 0,
          receipt: {
            status: 'POSTED',
            id: 'QA-2',
            number: 'FV-2',
            companyId: 1,
            documentTypeCode: 'FV',
            externalId: entry.externalId,
            totalDebit: amount,
            totalCredit: amount,
          },
        })
      }
      return Response.json(
        auto
          ? {}
          : {
              success: ok,
              totalRows: 1,
              successRows: +ok,
              failedRows: +!ok,
              errors: [{ error: 'Cuenta inválida' }],
            },
      )
    }
    try {
      const state = await act({}, true)
      let d = await load()
      const send = () =>
        act({
          action: 'send',
          revision: d.revision,
          version: d.version,
          lines: d.voucher.lines.map((l) => ({ ...l, account: l.account || '2408' })),
        })
      if (auto) {
        assert.equal(state.phase, 'UNKNOWN', JSON.stringify(state))
        await assert.rejects(send(), /conciliación/)
        assert.equal(calls.length, 1)
        await act({ action: 'reconcile', revision: d.revision, absent: true, reason: 'Sin registro en QA' })
        d = await load()
        assert.equal((await send()).phase, 'POSTED')
        assert.equal(calls[0].req.headers['Idempotency-Key'], calls[1].req.headers['Idempotency-Key'])
      } else {
        assert.equal(state.phase, 'ERROR')
        assert.equal(calls.length, 0)
        const rejection = await send()
        assert.equal(rejection.note, 'Cuenta inválida', JSON.stringify(rejection))
        await assert.rejects(send(), /cambió/)
        d = await load()
        assert.equal((await send()).phase, 'RECEIVED')
        d = await load()
        await assert.rejects(send(), /conciliación/)
        assert.equal(
          (
            await act({
              action: 'reconcile',
              revision: d.revision,
              amount: d.voucher.amount,
              confirmed: true,
              remoteId: '123',
              number: 'FV-123',
              reason: 'Prueba verificada',
            })
          ).phase,
          'POSTED',
        )
        d = await load()
        assert.ok(d.events.length >= 5)
        await assert.rejects(send())
        assert.equal(calls.length, 2)
      }
      for (const { url, req } of calls) {
        assert.ok(url.startsWith('http://127.0.0.1:19099/'))
        assert.equal(
          req.headers['x-korex-signature'],
          require('crypto').createHmac('sha256', 'local-only').update(req.body).digest('hex'),
        )
      }
    } finally {
      global.fetch = original
    }
  }
}
