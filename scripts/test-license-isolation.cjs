// node scripts/test-license-isolation.cjs [--integration]
// Live tests require explicit test database names and always roll back the activation.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const crypto = require('node:crypto')
const store = require('./license-store')
const { resolveLicenseTarget: resolve, withLicenseSession: session } = store
const pg = 'postgresql://qa:dummy@localhost:5432/qa_pg'
const sql = 'sqlserver://localhost:1433;database=qa_ms;user=qa;password=dummy'
const urls = { DATABASE_URL_SQLSERVER: sql, DATABASE_URL_POSTGRES: pg }
function unit() {
  for (const [provider, url, name] of [
    ['postgresql', pg, 'qa_pg'],
    ['sqlserver', sql, 'qa_ms'],
  ]) {
    const env = { ...urls, DATABASE_PROVIDER: provider }
    const t = resolve(env)
    assert.equal(t.destination.provider, provider)
    assert.equal(t.destination.database, name)
    assert.equal(resolve({ DATABASE_URL: url }).destination.id, t.destination.id)
    assert.equal(resolve({ ...env, DATABASE_URL: url }).destination.id, t.destination.id)
    assert.ok(!JSON.stringify(t).includes('dummy'))
    assert.throws(() => resolve({ ...env, DATABASE_URL: url.replace(name, 'different') }))
    assert.throws(() => resolve({ ...env, DATABASE_URL: url === pg ? sql : pg }))
    assert.notEqual(resolve({ DATABASE_URL: url.replace('localhost', 'other') }).destination.id, t.destination.id)
  }
  for (const e of [
    {},
    urls,
    { ...urls, DATABASE_PROVIDER: 'mysql' },
    { DATABASE_PROVIDER: 'postgresql', DATABASE_URL: sql },
    { DATABASE_PROVIDER: 'sqlserver', DATABASE_URL: pg },
    { DATABASE_PROVIDER: 'sqlserver', DATABASE_URL_POSTGRES: pg },
    { DATABASE_URL: pg + '?database=wrong' },
    { DATABASE_URL: pg.replace('qa_pg', '') },
    { DATABASE_URL: sql.replace('database=qa_ms;', '') },
    { DATABASE_URL: sql + ';database=wrong' },
  ]) {
    assert.throws(() => resolve(e), store.LicenseDestinationError)
  }
  console.log('OK: selección explícita, URLs simultáneas, ambigüedad y destinos alterados')
}
async function integration() {
  require('dotenv').config({ quiet: true })
  const names = [process.env.QA_POSTGRES_DB, process.env.QA_SQLSERVER_DB]
  assert.ok(
    names.every((n) => n && /(^|_)(qa|test|pruebas)(_|$)/i.test(n) && /^[a-z0-9_]+$/i.test(n)),
    'Defina QA_POSTGRES_DB y QA_SQLSERVER_DB para bases de pruebas existentes.',
  )
  const pgUrl = new URL(process.env.DATABASE_URL_POSTGRES)
  pgUrl.pathname = '/' + names[0]
  const active = { DATABASE_URL_POSTGRES: pgUrl.href, DATABASE_URL_SQLSERVER: process.env.DATABASE_URL_SQLSERVER }
  const configs = ['postgresql', 'sqlserver'].map((provider, i) => ({
    ...active,
    DATABASE_PROVIDER: provider,
    DATABASE_URL: i ? active.DATABASE_URL_SQLSERVER : active.DATABASE_URL_POSTGRES,
  }))
  const targets = configs.map(resolve)
  assert.deepEqual(
    targets.map((t) => t.destination.database),
    names,
  )
  const snapshot = () =>
    Promise.all(
      targets.map((t) =>
        session(t, async (s) =>
          crypto
            .createHash('sha256')
            .update(JSON.stringify(Object.entries(await s.read()).sort()))
            .digest('hex'),
        ),
      ),
    )
  const initial = await snapshot()
  const ts = require('typescript')
  const extension = require.extensions['.ts']
  const root = require('node:path').resolve(__dirname, '../src').replaceAll('\\', '/')
  require.extensions['.ts'] = (mod, file) =>
    mod._compile(
      ts.transpileModule(fs.readFileSync(file, 'utf8').replaceAll("'@/", "'" + root + '/'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      }).outputText,
      file,
    )
  process.env.LICENSE_SECRET = crypto.randomBytes(40).toString('hex')
  const payload = Buffer.from(
    JSON.stringify({ c: 'Test de aislamiento', n: 'QA', e: '2001-01-01', i: '2000-01-01' }),
  ).toString('base64url')
  const key = [
    'KOR1',
    payload,
    crypto.createHmac('sha256', process.env.LICENSE_SECRET).update(payload).digest('hex'),
  ].join('.')
  const rollback = new Error('QA_ROLLBACK')
  let expected,
    writeCount = 0
  const connections = []
  const restore = []
  for (const [provider, driver] of [
    ['sqlserver', require('mssql').ConnectionPool.prototype],
    ['postgresql', require('pg').Client.prototype],
  ]) {
    const connect = driver.connect
    driver.connect = function (...args) {
      connections.push(provider)
      return connect.apply(this, args)
    }
    restore.push(() => {
      driver.connect = connect
    })
  }
  // Abort before the real driver's commit, after reading back all four parameters.
  store.withLicenseSession = async (t, run, env) => {
    assert.equal(t.destination.id, expected.destination.id)
    return session(
      t,
      async (s) => {
        let written = false
        const result = await run({
          read: s.read,
          write: async (values, actor) => {
            written = true
            await s.write(values, actor)
            const after = await s.read()
            for (const code of Object.keys(values)) assert.ok(after[code] === values[code], code)
          },
        })
        if (written) {
          writeCount++
          throw rollback
        }
        return result
      },
      env,
    )
  }
  try {
    const cli = require('./activar-licencia')
    const web = require('../src/lib/license.ts')
    const api = require('../src/app/api/config/license/route.ts')
    const post = (destinationId, actor = 1) =>
      api.POST(
        new Request('http://localhost/api/config/license', {
          method: 'POST',
          headers: { 'X-User-Id': String(actor) },
          body: JSON.stringify({ licenseKey: key, destinationId }),
        }),
      )
    for (const i of [0, 1, 0]) {
      const env = configs[i]
      Object.assign(process.env, env)
      expected = targets[i]
      let actor = 1
      if (!i) {
        const pg = new (require('pg').Client)({
          connectionString: require('../src/lib/security.ts').decryptUrlPasswords(env.DATABASE_URL),
        })
        await pg.connect()
        try {
          const check = await pg.query('SELECT current_database() AS db, min(id) AS actor FROM public."User"')
          assert.equal(check.rows[0].db, names[i])
          actor = check.rows[0].actor
          assert.ok(actor)
        } finally {
          await pg.end()
        }
      }
      assert.equal(resolve(cli.configuration()).destination.id, expected.destination.id)
      connections.length = 0
      const status = await api.GET()
      assert.equal(status.status, 200)
      assert.deepEqual((await status.json()).destination, expected.destination)
      assert.deepEqual(connections, [expected.destination.provider])
      connections.length = 0
      assert.equal((await post(undefined)).status, 409)
      assert.equal((await post(targets[1 - i].destination.id)).status, 409)
      assert.equal(
        (
          await post(
            resolve({
              ...env,
              DATABASE_URL: undefined,
              [i ? 'DATABASE_URL_SQLSERVER' : 'DATABASE_URL_POSTGRES']: env.DATABASE_URL.replace(
                names[i],
                'other_qa',
              ),
            }).destination.id,
          )
        ).status,
        409,
      )
      await assert.rejects(
        web.applyLicenseKey(key, undefined, undefined, undefined, targets[1 - i].destination.id),
        /destino cambió/,
      )
      assert.deepEqual(connections, [])
      for (const write of [
        () => cli.main([key]),
        () => web.applyLicenseKey(key, undefined, undefined, undefined, expected.destination.id),
      ]) {
        const previous = writeCount
        connections.length = 0
        await assert.rejects(write(), store.LicenseDestinationError)
        assert.equal(writeCount, previous + 1)
        assert.deepEqual(connections, [expected.destination.provider])
        assert.deepEqual(await snapshot(), initial)
      }
      const prior = writeCount
      connections.length = 0
      const aborted = await post(expected.destination.id, actor)
      assert.equal(aborted.status, 409)
      assert.equal(writeCount, prior + 1)
      assert.deepEqual(connections, [expected.destination.provider])
      assert.deepEqual(await snapshot(), initial)
      const mismatch = {
        destination: { ...expected.destination, database: 'unexpected' },
        config: expected.config,
      }
      await assert.rejects(
        session(mismatch, () => assert.fail('Destino incorrecto aceptado')),
        /no coincide/,
      )
      console.log(
        'OK:',
        names[i],
        'lectura, activación CLI y web, cambio de base, rollback y huellas de ambas bases',
      )
    }
  } finally {
    for (const reset of restore) reset()
    store.withLicenseSession = session
    require.extensions['.ts'] = extension
    assert.deepEqual(await snapshot(), initial)
  }
}
unit()
if (process.argv.includes('--integration'))
  integration().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
