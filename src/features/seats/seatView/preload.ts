import { glideUrl, panoramaFaces, panoramaFolder } from './media'

// Downloads a seat's 360° and glide as soon as the seat is chosen, so its view opens at once.
// Chosen seats download one at a time, and wait while a glide is being watched.
type Download = {
  controller: AbortController
  glide: Promise<string>
  resolve: (source: string) => void
  started: boolean
  finished: boolean
  progress: number
  objectUrl?: string
}
type Connection = { saveData?: boolean }

// The player starts a video it streams itself at about 70% of the file. Below this share, streaming
// from the start is quicker than waiting for the rest of the download.
const worthWaiting = .3
const downloads = new Map<string, Download>()
let watching = false

function add(id: string) {
  let resolve: Download['resolve'] = () => {}
  const glide = new Promise<string>(settle => { resolve = settle })
  const controller = new AbortController()
  downloads.set(id, { controller, glide, resolve, started: false, finished: false, progress: 0 })
}

async function fetchFace(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  await response.arrayBuffer()
}

async function fetchGlide(url: string, download: Download) {
  const response = await fetch(url, { signal: download.controller.signal })
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`)
  const size = Number(response.headers.get('content-length'))
  const reader = response.body.getReader()
  const chunks: BlobPart[] = []
  let received = 0
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    chunks.push(part.value)
    received += part.value.length
    download.progress = size ? received / size : 0
  }
  return new Blob(chunks, { type: 'video/mp4' })
}

async function start(id: string, download: Download) {
  download.started = true
  const { signal } = download.controller
  try {
    // The 360° faces only need to reach the browser's cache, where the viewer finds them.
    const faces = panoramaFaces.map(face => fetchFace(`${panoramaFolder(id)}/${face}.webp`, signal))
    await Promise.all(faces)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const video = await fetchGlide(glideUrl(id), download)
      signal.throwIfAborted()
      download.objectUrl = URL.createObjectURL(video)
      download.resolve(download.objectUrl)
    }
  } catch {
    // The player then streams the video itself, and skips the glide when it cannot.
    download.resolve(glideUrl(id))
  }
  download.finished = true
  startNext()
}

function startNext() {
  const entries = [...downloads]
  if (watching || entries.some(([, download]) => download.started && !download.finished)) return
  const next = entries.find(([, download]) => !download.started)
  if (next) void start(...next)
}

export function preloadSeat(id: string) {
  const { connection } = navigator as Navigator & { connection?: Connection }
  if (connection?.saveData || downloads.has(id)) return
  add(id)
  startNext()
}

// The glide of the seat being opened: the downloaded file, or its address when streaming is quicker.
// The other seats give it the whole connection until resumePreloads.
export function openGlide(id: string): Promise<string> {
  watching = true
  for (const [other, download] of [...downloads]) {
    if (other === id || !download.started || download.finished) continue
    download.controller.abort()
    add(other)
  }
  const download = downloads.get(id)
  if (download?.objectUrl || (download && download.progress >= worthWaiting)) return download.glide
  download?.controller.abort()
  downloads.delete(id)
  return Promise.resolve(glideUrl(id))
}

export function resumePreloads() {
  watching = false
  startNext()
}

export function forgetSeat(id: string) {
  const download = downloads.get(id)
  if (!download) return
  downloads.delete(id)
  download.controller.abort()
  if (download.objectUrl) URL.revokeObjectURL(download.objectUrl)
  startNext()
}

export function forgetAllSeats() {
  const ids = [...downloads.keys()]
  for (const id of ids) forgetSeat(id)
}
