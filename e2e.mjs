import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const output = 'evidence/misto/final'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
const errors = []

async function journey(name, width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch,
    reducedMotion: name === 'desktop' ? 'no-preference' : 'reduce' })
  page.setDefaultTimeout(15000)
  // Observe projected badges; selection still uses real canvas hit testing.
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype
    const draw = proto.fillText, clear = proto.clearRect
    proto.clearRect = function (...args) { this.badges = []; return clear.apply(this, args) }
    proto.fillText = function (text, x, y, ...rest) {
      this.badges?.push({ text, x, y: y - .5 })
      return draw.call(this, text, x, y, ...rest)
    }
  })
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', e => errors.push(e.message))
  const button = name => page.getByRole('button', { name })
  const sector = letter => button(new RegExp(`^Setor ${letter},`))
  const seat = id => button(new RegExp(`^${id} `))
  const activate = (el, options) => touch ? el.tap(options) : el.click(options)
  const press = label => activate(button(label))
  const next = 'Continuar para confirmação'
  const reset = 'Reiniciar dados da demonstração'
  const canvas = page.locator('.temple-stage canvas').first()
  const info = page.locator('.temple-info')
  const total = async value => assert.match(await page.locator('.sp-total strong, .receipt-total strong').innerText(), new RegExp(`^R\\$\\s${value},00$`))
  async function settle() {
    // Wait through the camera easing even on slower software renderers.
    await page.evaluate(async () => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      let previous, stable = 0
      for (let i = 0; i < 150; i++) {
        await frame()
        const current = document.querySelector('.temple-stage canvas + canvas').getContext('2d').badges
        stable = current && current === previous ? stable + 1 : 0
        if (stable >= 3) return
        previous = current
      }
      throw Error('Projeção não estabilizou')
    })
  }
  async function capture(step, fullPage = false) {
    await page.evaluate(() => document.fonts.ready)
    const metrics = await page.evaluate(() => [innerWidth, document.documentElement.clientWidth, document.documentElement.scrollWidth, navigator.maxTouchPoints > 0])
    console.log(name, step, metrics)
    assert.deepEqual(metrics, [width, width, width, touch])
    await page.screenshot({ path: `${output}/${name}-${step}.png`, fullPage, animations: 'disabled' })
  }
  async function change(label, accept) {
    const dialog = page.waitForEvent('dialog').then(async d => {
      assert.equal(d.type(), 'confirm')
      await (accept ? d.accept() : d.dismiss())
    })
    await Promise.all([dialog, press(label)])
  }
  async function loaded(day) {
    await page.locator('.temple-tag').first().waitFor()
    await settle()
    assert(await canvas.evaluate(el => !!el.getContext('webgl2')))
    assert.equal(await page.locator('select, .sp-plan, .temple-stage svg, input[type=radio]').count(), 0)
    const time = `${day} dez 2026 · 19h30`
    assert.deepEqual(await page.locator('time.sp-session').allTextContents(), [time, time])
    assert(await page.locator('#resumo time').isVisible())
    if (touch) assert.equal(await button('Revisar seleção').getAttribute('aria-expanded'), 'false')
  }
  async function start(day) {
    const card = page.locator('.musical-options label').filter({ hasText: `${day} dezembro` })
    await activate(card, { position: { x: 9, y: 9 } })
    assert(await card.getByRole('radio').isChecked())
    assert(await card.locator('svg').isVisible())
    assert.equal(await page.locator('.musical-options svg:visible').count(), 1)
    assert.match(await page.getByRole('status').innerText(), new RegExp(`${day} de dezembro às 19h30`))
    if (day === 11 && !touch) {
      await page.keyboard.press('ArrowRight')
      assert(await page.getByRole('radio', { name: /12 dez/ }).isChecked())
      await page.keyboard.press('ArrowLeft')
      assert(await card.getByRole('radio').isChecked())
    }
    await capture(`sessao-${day}`)
    const before = Date.now()
    await press('Escolher lugares')
    await loaded(day)
    console.log(name, 'WebGL2 + etiquetas estabilizadas (ms)', Date.now() - before)
    assert.equal(await page.locator('.sp-floors [aria-pressed=true]').count(), 0)
    assert(await button(next).isDisabled())
  }
  async function tags(n) {
    const boxes = await page.locator('.temple-tag').evaluateAll(tags => tags.map(t => t.getBoundingClientRect().toJSON()))
    const map = await canvas.boundingBox()
    assert.equal(boxes.length, n)
    for (const [i, b] of boxes.entries()) {
      assert(b.width >= 24 && b.x >= map.x && b.y >= map.y && b.right <= map.x + map.width && b.bottom <= map.y + map.height, JSON.stringify(b))
      for (const a of boxes.slice(i + 1)) assert(Math.hypot(a.x - b.x, a.y - b.y) >= b.width - 1)
    }
  }
  async function controls() {
    for (const label of ['Disponível', 'Selecionado', 'Cadeirante', 'Ocupado', 'Ampla']) assert((await page.locator('.temple-legend').innerText()).includes(label))
    const blocked = await page.locator('.temple-bar button, .temple-legend span').evaluateAll(els => els.filter(el => {
      const b = el.getBoundingClientRect()
      return !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
    }).map(el => el.ariaLabel || el.textContent))
    assert.deepEqual(blocked, [])
  }
  async function badge(text) {
    const point = await canvas.evaluate((el, t) => el.nextElementSibling.getContext('2d').badges.find(b => b.text === t), text)
    assert(point, `Sem marcador ${text}`)
    return { x: point.x, y: point.y }
  }
  const hit = position => activate(canvas, { position })
  async function enter(letter) {
    await sector(letter).press('Enter')
    await page.locator('.temple-nav').waitFor({ state: 'attached' })
    assert(await seat(`${letter}-101`).evaluate(el => document.activeElement === el))
  }
  async function back() {
    await press('Voltar aos setores')
    await settle()
  }
  async function drag() {
    const box = await canvas.boundingBox()
    const x = box.x + box.width / 2, y = box.y + 15
    assert(await canvas.evaluate((el, [x, y]) => document.elementFromPoint(x, y) === el, [x, y]))
    if (touch) {
      const cdp = await page.context().newCDPSession(page)
      for (let i = 0; i <= 5; i++) await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart', touchPoints: [{ x: x + i * 15, y }],
      })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    } else {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 75, y, { steps: 5 })
      await page.mouse.up()
    }
    await settle()
  }

  await page.goto('http://127.0.0.1:5178/')
  assert(await button('Escolher lugares').isDisabled())
  await page.locator('img').last().scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.images.length === 4 && [...document.images].every(i => i.naturalWidth === 1024))
  await page.evaluate(() => scrollTo(0, 0))
  await capture('evento', true)
  await start(11)
  await tags(10)
  await capture('geral')
  await controls()
  if (name === 'mobile' || name === 'desktop-1440') {
    const small = touch ? { width: 320, height: 640 } : { width: 1366, height: 768 }
    await page.setViewportSize(small)
    await settle()
    await tags(10)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), small.width)
    const map = await page.locator('.temple-view').boundingBox()
    const limit = touch ? (await page.locator('#resumo').boundingBox()).y : small.height
    console.log(name, small, 'fim do mapa', map.y + map.height, 'limite', limit)
    assert(map.y + map.height <= limit)
    await page.screenshot({ path: `${output}/${name}-compacto.png`, fullPage: true })
    await page.setViewportSize({ width, height })
    await settle()
  }
  const f = sector('F')
  assert.match(await info.innerText(), /Selecione um setor no mapa/)
  await activate(f)
  await settle()
  assert.match(await info.innerText(), /Setor F, Fundo .*7,00/)
  await total(0)
  await back()
  await press(/^Frente/)
  await settle()
  await tags(10)
  assert.equal(await f.getAttribute('data-muted'), 'true')
  assert(await f.isEnabled())
  if (!touch) {
    const onlyF = async () => {
      assert.deepEqual(await page.locator('.temple-tag[data-active=true]').allTextContents(), ['F'])
      assert.match(await info.innerText(), /^Setor F, Fundo .*7,00 .*disponíveis$/)
      assert.equal(await page.locator('.temple-nav').count(), 0)
    }
    await f.hover()
    await onlyF()
    // F-109 is the leftmost wide chair on the ground floor.
    const position = await canvas.evaluate(el => el.nextElementSibling.getContext('2d').badges
      .filter(b => b.text === 'A').sort((a, b) => a.x - b.x)[0])
    await canvas.hover({ position })
    await settle()
    await onlyF()
    await capture('hover-F')
    await hit(position)
  } else await activate(f)
  await button('Voltar aos setores').waitFor()
  await settle()
  await total(0)
  if (!touch) {
    await hit({ x: 115, y: 170 })
    assert.doesNotMatch(await info.innerText(), /Setor [EGHIJ]/)
    await total(0)
  }
  await hit(await badge('⊘'))
  await settle()
  await capture('ocupado')
  assert.match(await info.innerText(), /Ocupado/)
  assert.equal(await canvas.evaluate(el => el.style.cursor), 'not-allowed')
  assert(await button(next).isDisabled())
  const blocked = button(/^F-.*Ocupado/).first()
  assert.equal(await blocked.getAttribute('aria-disabled'), 'true')
  await blocked.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  await total(0)
  const first = await badge('1')
  await hit(first)
  await total(7)
  assert.match(await info.innerText(), /F-101.*Selecionado/)
  await hit(first)
  await total(0)
  await hit(first)
  await press(/^Tela cheia$/)
  await page.locator('.temple-full').waitFor()
  await settle()
  assert.match(await page.locator('.temple-bar strong').innerText(), /11 dez 2026 · 19h30/)
  await controls()
  await capture('tela-cheia')
  await press('Sair da tela cheia')
  await button(/^Tela cheia$/).waitFor()
  await back()
  await total(7)
  await tags(10)
  const before = await f.boundingBox()
  await press('Aproximar')
  await settle()
  const zoom = await f.boundingBox()
  assert(zoom.x < before.x - 12)
  await drag()
  assert((await f.boundingBox()).x > zoom.x + 50)
  await press('Afastar')
  await press('Visão geral')
  await settle()
  assert(Math.abs((await f.boundingBox()).x - before.x) < 2)
  await change('Voltar ao evento', false)
  await press(/^Fundo/)
  await settle()
  await total(7)
  await enter('A')
  await page.keyboard.press('Enter')
  await total(16)
  await press(/^Mezanino/)
  await settle()
  await tags(5)
  assert.equal(await f.count(), 0)
  await enter('M')
  await page.keyboard.press('Enter')
  await total(21)
  await page.reload()
  await loaded(11)
  await total(21)
  if (touch) await press('Revisar seleção')
  const groups = ['Térreo · Frente', 'Térreo · Fundo', 'Andar superior · Mezanino']
  const prices = ['R$ 9,00', 'R$ 7,00', 'R$ 5,00']
  const labels = locator => page.locator(locator).evaluateAll(nodes => nodes.map(n => n.innerText.replaceAll('\u00a0', ' ')))
  assert.deepEqual(await labels('#resumo h3'), groups.map((g, i) => `${g} · ${prices[i]} por lugar`))
  await capture('misto')
  await press(next)
  await page.reload()
  await total(21)
  assert.deepEqual(await labels('.receipt h2'), groups)
  assert.deepEqual(await labels('.receipt li b'), prices)
  assert.deepEqual(await labels('.receipt li span span'), ['(A-101)', '(F-101)', '(M-101)'])
  await capture('recibo-misto', true)
  await press('Editar seleção')
  await loaded(11)
  if (touch) await press('Revisar seleção')
  await press('Remover cadeira F-101')
  await total(14)
  if (touch) await page.keyboard.press('Escape')
  await press(/^Frente/)
  await settle()
  await enter('F')
  assert.equal(await seat('F-101').getAttribute('aria-pressed'), 'false')
  await total(14)
  console.log(name, 'PASS F sem atalho, Frente → F, Fundo → A, misto R$ 21, refresh, recibo, edição e remoção')
  await change('Voltar ao evento', true)
  assert(await page.getByRole('radio', { name: /11 dez/ }).isChecked())
  await start(12)
  await press(/^Fundo/)
  await activate(sector('H'))
  await settle()
  await total(0)
  const wide = await badge('A')
  if (!touch) {
    wide.x += 21 // Outside the badge: exercise the wide mesh raycast.
    wide.y -= 4
    await canvas.hover({ position: wide })
    assert.match(await info.innerText(), /H-108/)
  }
  await hit(wide)
  assert.equal(await seat('H-108').getAttribute('aria-pressed'), 'true')
  await total(7)
  await back()
  await enter('I')
  for (const key of ['End', 'ArrowUp', 'ArrowRight', 'Enter']) await page.keyboard.press(key)
  assert.equal(await seat('I-907').getAttribute('aria-pressed'), 'true')
  await total(14)
  await settle()
  await capture('espaco')
  await press(next)
  await page.reload()
  await total(14)
  assert.match(await page.locator('main').innerText(), /Cadeira ampla 8 \(H-108\)[\s\S]*Espaço para cadeirante 7 \(I-907\)/)
  await capture('especiais', true)
  await press('Editar seleção')
  await loaded(12)
  await enter('I')
  assert.equal(await seat('I-907').getAttribute('aria-pressed'), 'true')
  assert.equal(await seat('I-907').getAttribute('aria-disabled'), 'false')
  await press(/^Mezanino/)
  await settle()
  await total(14)
  if (touch) await press('Revisar seleção')
  await press('Remover cadeira ampla H-108')
  await total(7)
  await press('Remover espaço para cadeirante I-907')
  await total(0)
  if (touch) await page.keyboard.press('Escape')
  await tags(5)
  assert.equal(await sector('A').count(), 0)
  await capture('mezanino')
  await enter('M')
  await page.keyboard.press('Enter')
  await page.keyboard.press('End')
  await page.keyboard.press('Space')
  await total(10)
  await settle()
  await capture('cadeiras')
  if (touch) {
    await press('Revisar seleção')
    assert(await page.locator('#resumo').evaluate(el => el === document.activeElement))
    await capture('resumo')
    await page.keyboard.press('Escape')
    assert(await button('Remover cadeira M-402').isHidden())
    await press('Revisar seleção')
  }
  await press('Remover cadeira M-402')
  await total(5)
  await page.reload()
  await loaded(12)
  await total(5)
  await enter('M')
  assert.equal(await seat('M-101').getAttribute('aria-pressed'), 'true')
  await canvas.evaluate(el => el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await button('Tentar novamente').waitFor()
  const alert = page.getByRole('alert')
  assert.match(await alert.innerText(), /WebGL/)
  assert.equal(await alert.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(25, 32, 58)')
  assert(await button('Aproximar').isDisabled())
  assert.match(await info.innerText(), /seleção foi mantida/)
  await capture('webgl')
  await press('Tentar novamente')
  await page.locator('.temple-nav').waitFor({ state: 'attached' })
  assert(await canvas.evaluate(el => !el.getContext('webgl2').isContextLost()))
  assert.equal(await seat('M-101').getAttribute('aria-pressed'), 'true')
  await total(5)
  await press(next)
  await page.reload()
  await page.getByRole('heading', { name: 'Seleção confirmada' }).waitFor()
  const text = await page.locator('main').innerText()
  for (const detail of ['12 de dezembro de 2026 · 19h30', 'Andar superior · Mezanino', 'Setor M · Fila 1 · Cadeira 1']) assert(text.includes(detail))
  await total(5)
  await capture('confirmacao', true)
  await press('Editar seleção')
  await loaded(12)
  await enter('M')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await total(10)
  await press(next)
  await total(10)
  await press('Começar novamente')
  await page.reload()
  assert(await button('Escolher lugares').isDisabled())
  assert.equal(await page.locator('input:checked').count(), 0)
  await change(reset, false)
  await start(12)
  await press(/^Mezanino/)
  await enter('M')
  assert.equal(await seat('M-101').getAttribute('aria-disabled'), 'true')
  assert.equal(await seat('M-402').getAttribute('aria-disabled'), 'true')
  await page.keyboard.press('Enter')
  await total(0)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await total(5)
  await press(next)
  assert.match(await page.locator('main').innerText(), /M-201/)
  await press('Começar novamente')
  await start(11)
  await enter('F')
  assert.equal(await seat('F-101').getAttribute('aria-disabled'), 'true')
  await press(/^Mezanino/)
  await enter('M')
  assert.equal(await seat('M-101').getAttribute('aria-disabled'), 'true')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await total(5)
  await press(next)
  await change(reset, true)
  await start(12)
  await press(/^Mezanino/)
  await enter('M')
  for (const id of ['M-101', 'M-201', 'M-402']) assert.equal(await seat(id).getAttribute('aria-disabled'), 'false')
  await page.close()
  console.log('PASS', name, 'sessões, etiquetas, ocupação, fullscreen, zoom/pan, especiais, rascunho, retry, edição, novas compras e reset')
}
try {
  await journey('mobile', 390, 844, true)
  await journey('desktop-1440', 1440, 1000, false)
  await journey('tablet', 820, 1180, true)
  await journey('desktop', 1639, 939, false)
  assert.deepEqual(errors, [])
  console.log('PASS sem erros de console/runtime ou overflow horizontal da página')
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
