const fs = require('fs')
require('dotenv').config({ quiet: true })
const ts = require('typescript'),
  assert = require('node:assert/strict')
require.extensions['.ts'] = (module, file) =>
  module._compile(
    ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText,
    file,
  )
const { getSQLServerConnection } = require('../src/lib/sqlserver.ts')
const { adapter } = require('../src/lib/agency-db.ts')
const { decryptUrlPasswords } = require('../src/lib/security.ts')
function dbUrl(name) {
  const url = new URL(decryptUrlPasswords(process.env.DATABASE_URL_POSTGRES))
  url.pathname = '/' + name
  return url.href
}

assert.ok(['pg', 'sql'].includes(process.argv[2]))
const ms = process.argv[2] === 'sql',
  name = ms ? 'Korex_Pruebas' : 'korex_reservas_qa_615z'
process.env.DATABASE_PROVIDER = ms ? 'sqlserver' : 'postgresql'
process.env.DATABASE_URL = ms ? process.env.DATABASE_URL_SQLSERVER : dbUrl(name)
if (ms) delete process.env.DATABASE_URL_POSTGRES
else {
  process.env.DATABASE_URL_POSTGRES = process.env.DATABASE_URL
  delete process.env.DATABASE_URL_SQLSERVER
}
process.env.KOREX_DISABLE_ZEUS_AUTO_EXPORT = '1'
delete process.env.KOREX_ACCOUNTING_SOURCE
const lic = require('../src/lib/license.ts'),
  t = lic.resolveLicenseTarget()
assert.equal(t.destination.database, name)

async function run() {
  const c = ms ? await getSQLServerConnection() : new (require('pg').Client)({ connectionString: dbUrl(name) })
  if (!ms) await c.connect()
  const tx = ms ? c.transaction() : { $queryRawUnsafe: async (q, ...args) => (await c.query(q, args)).rows }
  await (ms ? tx.begin() : c.query('BEGIN'))
  try {
    const q = adapter(ms, tx).query
    assert.equal((await q(ms ? 'select DB_NAME() as db' : 'select current_database() as db'))[0].db, name)
    const tag = process.env.QA_TAG,
      task = process.argv[3]
    assert.ok(['seed', 'verify', 'clean'].includes(task))
    assert.match(tag, /^QAC[A-Z0-9]{6}$/)
    const prefix = tag + '%'
    const products = () =>
      q(
        'SELECT id,code,description,"accountingClassificationId","accountingTreatment","incomeAccount","costAccount","thirdPartyAccount" FROM @schema."Product" WHERE code LIKE ? ORDER BY code',
        prefix,
      )
    const classes = () =>
      q(
        'SELECT id,code,name,treatment,"incomeAccount","costAccount","thirdPartyAccount" FROM @schema."AccountingClassification" WHERE code LIKE ? ORDER BY code',
        prefix,
      )
    if (task === 'seed') {
      assert.equal((await products()).length + (await classes()).length, 0)
      for (const suffix of ['A1', 'A2', 'B1', 'B2', 'ZZ']) {
        const code = tag + suffix
        await q(
          'INSERT INTO @schema."Product" (code,type,description,"basePrice","isActive") VALUES (?,?,?,?,?)',
          code,
          'SERVICIO',
          '000 ' + code,
          100,
          ms ? 1 : true,
        )
      }
    } else if (task === 'clean') {
      for (const p of await products()) {
        assert.ok(['A1', 'A2', 'B1', 'B2', 'ZZ'].includes(p.code.slice(tag.length)))
        assert.equal(p.description, '000 ' + p.code)
        await q('DELETE FROM @schema."Product" WHERE id=? AND code=?', p.id, p.code)
      }
      for (const r of await classes()) {
        assert.ok(
          [tag + 'A', tag + 'B'].includes(r.code) &&
            ['Prueba ' + r.code, 'Prueba ' + r.code + ' editada'].includes(r.name),
        )
        assert.equal(
          (await q('SELECT id FROM @schema."Product" WHERE "accountingClassificationId"=?', r.id)).length,
          0,
        )
        await q('DELETE FROM @schema."AccountingClassification" WHERE id=? AND code=?', r.id, r.code)
      }
      assert.equal((await products()).length + (await classes()).length, 0)
    }
    if (task === 'verify') {
      const ps = await products(),
        cs = await classes()
      assert.equal(ps.length, 5)
      assert.equal(cs.length, 2)
      for (const [i, suffix] of ['A', 'B'].entries()) {
        const code = tag + suffix,
          cls = cs.find((x) => x.code === code)
        const expected = [i ? 'INTERMEDIARY' : 'MIXED', '41001' + i, '61001' + i, '28001' + i]
        assert.equal(cls.name, 'Prueba ' + code + ' editada')
        assert.deepEqual([cls.treatment, cls.incomeAccount, cls.costAccount, cls.thirdPartyAccount], expected)
        for (const n of ['1', '2']) {
          const p = ps.find((x) => x.code === code + n)
          assert.deepEqual(
            [
              p.accountingClassificationId,
              p.accountingTreatment,
              p.incomeAccount,
              p.costAccount,
              p.thirdPartyAccount,
            ],
            [cls.id, ...expected],
          )
        }
        console.log(name, code, cls.id, expected, '2 productos OK')
      }
      const z = ps.find((x) => x.code === tag + 'ZZ')
      assert.deepEqual(
        [z.accountingClassificationId, z.accountingTreatment, z.incomeAccount, z.costAccount, z.thirdPartyAccount],
        [null, null, null, null, null],
      )
      console.log('Control intacto')
    }
    await (ms ? tx.commit() : c.query('COMMIT'))
    console.log(task, 'OK')
  } catch (e) {
    await (ms ? tx.rollback() : c.query('ROLLBACK'))
    throw e
  } finally {
    await (ms ? c.close() : c.end())
  }
}
run()
  .then(() => process.exit())
  .catch((e) => {
    console.error(e.message)
    process.exit(1)
  })
