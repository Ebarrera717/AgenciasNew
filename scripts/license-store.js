// The CLI and Next.js share one immutable connection per license operation.
const crypto = require('node:crypto')

const names = {
  LICENSE_KEY: 'Clave de Licencia del Sistema',
  LICENSE_EXPIRATION_DATE: 'Fecha de Expiración de Licencia',
  AGENCY_NAME: 'Nombre o Razón Social de la Agencia',
  AGENCY_NIT: 'NIT de la Agencia',
}
class LicenseDestinationError extends Error {}
function reject(message) {
  throw new LicenseDestinationError(message)
}

function engine(url) {
  if (/^postgres(ql)?:\/\//i.test(url)) return 'postgresql'
  if (/^(mssql|sqlserver):\/\//i.test(url)) return 'sqlserver'
  reject('La URL de la base de datos no tiene un motor válido.')
}

function sqlConfig(url) {
  const [address, ...parts] = url.slice(url.indexOf('://') + 3).split(';')
  const match = /^([^\\:;]+)(?:\\([^:;]+))?(?::(\d+))?$/.exec(address)
  if (!match) reject('Dirección de SQL Server inválida.')
  const values = new Map()
  for (const part of parts) {
    if (!part.trim()) continue
    const pos = part.indexOf('=')
    if (pos <= 0) reject('Parámetro de SQL Server inválido.')
    const key = part.slice(0, pos).trim().toLowerCase()
    if (values.has(key)) reject('Parámetro de conexión repetido en SQL Server.')
    values.set(key, decodeURIComponent(part.slice(pos + 1).trim()))
  }
  const instance = values.get('instancename') || values.get('instance') || match[2]
  const port = values.get('port') || match[3]
  if (
    (match[3] && port !== match[3]) ||
    (match[2] && instance !== match[2]) ||
    (port && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535))
  )
    reject('Puerto o instancia de SQL Server inválidos.')
  const options = {
    encrypt: /^(true|1|yes)$/i.test(values.get('encrypt') || ''),
    trustServerCertificate: !/^(false|0|no)$/i.test(values.get('trustservercertificate') || ''),
  }
  if (instance && (!port || port === '1433')) options.instanceName = instance
  const config = {
    server: ['.', '(local)'].includes(match[1]) ? '127.0.0.1' : match[1],
    database: values.get('database'),
    user: values.get('user') || values.get('user id') || values.get('uid'),
    password: values.get('password') || values.get('pwd'),
    options,
    pool: { min: 0, max: 1 },
  }
  if (port && !options.instanceName) config.port = Number(port)
  if (!config.user || !config.server.trim()) reject('Faltan servidor o usuario de SQL Server.')
  return {
    config,
    instance,
    endpoint: config.server + (instance ? '\\' + instance : '') + ':' + (port || (instance ? 'auto' : '1433')),
    database: config.database,
  }
}

function parse(provider, raw) {
  if (engine(raw) !== provider) reject('La URL no corresponde al motor seleccionado.')
  if (provider === 'sqlserver') return sqlConfig(raw)
  const url = new URL(raw)
  if (!url.hostname || !url.username || !url.pathname.slice(1) || url.hash)
    reject('PostgreSQL requiere servidor, usuario y base explícitos.')
  for (const key of url.searchParams.keys()) {
    if (/^(host|hostaddr|port|database|dbname|service|user|password|connectionstring)$/i.test(key))
      reject('La URL de PostgreSQL redefine el destino.')
  }
  const database = decodeURIComponent(url.pathname.slice(1))
  return {
    config: { connectionString: raw },
    host: url.hostname,
    endpoint: url.hostname + ':' + (url.port || '5432'),
    database,
  }
}

function resolveLicenseTarget(env = process.env) {
  const generic = env.DATABASE_URL?.trim()
  const pg = env.DATABASE_URL_POSTGRES?.trim()
  const ms = env.DATABASE_URL_SQLSERVER?.trim()
  let provider = env.DATABASE_PROVIDER?.trim().toLowerCase()
  if (!provider) {
    if (pg && ms) reject('Configure DATABASE_PROVIDER para elegir el motor de licencias.')
    provider = engine(generic || pg || ms || '')
    if ((ms && provider !== 'sqlserver') || (pg && provider !== 'postgresql'))
      reject('Configuración de motor ambigua.')
  }
  if (!['postgresql', 'sqlserver'].includes(provider)) reject('DATABASE_PROVIDER no es válido.')
  const specific = provider === 'sqlserver' ? ms : pg
  const raw = specific || generic
  if (!raw) reject('Falta la conexión del motor seleccionado.')
  try {
    const target = parse(provider, raw)
    const { database, endpoint } = target
    if (!database?.trim() || database !== database.trim()) reject('Falta el nombre exacto de la base de datos.')
    if (specific && generic && generic !== specific) {
      const other = parse(provider, generic)
      if (other.endpoint !== endpoint || other.database !== database)
        reject('DATABASE_URL y la URL del motor señalan destinos diferentes. Corrija la configuración.')
    }
    const id = crypto
      .createHash('sha256')
      .update(JSON.stringify([provider, endpoint, database]))
      .digest('hex')
    const destination = Object.freeze({ provider, database, id })
    // Do not expose credentials in API responses or logs.
    const result = { destination }
    Object.defineProperty(result, 'config', { value: target.config })
    Object.defineProperty(result, 'instance', { value: target.instance })
    return Object.freeze(result)
  } catch (e) {
    if (e instanceof LicenseDestinationError) throw e
    reject('La conexión de licencias tiene un formato inválido.')
  }
}

function unlocked(config, env) {
  const decrypt = (password) => {
    if (!password?.startsWith('ENC(')) return password
    const parts = /^ENC\(([0-9a-f]{32}):([0-9a-f]+)\)$/i.exec(password)
    if (!parts) reject('Credencial cifrada inválida.')
    const secret = env.ENCRYPTION_KEY || env.LICENSE_SECRET || 'Korex_Master_Security_Key_2026_Enterprise_AES'
    const key = crypto.createHash('sha256').update(secret).digest()
    const cipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(parts[1], 'hex'))
    return cipher.update(parts[2], 'hex', 'utf8') + cipher.final('utf8')
  }
  if (!config.connectionString) return { ...config, password: decrypt(config.password) }
  const url = new URL(config.connectionString)
  const password = decodeURIComponent(url.password)
  if (password.startsWith('ENC(')) url.password = encodeURIComponent(decrypt(password))
  return { connectionString: url.href }
}

async function withLicenseSession(target, run, env = process.env) {
  const { provider, database } = target.destination
  const ms = provider === 'sqlserver'
  let connection,
    transaction,
    open = false
  try {
    const config = unlocked(target.config, env)
    if (ms) {
      const sql = require('mssql')
      connection = new sql.ConnectionPool(config)
      await connection.connect()
      transaction = connection.transaction()
      transaction.on('rollback', () => {
        open = false
      })
      await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE)
    } else {
      const { Client } = require('pg')
      connection = new Client(config)
      await connection.connect()
      await connection.query('BEGIN')
    }
    open = true
    async function query(sql, args = []) {
      if (!ms) return (await connection.query(sql, args)).rows
      const request = transaction.request()
      args.forEach((value, i) => request.input('p' + (i + 1), value))
      return (await request.query(sql)).recordset || []
    }
    const [actual] = await query(
      ms
        ? "SELECT DB_NAME() AS db, CAST(SERVERPROPERTY('InstanceName') AS nvarchar(128)) AS instanceName"
        : 'SELECT current_database() AS db',
    )
    if (actual?.db !== database) reject('La base conectada no coincide con la seleccionada. Operación cancelada.')
    if (ms && target.instance && actual.instanceName?.toLowerCase() !== target.instance.toLowerCase())
      reject('La instancia de SQL Server no coincide con la seleccionada.')
    const table = ms ? 'dbo.[SystemParameter]' : 'public."SystemParameter"'
    async function read() {
      const rows = await query(
        'SELECT code,value FROM ' +
          table +
          " WHERE code IN ('LICENSE_KEY','LICENSE_EXPIRATION_DATE','AGENCY_NAME','AGENCY_NIT')",
      )
      return Object.fromEntries(rows.map((row) => [row.code, row.value]))
    }
    async function write(values, userId) {
      for (const [code, name] of Object.entries(names)) {
        const val = values[code]
        if (typeof val !== 'string' || !val.trim()) reject('La licencia contiene datos incompletos.')
        await query(
          ms
            ? 'UPDATE dbo.[SystemParameter] WITH (UPDLOCK,HOLDLOCK) SET [name]=@p2,[value]=@p3 WHERE [code]=@p1; IF @@ROWCOUNT=0 INSERT INTO dbo.[SystemParameter] ([code],[name],[value]) VALUES (@p1,@p2,@p3)'
            : 'INSERT INTO public."SystemParameter" (code,name,value) VALUES ($1,$2,$3) ON CONFLICT (code) DO UPDATE SET name=EXCLUDED.name,value=EXCLUDED.value',
          [code, name, val],
        )
      }
      const saved = await read()
      if (Object.keys(names).some((code) => saved[code] !== values[code]))
        reject('No se pudo verificar la licencia. Cambios revertidos.')
      if (!ms && userId !== undefined) {
        const [log] = await query('SELECT to_regclass(\'public."SystemLog"\') AS tab')
        if (log.tab)
          await query(
            'INSERT INTO public."SystemLog" ("userId",action,module,description,metadata,"createdAt") VALUES ($1,\'UPDATE\',\'LICENSE\',$2,$3::jsonb,now())',
            [
              userId || null,
              'Licencia actualizada para ' + values.AGENCY_NAME + ' hasta ' + values.LICENSE_EXPIRATION_DATE,
              JSON.stringify({
                client: values.AGENCY_NAME,
                nit: values.AGENCY_NIT,
                expirationDate: values.LICENSE_EXPIRATION_DATE,
              }),
            ],
          )
      }
    }
    const result = await run({ read, write })
    if (ms) await transaction.commit()
    else await connection.query('COMMIT')
    open = false
    return result
  } catch (e) {
    if (open) {
      if (ms) await transaction.rollback()
      else await connection.query('ROLLBACK')
    }
    if (e instanceof LicenseDestinationError) throw e
    throw new LicenseDestinationError(
      'No se pudo completar la operación de licencia en ' +
        provider +
        ' / ' +
        database +
        ' (' +
        (e.code || 'conexión o transacción') +
        ').',
    )
  } finally {
    if (connection) await (ms ? connection.close() : connection.end())
  }
}
module.exports = { resolveLicenseTarget, withLicenseSession, LicenseDestinationError }
