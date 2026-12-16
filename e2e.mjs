import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const output = 'evidence/rei'
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const errors = []

async function journey(name, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 })
  page.setDefaultTimeout(5000)
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', error => errors.push(error.message))
  const button = name => page.getByRole('button', { name })
  const activate = locator => touch ? locator.tap() : locator.click()
  const press = label => activate(button(label))
  const chair = (section, n = 1) => button(`Cadeira ${n}, fileira 1, setor ${section}`)
  const total = async value => assert.match(await page.locator('.sp-total strong, .receipt-total strong').innerText(), new RegExp(`^R\\$\\s${value},00$`))
  async function capture(step) {
    await page.evaluate(() => document.fonts.ready)
    const metrics = await page.evaluate(() => [innerWidth, document.documentElement.clientWidth, document.documentElement.scrollWidth, navigator.maxTouchPoints > 0])
    console.log(name, step, metrics)
    assert.deepEqual(metrics, [width, width, width, touch])
    await page.screenshot({ path: `${output}/${name}-${step}.png`, fullPage: true, animations: 'disabled' })
  }
  async function change(label, accept) {
    const dialog = page.waitForEvent('dialog').then(async d => {
      assert.equal(d.type(), 'confirm')
      await (accept ? d.accept() : d.dismiss())
    })
    await Promise.all([dialog, press(label)])
  }
  await page.goto('http://127.0.0.1:5178/')
  await button('Escolher assentos').waitFor()
  await page.locator('img').last().scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.images.length === 4 && [...document.images].every(i => i.naturalWidth === 1024))
  await page.evaluate(() => scrollTo(0, 0))
  await capture('evento')
  await activate(page.getByRole('radio', { name: /12 dez/ }))
  await press('Escolher assentos')
  assert.equal(await button(/12 dez/).getAttribute('aria-pressed'), 'true')
  assert(await button('Continuar para confirmação').isDisabled())
  assert.equal(await page.locator('.Seat').count(), 0)
  await capture('planta')
  await press('Ampliar zoom')
  assert.equal(await button('Restaurar zoom').innerText(), '125%')
  const view = page.locator('.sp-view')
  await view.scrollIntoViewIfNeeded()
  const rect = await view.boundingBox()
  const x = rect.x + rect.width * .7, y = rect.y + rect.height * .5
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    for (let i = 0; i <= 6; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: i ? 'touchMove' : 'touchStart', touchPoints: [{ x: x - i * 20, y }] })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 100, y, { steps: 5 })
    await page.mouse.up()
  }
  await page.waitForFunction(() => document.querySelector('.sp-view').scrollLeft > 0)
  await press('Restaurar zoom')
  await press(/Setor A,/)
  if (touch) await activate(chair('A'))
  else await chair('A').press('Enter')
  await total(9)
  await change('Voltar ao evento', false)
  await change(/11 dez/, false)
  await change(/Fundo/, false)
  await total(9)
  await change(/11 dez/, true)
  await total(0)
  await press(/^Fundo/)
  await press(/^Setor H$/)
  await activate(chair('H', 8))
  await total(7)
  await capture('fundo')
  await change(/Mezanino/, true)
  await total(0)
  assert.equal(await button(/Setor A,/).count(), 0)
  await capture('mezanino')
  await press(/Setor M,/)
  await activate(chair('M', 13))
  await activate(button('Cadeira 2, fileira 4, setor M'))
  await total(10)
  await capture('cadeiras')
  if (touch) {
    await press(/Revisar seleção/)
    assert(await page.locator('#resumo').evaluate(el => el === document.activeElement))
  }
  await press('Remover cadeira M-402')
  await total(5)
  await page.reload()
  await total(5)
  await press('Continuar para confirmação')
  await page.reload()
  await page.getByRole('heading', { name: 'Seleção confirmada' }).waitFor()
  const text = await page.locator('main').innerText()
  for (const detail of ['11 de dezembro de 2026 · 19h30', 'Andar superior · Mezanino', 'Setor M · Fila 1 · Cadeira 13']) assert(text.includes(detail))
  await total(5)
  await capture('confirmacao')
  await press('Editar seleção')
  await press(/Setor M,/)
  assert.equal(await chair('M', 13).getAttribute('aria-pressed'), 'true')
  await activate(chair('M'))
  await total(10)
  await press('Continuar para confirmação')
  await total(10)
  await press('Começar novamente')
  await page.reload()
  await button('Escolher assentos').waitFor()
  assert(await page.getByRole('radio', { name: /11 dez/ }).isChecked())
  await page.close()
  console.log('PASS', name, 'sessões, categorias, proteção, zoom/pan, seleção, remoção, totais, refresh, edição e reset')
}
try {
  await journey('desktop', 1440, 1000, false)
  await journey('tablet', 820, 1180, true)
  await journey('mobile', 390, 844, true)
  assert.deepEqual(errors, [])
  console.log('PASS sem erros de console/runtime ou overflow horizontal da página')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
