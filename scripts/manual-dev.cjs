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

const ms=process.argv[2]==='sql',name=ms?'Korex_Pruebas':'korex_reservas_qa_615z'
process.env.DATABASE_PROVIDER=ms?'sqlserver':'postgresql'
process.env.DATABASE_URL=ms?process.env.DATABASE_URL_SQLSERVER:dbUrl(name)
if(ms)delete process.env.DATABASE_URL_POSTGRES
else {process.env.DATABASE_URL_POSTGRES=process.env.DATABASE_URL; delete process.env.DATABASE_URL_SQLSERVER}
process.env.KOREX_DISABLE_ZEUS_AUTO_EXPORT='1';delete process.env.KOREX_ACCOUNTING_SOURCE
const lic=require('../src/lib/license.ts'),t=lic.resolveLicenseTarget()
assert.equal(t.destination.database,name)
const dir='F:/Proyectos/AgenciasNew-ManualQA-1223'+(ms?'-sql':'')
const port=ms?3442:3441
process.env.NEXT_TELEMETRY_DISABLED='1'
const child=require('child_process').spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--webpack','-H','127.0.0.1','-p',String(port)],{env:process.env,cwd:dir,stdio:['ignore',fs.openSync(dir+'/server.log','w'),fs.openSync(dir+'/server.err','w')]})
console.log(port,child.pid)
child.on('exit',code=>process.exit(code||0))
