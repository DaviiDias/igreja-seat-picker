import { useEffect, useRef, useState } from 'react'
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { Seat } from '../types'
import { panoramaFolder, previewUrl } from './media'
import { openGlide, resumePreloads } from './preload'
import type { mount } from './panorama'
import './seat-view.css'

type Controls = Awaited<ReturnType<typeof mount>>

// Plays the rendered glide to the seat; calls done when it ends, is skipped, or cannot play.
function Glide({ id, done }: { id: string; done: () => void }) {
  const [source, setSource] = useState<string>()
  useEffect(() => {
    let active = true
    openGlide(id).then(url => { if (active) setSource(url) })
    return () => { active = false; resumePreloads() }
  }, [id])
  if (!source) return <span role="status">Carregando o voo até o lugar…</span>
  return <video className="sv-glide" src={source} autoPlay muted playsInline preload="auto"
    aria-label={`Voo até o lugar ${id}`} onEnded={done} onError={done} onPointerDown={done} />
}

function Actions({ controls }: { controls: Controls }) {
  return <div className="sv-actions">
    <button aria-label="Aproximar" onClick={() => controls?.zoom(-8)}><ZoomIn size={17} /></button>
    <button aria-label="Afastar" onClick={() => controls?.zoom(8)}><ZoomOut size={17} /></button>
    <button onClick={() => controls?.reset()}><RotateCcw size={17} /> Voltar ao palco</button>
  </div>
}

export default function SeatView({ seat, label, close }: { seat: Seat; label: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controls = useRef<Controls>(undefined)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [mode, setMode] = useState<'loading' | 'interactive' | 'still'>('loading')
  const [gliding, setGliding] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const modal = dialog.current!, target = canvas.current!
    modal.showModal()
    const controller = new AbortController()
    const { signal } = controller
    function fallback() {
      if (signal.aborted) return
      controller.abort()
      controls.current = undefined
      setMode('still')
    }
    target.addEventListener('webglcontextlost', fallback, { signal })
    const timeout = setTimeout(fallback, 20000)
    import('./panorama').then(async ({ mount }) => {
      if (signal.aborted) return
      const view = await mount(target, panoramaFolder(seat.id), signal)
      if (signal.aborted || !view) return
      controls.current = view
      setMode('interactive')
    }).catch(fallback).finally(() => clearTimeout(timeout))
    return () => { clearTimeout(timeout); controller.abort(); modal.close() }
  }, [seat.id])

  return <dialog className="sv-dialog" ref={dialog} aria-labelledby="sv-title" onCancel={close}
    onKeyDown={e => {
      const dx = Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight')
      const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
      const zoom = Number(e.key === '-') - Number(e.key === '+' || e.key === '=')
      if (dx || dy || zoom) setGliding(false)
      if (dx || dy) { e.preventDefault(); controls.current?.look(dx * .1, dy * .1) }
      if (zoom) { e.preventDefault(); controls.current?.zoom(zoom * 8) }
    }}>
    <header>
      <div><h2 id="sv-title">Vista do lugar {seat.id}</h2><span>Setor {seat.section} · Fila {seat.row} · {label}</span></div>
      <button aria-label="Fechar vista" onClick={close}><X /></button>
    </header>
    <div className="sv-scene">
      {mode !== 'interactive' && <img src={previewUrl(seat.id)} alt={`Vista do lugar ${seat.id}`} />}
      {mode !== 'still' && <canvas ref={canvas} aria-label={`Vista em 360° do lugar ${seat.id}`}
        onWheel={e => {
          setGliding(false)
          controls.current?.zoom(Math.sign(e.deltaY) * 4)
        }}
        onPointerDown={e => {
          // Someone already looking around is not interrupted by a glide that arrives late.
          setGliding(false)
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }} onPointerMove={e => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const scale = 2 / e.currentTarget.clientWidth
          controls.current?.look((e.clientX - drag.current.x) * scale, (e.clientY - drag.current.y) * scale)
          drag.current = { x: e.clientX, y: e.clientY }
        }} onLostPointerCapture={() => { drag.current = null }} />}
      {gliding && mode !== 'still' && <Glide id={seat.id} done={() => setGliding(false)} />}
      {mode === 'loading' && !gliding && <span role="status">Carregando a vista em 360°…</span>}
    </div>
    <footer>
      <span aria-live="polite">Render do modelo · {mode === 'interactive' ? 'Arraste ou use as setas para olhar ao redor.' : `Vista do lugar ${seat.id}`}</span>
      {mode === 'interactive' && <Actions controls={controls.current} />}
    </footer>
  </dialog>
}
