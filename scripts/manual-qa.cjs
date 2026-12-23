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

async function run(){
const status=await lic.getStoredLicenseStatus(t)
const task=process.argv[3]
if(task==='renew'){
assert.ok(!ms&&status.status==='EXPIRED')
const v=await require('./license-store').withLicenseSession(t,s=>s.read())
const d=new Date();d.setDate(d.getDate()+1)
const exp=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const key=require('child_process').execFileSync(process.execPath,['scripts/generar-licencia.js',v.AGENCY_NAME,v.AGENCY_NIT,exp],{encoding:'utf8'}).split(/\r?\n/).find(x=>x.startsWith('KOR1.'))
assert.ok(key)
await lic.applyLicenseKey(key,undefined,v.AGENCY_NAME,v.AGENCY_NIT,t.destination.id)
console.log(name,(await lic.getStoredLicenseStatus(t)).expirationDate)
return}
assert.ok(['on','off'].includes(task))
const c=ms?await getSQLServerConnection():new(require('pg').Client)({connectionString:dbUrl(name)})
if(!ms)await c.connect()
const tx=ms?c.transaction():{$queryRawUnsafe:async(q,...args)=>(await c.query(q,args)).rows}
await(ms?tx.begin():c.query('BEGIN'))
try{
const q=adapter(ms,tx).query
assert.equal((await q(ms?'select DB_NAME() as db':'select current_database() as db'))[0].db,name)
const email='qa-reservas-1221-'+(ms?'ms':'pg')+'@example.invalid'
const [u]=await q('SELECT u.id,u."roleId",r.name FROM @schema."User" u JOIN @schema."Role" r ON u."roleId"=r.id WHERE u.email=?',email)
assert.equal(u.name,'QA Reservas 1221')
const on=task==='on'
if(on)assert.ok(process.env.QA_PASS?.length>=30)
const pwd=await require('bcryptjs').hash(on?process.env.QA_PASS:require('crypto').randomUUID(),10)
await q('UPDATE @schema."Role" SET "isActive"=? WHERE id=?',on,u.roleId)
await q('UPDATE @schema."User" SET "isActive"=?,"passwordHash"=? WHERE id=?',on,pwd,u.id)
assert.equal(!!(await q('SELECT "isActive" FROM @schema."User" WHERE id=?',u.id))[0].isActive,on)
await(ms?tx.commit():c.query('COMMIT'));console.log(name,task)
}catch(e){await(ms?tx.rollback():c.query('ROLLBACK'));throw e}
finally{await(ms?c.close():c.end())}
}
run().then(()=>process.exit()).catch(e=>{console.error(e.message);process.exit(1)})
