const assert = require('node:assert/strict'),
  path = require('path')
module.exports = async ({ u, nested, ms, mode, prefix, cl, br, prod, pv, tar, other, search, save }) => {
  const b = await require('puppeteer').launch({
    executablePath: 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    headless: true,
  })
  try {
    const css = await require('postcss')([require('@tailwindcss/postcss')()]).process(
      '@import "tailwindcss" source(none);\n@source "./src/app/dashboard/invoices/new";\n@source "./src/components/SearchSelect.tsx";',
      { from: process.cwd() + '/qa.css' },
    )
    const different = mode === 'different'
    const p = await b.newPage()
    await p.setViewport({ width: 1600, height: 1080 })
    p.setDefaultTimeout(5000)
    let saved, failure
    const base = {
      clients: [{ ...cl, name: 'Cliente QA' }],
      branches: [{ ...br, name: 'Sucursal QA' }],
      providers: [{ ...pv, name: 'Proveedor QA' }],
      products: [{ ...prod, description: 'Tiquete QA', type: 'flight' }],
      taxes: [tar, other],
      currencies: [{ code: 'COP', isDefault: true }],
      parameters: [{ code: 'PRODUCTO_RESERVA_GDS', value: String(prod.id) }],
      prestadoras: [],
      implants: [],
      sellers: [],
      ticketPrinters: [],
      variables: [],
      combos: [],
      creditCards: [],
      payments: [],
      ticketTypes: [],
    }
    p.on('pageerror', (e) => console.error(e.stack?.slice(0, 300)))
    p.on('dialog', async (d) => {
      console.log(d.message().slice(0, 135))
      await d.accept()
    })
    await p.setRequestInterception(true)
    p.on('request', async (r) => {
      const url = new URL(r.url())
      if (url.origin !== 'http://localhost') return r.abort()
      const send = (obj, status = 200) =>
        r.respond({ status, contentType: 'application/json', body: JSON.stringify(obj) })
      try {
        if (r.isNavigationRequest())
          return r.respond({
            status: 200,
            contentType: 'text/html',
            body: '<!doctype html><meta charset="utf-8"><div id="app"></div>',
          })
        switch (url.pathname) {
          case '/api/invoices/base-data':
            return send(base)
          case '/api/invoices/search-bookings':
            assert.equal(url.searchParams.get('record'), prefix)
            return send(await search(url.searchParams))
          case '/api/invoices':
            assert.equal(r.method(), 'POST')
            saved = await save(JSON.parse(r.postData()))
            return send({ message: saved.message, invoice: { id: saved.id } })
          default:
            return send({}, 404)
        }
      } catch (e) {
        failure = e
        console.error(e.message)
        return send({ error: e.message }, 400)
      }
    })
    const open = async (route) => {
      await p.goto('http://localhost/' + route)
      await p.evaluate((user) => {
        window.process = { env: {} }
        localStorage.setItem('user', JSON.stringify(user))
      }, u)
      await p.addStyleTag({ content: css.css })
      await p.addScriptTag({ path: path.join(require('os').tmpdir(), 'qa-booking-ui.js') })
    }
    await open(nested ? 'facturas' : 'reservas')
    const button = async (label) => {
      await p.waitForFunction(
        (l) => [...document.querySelectorAll('button')].some((x) => x.innerText.trim() === l),
        {},
        label,
      )
      return p.evaluateHandle(
        (l) => [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === l),
        label,
      )
    }
    const snap = async (tag) =>
      p.screenshot({
        path: path.join(
          process.env.QA_IMAGES,
          (ms ? 'sql' : 'pg') + (nested ? '-facturas-' : '-reservas-') + mode + '-' + tag + '.png',
        ),
      })
    try {
      if (nested) await (await button('Cargar desde Reserva / GDS')).click()
      await p.waitForSelector('label input[type=search]')
      await p.type('label input[type=search]', prefix)
      await (await button('Buscar')).click()
      await p.waitForSelector('summary input')
      const select = async (n) => {
        const x = await p.evaluateHandle(
          (code) =>
            [...document.querySelectorAll('summary')]
              .find((x) => x.innerText.includes(code))
              .querySelector('input'),
          prefix + n,
        )
        await x.click()
      }
      await select(1)
      await select(4)
      const add = await button(nested ? 'Agregar a factura' : 'Preparar factura')
      assert.equal(await add.evaluate((x) => x.disabled), true)
      assert.match(await p.evaluate(() => document.body.innerText), /nombres diferentes/)
      await snap('conflicto')
      await select(4)
      await select(different ? 3 : 2)
      if (different) {
        assert.equal(await add.evaluate((x) => x.disabled), true)
        await (
          await p.evaluateHandle(() =>
            [...document.querySelectorAll('label')]
              .find((x) => x.innerText.includes('Confirmo'))
              .querySelector('input'),
          )
        ).click()
      }
      assert.equal(await add.evaluate((x) => x.disabled), false)
      await snap('mezcla')
      await add.click()
      const guardar = await button('Guardar')
      await new Promise((r) => setTimeout(r, 750))
      await snap('factura')
      await guardar.click()
      await p.waitForFunction(() => window.saved === true, { timeout: 12000 })
      assert.ok(saved.id)
      await open('reservas')
      await p.waitForSelector('label input[type=search]')
      await p.type('label input[type=search]', prefix)
      await p.select('label select', 'billed')
      await (await button('Buscar')).click()
      await p.waitForSelector('summary input')
      const summaries = await p.$$eval('summary input[title="Seleccionar reserva"]', (rows) =>
        rows.map((x) => x.closest('summary').innerText),
      )
      assert.equal(summaries.length, 2)
      for (const n of [1, different ? 3 : 2])
        assert.ok(summaries.some((s) => s.includes(prefix + n) && s.includes('Facturada')))
      assert.ok(await p.$$eval('summary input[title="Seleccionar reserva"]', (xs) => xs.every((x) => x.disabled)))
      await snap('guardado')
      return saved
    } catch (e) {
      await snap('error')
      console.log(
        await p.evaluate(() => [
          document.body.innerText.slice(-270),
          [...document.querySelectorAll(':invalid')].map((x) => x.outerHTML.slice(0, 70)),
        ]),
      )
      throw failure || e
    }
  } finally {
    await b.close()
  }
}
