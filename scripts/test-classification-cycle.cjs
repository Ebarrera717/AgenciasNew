// Uso: node scripts/test-classification-cycle.cjs pg | sql
// Requiere QA_EMAIL y QA_PASS del perfil de pruebas con acceso a Configuración.
// QA_TAG debe ser único por ejecución (QAC seguido por seis letras mayúsculas o dígitos).
// Antes de probar: node scripts/classification-qa-data.cjs pg seed
// Tras la prueba: node scripts/classification-qa-data.cjs pg verify
// Al terminar, incluso si falla: node scripts/classification-qa-data.cjs pg clean
// Para SQL Server sustituir pg por sql. QA_SHOTS guarda la tabla filtrada de prueba.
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
    const route = '/api/config/accounting-classifications'
    const tag = process.env.QA_TAG
    assert.match(tag, /^QAC[A-Z0-9]{6}$/)
    const allowed = new Set()
    const created = new Set()
    await p.setRequestInterception(true)
    p.on('request', (r) => {
      const u = new URL(r.url())
      if (u.origin === origin && u.pathname === route && ['POST', 'PUT'].includes(r.method())) {
        const d = JSON.parse(r.postData())
        const safe =
          d.action === 'assignBatch'
            ? created.has(d.classificationId) &&
              d.productIds.length === 2 &&
              d.productIds.every((id) => allowed.has(id))
            : [tag + 'A', tag + 'B'].includes(d.code) &&
              !d.isDefault &&
              (r.method() === 'POST' || created.has(d.id))
        if (!safe) {
          console.log('bloqueado')
          return r.abort()
        }
        return r.continue()
      }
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
    const products = () =>
      p.evaluate(async (tag) => {
        const r = await fetch('/api/products?page=1&limit=500')
        if (!r.ok) throw Error('productos ' + r.status)
        return (await r.json()).data.filter((x) => x.code?.startsWith(tag))
      }, tag)
    const before = await products()
    assert.equal(before.length, 5)
    for (const x of before) {
      assert.equal(x.description, '000 ' + x.code)
      assert.ok(!x.accountingClassificationId)
      allowed.add(x.id)
    }
    const form = 'form:has(input[placeholder="Ej. TKT-INT"])'
    const row = (code) => [...document.querySelectorAll('tr')].find((tr) => tr.cells[0]?.textContent === code)
    const send = async (method, click) => {
      const wait = p.waitForResponse(
        (r) => new URL(r.url()).pathname === route && r.request().method() === method,
        { timeout: 90000 },
      )
      await click()
      const r = await wait
      const obj = await r.json()
      assert.ok(r.ok(), method + ' ' + String(obj.message).slice(-280))
      console.log(method, r.status(), obj.message)
      return obj
    }
    const fill = async (values, mode) => {
      await p.waitForSelector(form, { visible: true, timeout: 20000 })
      const fields = await p.$$(form + ' input:not([type=checkbox])')
      assert.equal(fields.length, 5)
      for (let j = 0; j < 5; j++) {
        await fields[j].click({ clickCount: 3 })
        await p.keyboard.press('Backspace')
        await fields[j].type(values[j])
      }
      await p.select(form + ' select', mode)
    }
    const filter = 'input[placeholder="Filtrar productos..."]'
    const verify = async (code) => {
      await p.waitForFunction(
        (code) => {
          const rows = [...document.querySelectorAll('tr')]
          return (
            rows.find((tr) => tr.cells[0]?.textContent === code)?.cells[6]?.textContent === '2' &&
            ['1', '2'].every((n) =>
              rows.some((tr) => tr.cells[1]?.textContent === code + n && tr.cells[3]?.textContent.trim() === code),
            )
          )
        },
        { timeout: 35000 },
        code,
      )
    }
    for (let i = 0; i < 2; i++) {
      const code = tag + (i ? 'B' : 'A'),
        label = 'Prueba ' + code
      console.log('Inicio', code)
      await targets[i].click()
      await fill([code, label, '410001', '610001', '280001'], 'OWN')
      const result = await send('POST', () => p.click(form + ' button[type=submit]'))
      const id = result.item.id
      created.add(id)
      await p.waitForFunction(
        (code) => [...document.querySelectorAll('tr')].some((tr) => tr.cells[0]?.textContent === code),
        {},
        code,
      )
      const tr = await p.evaluateHandle(row, code)
      await (await tr.$('button')).click()
      await p.waitForSelector(form)
      assert.deepEqual(await p.$$eval(form + ' input:not([type=checkbox])', (els) => els.map((el) => el.value)), [
        code,
        label,
        '410001',
        '610001',
        '280001',
      ])
      const acc = ['41001' + i, '61001' + i, '28001' + i],
        mode = i ? 'INTERMEDIARY' : 'MIXED'
      await fill([code, label + ' editada', ...acc], mode)
      await send('PUT', () => p.click(form + ' button[type=submit]'))
      await p.waitForFunction(
        (text) => [...document.querySelectorAll('td')].some((el) => el.innerText.includes(text)),
        {},
        label + ' editada',
      )
      await p.waitForFunction(() => !document.querySelector('form input[placeholder="Ej. TKT-INT"]'))
      await p.select('select:has(option[value="' + id + '"])', String(id))
      await p.click(filter, { clickCount: 3 })
      await p.keyboard.press('Backspace')
      await p.type(filter, code)
      await p.waitForFunction(
        (code) =>
          [...document.querySelectorAll('tr')].filter((tr) => tr.cells[1]?.textContent.startsWith(code)).length ===
          2,
        {},
        code,
      )
      for (const n of ['1', '2']) {
        const box = await p.evaluateHandle(
          (value) =>
            [...document.querySelectorAll('tr')]
              .find((tr) => tr.cells[1]?.textContent === value)
              .querySelector('input[type=checkbox]'),
          code + n,
        )
        await box.click()
      }
      const assign = await p.evaluateHandle(() =>
        [...document.querySelectorAll('button')].find((b) =>
          b.textContent.includes('Asignar a seleccionados (2)'),
        ),
      )
      const batch = await send('POST', () => assign.click())
      assert.equal(batch.updatedCount, 2)
      const list = await products()
      for (const x of list.filter((x) => x.code.startsWith(code)))
        assert.deepEqual(
          [
            x.accountingClassificationId,
            x.accountingTreatment,
            x.incomeAccount,
            x.costAccount,
            x.thirdPartyAccount,
          ],
          [id, mode, ...acc],
        )
      assert.deepEqual(
        list.find((x) => x.code === tag + 'ZZ'),
        before.find((x) => x.code === tag + 'ZZ'),
      )
      await verify(code)
      console.log(code, 'persistido')
    }
    await p.reload()
    await p.waitForFunction(() =>
      [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Clasificaciones Contables'),
    )
    await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .find((b) => b.textContent.trim() === 'Clasificaciones Contables')
        .click(),
    )
    await p.waitForSelector(filter)
    await p.type(filter, tag)
    for (const suffix of ['A', 'B']) await verify(tag + suffix)
    if (process.env.QA_SHOTS) {
      const table = await p.evaluateHandle(() =>
        [...document.querySelectorAll('table')].find((t) => t.querySelector('tbody input[type=checkbox]')),
      )
      if (
        await table.evaluate(
          (t, tag) => [...t.querySelectorAll('tbody tr')].every((r) => r.cells[1].textContent.startsWith(tag)),
          tag,
        )
      )
        await table.screenshot({
          path: require('path').join(process.env.QA_SHOTS, 'asignacion-' + process.argv[2] + '.png'),
        })
    }
    console.log(name, 'PASS')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.stack)
  process.exitCode = 1
})
