// Uso: node scripts/test-classification-buttons.cjs pg | sql
// Requiere QA_EMAIL y QA_PASS del perfil de pruebas con acceso a Configuración.
// QA_SHOTS es una carpeta opcional para capturas del formulario vacío.
const assert = require('node:assert/strict')
assert.ok(
  ['pg', 'sql'].includes(process.argv[2]) && process.env.QA_EMAIL && process.env.QA_PASS,
  'Configura motor y credenciales de QA',
)
const ms = process.argv[2] === 'sql',
  origin = 'http://127.0.0.1:' + (ms ? 3442 : 3441),
  name = ms ? 'Korex_Pruebas' : 'korex_reservas_qa_615z'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const lic = await (await fetch(origin + '/api/config/license')).json()
  assert.equal(lic.destination.database, name)
  assert.ok(lic.isLicensed && !lic.isExpired)
  const b = await require('puppeteer').launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    headless: true,
    defaultViewport: { width: 1580, height: 1000, deviceScaleFactor: 0.85 },
  })
  const p = await b.newPage()
  try {
    p.setDefaultTimeout(180000)
    p.on('pageerror', (e) => console.log('page', e.message.slice(0, 120)))
    p.on('response', (r) => {
      if (r.status() >= 400) console.log('response', new URL(r.url()).pathname, r.status())
    })
    await p.setRequestInterception(true)
    p.on('request', (r) => {
      const u = new URL(r.url())
      if (
        u.origin !== origin ||
        /zeus|export|health|sync|config\/diagnostics/i.test(u.pathname) ||
        (r.method() !== 'GET' && u.pathname !== '/api/auth/login')
      )
        return r.abort()
      return r.continue()
    })
    await p.goto(origin + '/login')
    await p.waitForSelector('input[type=email]')
    await sleep(1800)
    await p.type('input[type=email]', process.env.QA_EMAIL)
    await p.type('input[type=password]', process.env.QA_PASS)
    const login = p.waitForResponse((r) => r.url().endsWith('/api/auth/login'))
    await p.click('button[type=submit]')
    assert.equal((await login).status(), 200)
    await p.waitForFunction(() => location.pathname === '/dashboard')
    console.log(name, 'login OK')
    await p.goto(origin + '/dashboard/settings')
    await p.waitForFunction(() =>
      [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Clasificaciones Contables'),
    )
    const tab = await p.evaluateHandle(() =>
      [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Clasificaciones Contables'),
    )
    const response = p.waitForResponse(
      (r) => new URL(r.url()).pathname === '/api/config/accounting-classifications',
    )
    await tab.click()
    await p.waitForSelector('a[href$="MAE-32"]')
    assert.equal((await response).status(), 200)
    const buttons = await p.$$('button')
    const targets = []
    for (const button of buttons) {
      if (await button.evaluate((b) => b.textContent.trim() === 'Nueva Clasificación')) targets.push(button)
    }
    assert.equal(targets.length, 2)
    assert.ok(await targets[0].evaluate((b) => !!b.closest('header')))
    assert.ok(await targets[1].evaluate((b) => !b.closest('header')))
    for (const i of [0, 1, 0]) {
      const source = i ? 'panel' : 'encabezado'
      await targets[i].click()
      const form = await p.waitForSelector('form:has(input[placeholder="Ej. TKT-INT"])', {
        visible: true,
        timeout: 15000,
      })
      const data = await form.evaluate((el) => ({
        title: el.querySelector('h4').textContent.trim(),
        fields: el.textContent.toLowerCase(),
        values: [...el.querySelectorAll('input[required]')].map((e) => e.value),
        treatment: el.querySelector('select').value,
        active: [...el.querySelectorAll('input[type=checkbox]')].map((e) => e.checked),
        save: !!el.querySelector('button[type=submit]'),
      }))
      assert.equal(data.title, 'Nueva Clasificación Contable')
      for (const field of [
        'código',
        'tratamiento',
        'nombre',
        'cuenta de ingreso',
        'cuenta de costo',
        'cuenta de terceros',
      ])
        assert.ok(data.fields.includes(field), field)
      assert.deepEqual(data.values, ['', ''])
      assert.deepEqual(data.active, [false, true])
      assert.equal(data.treatment, 'OWN')
      assert.ok(data.save)
      assert.ok(!(await p.evaluate(() => document.body.innerText.includes('Confirmar Registro'))))
      if (process.env.QA_SHOTS)
        await form.screenshot({
          path: require('path').join(
            process.env.QA_SHOTS,
            'clasificacion-' + process.argv[2] + '-' + source + '.png',
          ),
        })
      await p.type('form input[placeholder="Ej. TKT-INT"]', 'DEMO')
      await p.select('form:has(input[placeholder="Ej. TKT-INT"]) select', 'MIXED')
      await p.click('form:has(input[placeholder="Ej. TKT-INT"]) input[type=checkbox]')
      assert.deepEqual(
        await form.evaluate((el) => [
          el.querySelector('input[required]').value,
          el.querySelector('select').value,
          el.querySelector('input[type=checkbox]').checked,
        ]),
        ['DEMO', 'MIXED', true],
      )
      const cancel = await form.evaluateHandle((el) =>
        [...el.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancelar'),
      )
      await cancel.click()
      await p.waitForSelector('input[placeholder="Ej. TKT-INT"]', { hidden: true })
      console.log(source, 'OK')
    }
    const href = await p.$eval('a[href$="MAE-32"]', (el) => el.href)
    assert.equal(new URL(href).origin, origin)
    await p.goto(href)
    await p.waitForSelector('article h1')
    await p.waitForFunction(() => document.querySelector('article').textContent.includes('Ambos botones abren'))
    await p.$eval('article img[src$="app-MAE-32.webp"]', (img) => img.decode())
    console.log(name, 'MAE-32 PASS')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.stack)
  process.exitCode = 1
})
