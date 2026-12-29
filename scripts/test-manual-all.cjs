// Uso: node scripts/test-manual-all.cjs pg | sql
// Requiere QA_EMAIL y QA_PASS del perfil de pruebas con acceso a todas las guías.
// QA_REPORT permite guardar el detalle JSON sin información de usuarios o productos.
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
        /zeus|export/i.test(u.pathname) ||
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
    for (const url of ['/api/config/users', '/api/products']) {
      const [status, valid] = await p.evaluate(async (url) => {
        const res = await fetch(url)
        const body = await res.json()
        return [res.status, Array.isArray(body) || Object.values(body).some(Array.isArray)]
      }, url)
      console.log(url, status, valid)
      assert.equal(status, 200)
      assert.ok(valid)
    }
    const response = p.waitForResponse((r) => new URL(r.url()).pathname === '/api/manual')
    await p.goto(origin + '/dashboard/manual')
    const { modules, isSuperAdmin } = await (await response).json()
    const all = modules.flatMap((m) => m.procedures)
    console.log('catalog', all.length, isSuperAdmin)
    const { catalog, validate } = require('./check-manual.cjs')
    const expected = validate(catalog())
    assert.deepEqual(all.map(x => x.code).sort(), expected)
    await p.waitForSelector('.manual-page input[type=search]')
    const report = []
    for (const { code, name: title, steps, example, faq } of all) {
      try {
        await p.evaluate((code) => (location.hash = code), code)
        await p.waitForFunction(
          (title) => document.querySelector('article h1')?.textContent === title,
          { timeout: 15000, polling: 'raf' },
          title,
        )
        const result = await p.evaluate(async () => {
          const article = document.querySelector('article')
          const images = [...article.querySelectorAll('figure > button img')]
          await Promise.all(images.map((img) => img.decode()))
          const annotated =
            images.length > 0 &&
            images.every(
              (img) =>
                img.naturalWidth > 0 &&
                img.parentElement.querySelector('svg g circle') &&
                img.parentElement.querySelector('svg g path[transform]') &&
                [...img.parentElement.querySelectorAll('svg g')].every(
                  (g, i) => g.querySelector('text')?.textContent === String(i + 1) && g.querySelector('circle'),
                ),
            )
          for (const first of article.querySelectorAll('figure')) {
          const toggle = first.querySelector('figcaption button[aria-pressed]')
          toggle.click()
          await new Promise(requestAnimationFrame)
          if (first.querySelector('svg g circle')) throw Error('No se ocultaron las marcas')
          toggle.click()
          await new Promise(requestAnimationFrame)
          first.querySelector('button').click()
          await new Promise(requestAnimationFrame)
          const dialog = first.querySelector('dialog[open]')
          await dialog.querySelector('img').decode()
          if (!dialog.querySelector('svg g circle')) throw Error('Ampliación sin marcas')
          dialog.querySelector('button[aria-label="Cerrar imagen"]').click()
          }
          const checks = [...article.querySelectorAll('input[type=checkbox]')]
          const details = [...article.querySelectorAll('details')]
          for (const d of details) d.querySelector('summary').click()
          const readable = details.every(
            (d) => d.open && d.innerText.trim().length > d.querySelector('summary').innerText.trim().length,
          )
          const progress = article.querySelector('progress')
          const before = progress.value
          checks[0]?.click()
          await new Promise(requestAnimationFrame)
          const changed = progress.value !== before
          checks[0]?.click()
          return {
            images: images.length,
            captures: images.filter(img=>img.src.endsWith('.webp')).length,
            diagrams: images.filter(img=>img.src.endsWith('.svg')).length,
            annotated,
            readable,
            changed,
            steps: checks.length,
            example: article.querySelectorAll('section > dl dd').length,
            faq: article.querySelectorAll('section > details summary+p').length,
          }
        })
        assert.ok(result.annotated && result.readable && result.changed, JSON.stringify(result))
        assert.ok(result.captures >= 1, 'Falta una captura del aplicativo')
        if (['GUI-01','LIC-01','MAE-32','SQL-01','SQL-02','SQL-03','VAR-01','PERF-01','EXEC-01','GOV-01','SEC-01'].includes(code)) {
          assert.equal(result.diagrams,1)
          if (process.env.QA_REPORT?.endsWith('.json')) {
            const figure=await p.$('article figure:has(>button img[src$=".webp"])')
            await figure.screenshot({path:process.env.QA_REPORT.replace(/\.json$/, '-'+code+'.png')})
          }
        }
        assert.equal(result.steps, steps.length)
        assert.equal(result.example, 3)
        assert.ok(example?.every((part) => part.trim().length > 0))
        assert.ok(faq?.length, 'Faltan preguntas frecuentes')
        assert.ok(faq.every(([question, answer]) => question.trim() && answer.trim()), 'Pregunta o respuesta vacía')
        assert.equal(result.faq, faq.length)
        console.log('OK', code, result.steps, result.images)
        report.push({ code, title, ...result })
      } catch (e) {
        console.log('FAIL', code, e.message.slice(0, 250))
      }
    }
    console.log('TOTAL', report.length, all.length)
    if (process.env.QA_REPORT) require('fs').writeFileSync(process.env.QA_REPORT, JSON.stringify(report, null, 2))
    assert.equal(report.length, expected.length)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.stack)
  process.exitCode = 1
})

