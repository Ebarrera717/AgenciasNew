const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { resolveLicenseTarget, withLicenseSession } = require('./license-store')

function configuration() {
  const file = path.join(__dirname, '..', '.env')
  const parseEnv = require('node:util').parseEnv || require('dotenv').parse
  const fromFile = fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {}
  // Never combine an explicit process selection with connection strings from a different installation.
  const supplied = ['DATABASE_PROVIDER', 'DATABASE_URL', 'DATABASE_URL_POSTGRES', 'DATABASE_URL_SQLSERVER'].some(
    (k) => process.env[k] !== undefined,
  )
  return {
    ...(supplied ? process.env : fromFile),
    LICENSE_SECRET: process.env.LICENSE_SECRET || fromFile.LICENSE_SECRET,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || fromFile.ENCRYPTION_KEY,
  }
}

function verifyKey(licenseKey, secretKey) {
  if (!licenseKey) return { isValid: false, error: 'Clave vacía' }
  const parts = licenseKey.trim().split('.')
  if (parts.length !== 3 || parts[0] !== 'KOR1') {
    return { isValid: false, error: 'Formato de clave no reconocido (debe iniciar por KOR1...)' }
  }

  const [, payloadBase64, signature] = parts
  const expectedSignature = crypto.createHmac('sha256', secretKey).update(payloadBase64).digest('hex')

  if (signature !== expectedSignature) {
    return { isValid: false, error: 'La firma de la clave es inválida o fue alterada.' }
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'))
    return { isValid: true, payload: { client: decoded.c, nit: decoded.n, exp: decoded.e } }
  } catch (e) {
    return { isValid: false, error: 'Error al descifrar el contenido del token.' }
  }
}

async function main(args) {
  const env = configuration()
  const interactive = !args.length
  const rl = interactive
    ? require('readline').createInterface({ input: process.stdin, output: process.stdout })
    : null
  const ask = (q) => new Promise((resolve) => rl.question(q, (v) => resolve(v.trim())))
  try {
    if (
      interactive &&
      !env.DATABASE_PROVIDER &&
      !env.DATABASE_URL &&
      !env.DATABASE_URL_POSTGRES &&
      !env.DATABASE_URL_SQLSERVER
    ) {
      const provider = (await ask('Motor (postgresql/sqlserver): ')).toLowerCase()
      if (!['sqlserver', 'postgresql'].includes(provider)) throw Error('Seleccione un motor válido.')
      const host = await ask('Servidor: ')
      const port = await ask('Puerto (vacío para el predeterminado): ')
      const database = await ask('Base de datos: ')
      const user = await ask('Usuario: ')
      const password = encodeURIComponent(await ask('Contraseña: '))
      if (!host || !database || !user) throw Error('Servidor, base y usuario son obligatorios.')
      const address = host + (port ? ':' + port : '')
      env.DATABASE_PROVIDER = provider
      env.DATABASE_URL =
        provider === 'sqlserver'
          ? 'sqlserver://' +
            address +
            ';database=' +
            encodeURIComponent(database) +
            ';user=' +
            encodeURIComponent(user) +
            ';password=' +
            password
          : 'postgresql://' +
            encodeURIComponent(user) +
            ':' +
            password +
            '@' +
            address +
            '/' +
            encodeURIComponent(database)
    }
    const target = resolveLicenseTarget(env)
    const { provider, database } = target.destination
    console.log('Destino de licencia · ' + provider + ' / ' + database)
    if (args[0] === '--check') {
      await withLicenseSession(target, (s) => s.read(), env)
      console.log('Conexión y base verificadas. No se escribieron datos.')
      return
    }
    let [key, client, nit] = args
    if (interactive) {
      const current = await withLicenseSession(target, (s) => s.read(), env)
      client = (await ask('Cliente [' + (current.AGENCY_NAME || '') + ']: ')) || current.AGENCY_NAME
      nit = (await ask('NIT [' + (current.AGENCY_NIT || '') + ']: ')) || current.AGENCY_NIT
      key = await ask('Clave de licencia KOR1: ')
    }
    const verified = verifyKey(key, env.LICENSE_SECRET || 'Korex_Master_License_Secret_Key_2026_Secure')
    if (!verified.isValid) throw Error(verified.error)
    const payload = verified.payload
    await withLicenseSession(
      target,
      (s) =>
        s.write({
          LICENSE_KEY: key.trim(),
          LICENSE_EXPIRATION_DATE: payload.exp,
          AGENCY_NAME: client?.trim() || payload.client?.trim(),
          AGENCY_NIT: nit?.trim() || payload.nit?.trim(),
        }),
      env,
    )
    console.log(
      'Licencia activada y verificada en ' + provider + ' / ' + database + '. Vencimiento ' + payload.exp,
    )
  } finally {
    rl?.close()
  }
}
if (require.main === module)
  main(process.argv.slice(2)).catch((error) => {
    console.error('Error de activación: ' + error.message)
    process.exitCode = 1
  })
module.exports = { main, configuration }
