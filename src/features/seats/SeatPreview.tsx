import { useEffect, useRef, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import type { Seat } from './types'
import { placeLabel } from './venue'
import type { mount } from './seatView'

export default function SeatPreview({ seat, close }: { seat: Seat; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controls = useRef<Awaited<ReturnType<typeof mount>>>(undefined)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [mode, setMode] = useState<'loading' | 'interactive' | 'still'>('loading')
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
    import('./seatView').then(async ({ mount }) => {
      if (signal.aborted) return
      const view = await mount(target, seat.id, signal)
      if (signal.aborted || !view) return
      controls.current = view
      setMode('interactive')
    }).catch(fallback).finally(() => clearTimeout(timeout))
    return () => { clearTimeout(timeout); controller.abort(); modal.close() }
  }, [seat.id])

  return <dialog className="sp-preview" ref={dialog} aria-labelledby="sp-preview-title" onCancel={close}
    onKeyDown={e => {
      const dx = Number(e.key === 'ArrowLeft') - Number(e.key === 'ArrowRight')
      const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
      if (dx || dy) { e.preventDefault(); controls.current?.look(dx * .1, dy * .1) }
    }}>
    <header>
      <div><h2 id="sp-preview-title">Vista do lugar {seat.id}</h2>
        <span>Setor {seat.section} · Fila {seat.row} · {placeLabel(seat)}</span>
      </div>
      <button aria-label="Fechar vista" onClick={close}><X /></button>
    </header>
    <div className="sp-scene">
      {mode === 'still' ? <img src={`/tambore/${seat.section}.jpg`} alt={`Vista aproximada do centro do setor ${seat.section}`} /> :
        <canvas ref={canvas} aria-label="Vista em 3D do palco" onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY }
        }} onPointerMove={e => {
          if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
          const scale = 2 / e.currentTarget.clientWidth
          controls.current?.look((e.clientX - drag.current.x) * scale, (e.clientY - drag.current.y) * scale)
          drag.current = { x: e.clientX, y: e.clientY }
        }} onLostPointerCapture={() => { drag.current = null }} />}
      {mode === 'loading' && <span role="status">Carregando a vista…</span>}
    </div>
    <footer>
      <span aria-live="polite">Simulação aproximada · {mode === 'still' ? `Imagem do centro do setor ${seat.section}, não da cadeira exata.` : 'Arraste ou use as setas para olhar ao redor.'}</span>
      {mode === 'interactive' && <button onClick={() => controls.current?.reset()}><RotateCcw size={17} /> Voltar ao palco</button>}
    </footer>
  </dialog>
}
