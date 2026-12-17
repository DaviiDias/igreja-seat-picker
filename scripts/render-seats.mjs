// With the Vite dev server running on port 5178, run node scripts/render-seats.mjs
// after changing the auditorium, chair positions, or camera settings.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const { seats } = JSON.parse(await readFile('src/features/seats/model/views.json', 'utf8'))
const output = 'public/tambore'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:5178/')
  const render = await page.evaluateHandle(async () => {
    const { createRoom } = await import('/src/features/seats/seatView.ts')
    const canvas = document.createElement('canvas')
    const room = await createRoom(canvas, new AbortController().signal)
    room.setSize(768, 432)
    return id => {
      room.seatCamera(id)
      room.render()
      return canvas.toDataURL('image/webp', .8)
    }
  })
  const ids = Object.keys(seats)
  for (const [index, id] of ids.entries()) {
    const data = await render.evaluate((draw, key) => draw(key), id)
    if (!data.startsWith('data:image/webp;base64,')) throw Error(`Failed to render ${id}`)
    await writeFile(`${output}/${id}.webp`, Buffer.from(data.split(',')[1], 'base64'))
    if ((index + 1) % 100 === 0) console.log(`${index + 1}/${ids.length}`)
  }
  console.log(`Rendered ${ids.length} seat views`)
} finally {
  await browser.close()
}
