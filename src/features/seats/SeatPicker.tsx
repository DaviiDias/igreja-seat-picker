import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Accessibility } from 'lucide-react'
import type { Seat } from './types'
import { sections, unavailable, type Choice, type Section } from './venue'
import Plan from './Plan'
import './seat-picker.css'

export { seatMap } from './venue'

type Props = { tier: Choice['tier']; selected: Seat[]; onChange: (seats: Seat[]) => void; onTier: (tier: Choice['tier']) => boolean }

function Detail({ section, zoom, ids, toggle }: { section: Section; zoom: number; ids: Set<string>; toggle: (seat: Seat) => void }) {
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const { rows, width, height, transform } = section.detail
  const map = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const view = map.current!.parentElement!
    const chosen = view.querySelector<HTMLElement>('.Seat[aria-pressed=true]')
    const center = chosen?.offsetLeft ?? (section.name === 'A' ? 0 : width / 2)
    view.scrollLeft = center - view.clientWidth / 2
    view.scrollTop = chosen ? chosen.offsetTop - view.clientHeight / 2 : 0
  }, [section, width])
  function navigate(e: KeyboardEvent, row: number, column: number) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!dx && !dy) return
    e.preventDefault()
    const line = rows[row]
    const free = (c: typeof line[number]) => !unavailable.has(c.seat.id)
    if (dx) {
      for (let j = column + dx; line[j]; j += dx) {
        if (!free(line[j])) continue
        refs.current.get(line[j].seat.id)?.focus()
        break
      }
      return
    }
    const next = rows[row + (dy === 1 && line[column].kind === 'wheelchair' ? 2 : dy)]?.filter(free)
    if (!next?.length) return
    const target = next.reduce((a, b) => {
      const distance = (c: typeof a) => Math.abs(c.x - line[column].x)
      return distance(a) <= distance(b) ? a : b
    })
    if (target) refs.current.get(target.seat.id)?.focus()
  }
  return <div ref={map} className="sp-detail" style={{ width: width * zoom, height: height * zoom, fontSize: 14 * zoom }}>
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`}>
      <path d={section.outline} transform={transform} />
    </svg>
    <div className="sp-row-labels" aria-hidden="true">
      {rows.map((row, i) => {
        const first = row.find(c => c.kind !== 'wheelchair')!
        return <span className="RowNumber" key={i} style={{ top: first.y * zoom }}>F{i + 1}</span>
      })}
    </div>
    {rows.map((row, i) => <div className="Row" key={i}>
      {row.map(({ seat, kind, x, y, tilt }, j) => {
        const space = kind === 'wheelchair'
        const taken = unavailable.has(seat.id)
        const accessible = seat.row === 1 && 'DEJ'.includes(section.name) && (j === 0 || j === row.length - 1)
        const label = space ? 'Espaço para cadeira de rodas' : 'Cadeira'
        const info = accessible ? ', acessível' : kind === 'wide' ? ', poltrona ampla individual' : ''
        return <button key={seat.id} disabled={taken} className={`Seat sp-${kind}`} aria-pressed={ids.has(seat.id)}
          style={{ left: x * zoom, top: y * zoom, transform: `translate(-50%, -50%) rotate(${tilt}rad)` }}
          ref={el => { if (el) refs.current.set(seat.id, el); else refs.current.delete(seat.id) }}
          aria-label={`${label} ${seat.number}, fileira ${seat.row}, setor ${seat.section}${info}${taken ? ', indisponível' : ''}`}
          onKeyDown={e => navigate(e, i, j)} onClick={() => toggle(seat)}>
          {(space || accessible) && <Accessibility aria-hidden="true" size="1.2em" />}
          {ids.has(seat.id) && '✓'}{seat.number}
        </button>
      })}
    </div>)}
  </div>
}

export default function SeatPicker({ tier, selected, onChange, onTier }: Props) {
  const [section, setSection] = useState<Section>()
  const [zoom, setZoom] = useState(1)
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  if (section && section.tier !== tier) {
    setSection(undefined)
    setZoom(1)
  }
  function show(next?: Section) {
    if (next && next.tier !== tier && !onTier(next.tier)) return
    setSection(next)
    setZoom(1)
    const view = viewport.current!
    view.scrollTop = view.scrollLeft = 0
    view.focus({ preventScroll: true })
  }
  const ids = new Set(selected.map(s => s.id))
  function toggle(seat: Seat) {
    onChange(ids.has(seat.id) ? selected.filter(item => item.id !== seat.id) : [...selected, seat])
  }
  return <section className="sp-picker" aria-label="Escolha de cadeiras">
    <div className="sp-tools">
      {section ? <button onClick={() => show()}>← Voltar à planta</button> : <h2>Auditório</h2>}
      <div>
        <button aria-label="Reduzir zoom" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.25)}>−</button>
        <button aria-label="Restaurar zoom" onClick={() => setZoom(1)}>{zoom * 100}%</button>
        <button aria-label="Ampliar zoom" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.25)}>+</button>
      </div>
    </div>
    {section ? <p><strong>Setor {section.name}</strong> · Arraste para explorar. Toque no lugar para marcar ou desmarcar.</p>
      : <p>Escolha qualquer setor. A categoria e o preço acompanham o setor escolhido.</p>}
    {section && <div className="sp-stage">↑ Palco</div>}
    <div className="sp-view" tabIndex={0} ref={viewport} role="region" aria-label={section ? `Setor ${section.name}` : 'Visão geral'}
      onPointerDown={e => {
        drag.current = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, y: e.clientY, moved: false } : null
      }} onPointerMove={e => {
        const start = drag.current
        if (!start || e.buttons !== 1) return
        const dx = start.x - e.clientX, dy = start.y - e.clientY
        if (!start.moved && Math.hypot(dx, dy) < 5) return
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.scrollBy(dx, dy)
        drag.current = { x: e.clientX, y: e.clientY, moved: true }
      }} onClickCapture={e => { if (e.detail && drag.current?.moved) e.stopPropagation() }}>
      {section ? <Detail section={section} zoom={zoom} ids={ids} toggle={toggle} />
        : <div style={{ width: `${zoom * 100}%` }}><Plan open={show} selected={ids} /></div>}
    </div>
    {!section && <div className="sp-shortcuts">{sections.map(s =>
      <button key={s.name} onClick={() => show(s)}>Setor {s.name}{selected.some(seat => seat.section === s.name) && ' ✓'}</button>)}</div>}
    <small>Planta ilustrativa · Cinza: indisponível. A fila 1 fica mais perto do palco.
      {section && 'FGHI'.includes(section.name) && ' A poltrona ampla é individual.'}
      {section?.name === 'I' && ' I-907 a I-909: espaços para cadeira de rodas, sem poltrona fixa.'}
      {section && 'DEJ'.includes(section.name) && ' As cadeiras sinalizadas na primeira fila são acessíveis.'}
    </small>
  </section>
}
