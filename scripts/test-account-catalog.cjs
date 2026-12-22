const assert = require('node:assert/strict')
const {
  catalogDestination,
  accountingView,
  validateTemplate,
  configure,
  processInvoice,
} = require('../src/lib/accounting/service')
const { planAccounts, queryCatalog } = require('../src/lib/accounting/posting')

module.exports = async (db, user) => {
  const run = async (_, fn) => fn(db)
  const prefix = process.env.QA_ACCOUNT_PREFIX
  assert.match(prefix, /^QAP[a-f0-9]{8}$/)
  const dest = await catalogDestination(db, user)
  const query = (filter) => planAccounts(dest, 1, filter)
  const first = await query({ search: prefix.toLowerCase() })
  assert.equal(first.accounts.length, 20)
  assert.equal(first.more, true)
  assert.equal(first.accounts[0].requiresCostCenter, true)
  assert.equal(first.accounts[0].requiresThirdParty, true)
  const last = await query({ search: prefix, after: first.accounts.at(-1).code })
  assert.deepEqual(
    last.accounts.map((a) => a.code),
    [prefix + '21', prefix + '22'],
  )
  assert.equal(last.more, false)
  assert.equal((await query({ search: prefix + ' auxiliar 22' })).accounts[0].code, prefix + '22')
  assert.equal((await query({ search: prefix + '%' })).accounts.length, 0)
  assert.deepEqual((await query({ codes: [prefix + '23', prefix + '24'] })).accounts, [])
  await assert.rejects(planAccounts(dest, 2, {}), /rechazó/)
  const lookup = (kind, filter) => queryCatalog(dest, 1, filter, kind)
  for (const [kind, label] of [
    ['thirdParty', 'Turismo'],
    ['center', 'Oficina'],
    ['document', 'Venta'],
  ]) {
    const page = await lookup(kind, { search: prefix })
    assert.equal(page.items.length, 20)
    assert.equal(page.more, true)
    const rest = await lookup(kind, { search: prefix, after: page.items.at(-1).code })
    assert.equal(rest.items.length, kind === 'document' ? 2 : 3)
    assert.equal(rest.more, false)
    assert.equal((await lookup(kind, { search: prefix + ' ' + label + ' 22' })).items[0].code, prefix + '22')
    assert.deepEqual((await lookup(kind, { codes: [prefix + '24'] })).items, [])
    await assert.rejects(queryCatalog(dest, 2, {}, kind), /rechazó/)
  }
  assert.deepEqual((await lookup('document', { codes: [prefix + '23'] })).items, [])
  await assert.rejects(lookup('unknown', {}), /inválido/)
  const cfg = {
    mode: 'review',
    company: 1,
    document: 'FV',
    center: 'QA',
    receivable: '1305',
    sales: '4100',
    charges: '4100',
    rules: {
      'tax:IVA': { account: '2408', thirdParty: 'QA01', center: 'QA' },
      'product:HTL': { account: '4100' },
    },
  }
  const view = await accountingView(db, user, 0)
  await assert.rejects(validateTemplate(user, { ...cfg, sales: prefix + '23' }, run), /sin movimiento/)
  await assert.rejects(validateTemplate(user, { ...cfg, receivable: prefix + '24' }, run), /inactivas/)
  await assert.rejects(validateTemplate(user, { ...cfg, document: prefix + '23' }, run), /numeración/)
  await assert.rejects(validateTemplate(user, { ...cfg, center: prefix + '24' }, run), /Centro de costo/)
  await assert.rejects(
    validateTemplate(user, { ...cfg, rules: { 'tax:IVA': { account: '2408', thirdParty: prefix + '24' } } }, run),
    /Tercero/,
  )
  const binding = await validateTemplate(user, cfg, run)
  await configure(db, user, { revision: view.revision, config: cfg }, binding)
  const saved = await accountingView(db, user, 0)
  assert.equal(saved.config.receivable, '1305')
  assert.equal(saved.config.rules['tax:IVA'].account, '2408')
  assert.equal(saved.config.rules['product:HTL'].account, '4100')
  assert.equal(saved.config.center, 'QA')
  assert.equal(saved.config.document, 'FV')
  assert.equal(saved.config.rules['tax:IVA'].thirdParty, 'QA01')
  assert.equal(saved.config.rules['tax:IVA'].center, 'QA')
  return async (id) => {
    const load = async () => (await accountingView(db, user, id)).detail
    const detail = await load()
    const lines = detail.voucher.lines.map((l) => ({
      ...l,
      account: l.account || '2408',
      thirdParty: prefix + '01',
      center: prefix + '02',
    }))
    const act = (cmd) => processInvoice(user, id, cmd, false, run)
    const result = await act({
      action: 'save',
      revision: detail.revision,
      version: detail.version,
      lines,
      document: prefix + '03',
    })
    assert.equal(result.phase, 'PENDING')
    const after = await load()
    assert.equal(after.voucher.document, prefix + '03')
    assert.ok(after.voucher.lines.every((l) => l.thirdParty === prefix + '01' && l.center === prefix + '02'))
    assert.equal((await accountingView(db, user, 0)).config.document, 'FV')
    console.log('Catálogos, filtros, aislamiento, plantilla y corrección por factura OK')
  }
}
