import { useRef, useState, type KeyboardEvent } from 'react'
import { Accessibility } from 'lucide-react'
import type { Seat } from './types'
import { sections, type Choice, type Section } from './venue'
import Plan from './Plan'
import './seat-picker.css'

export { seatMap } from './venue'

type Props = { tier?: Choice['tier']; selected: Seat[]; onChange: (seats: Seat[]) => void }

function Detail({ section, zoom, ids, toggle }: { section: Section; zoom: number; ids: Set<string>; toggle: (seat: Seat) => void }) {
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const slots = (row: Section['chairs'][number]) => row.reduce((n, c) => n + (c.kind === 'regular' ? 1 : 2), 0)
  function navigate(e: KeyboardEvent, row: number, column: number) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
    if (!dx && !dy) return
    e.preventDefault()
    const line = section.chairs[row]
    const next = section.chairs[row + dy]
    if (!next) return
    const target = dx ? line[column + dx] : next.reduce((a, b) => {
      const distance = (c: typeof a) => Math.abs(c.x - line[column].x)
      return distance(a) <= distance(b) ? a : b
    })
    if (target) refs.current.get(target.seat.id)?.focus()
  }
  return <div className="sp-detail" style={{ minWidth: `${section.width * 3.55 + 6}em`, fontSize: 14 * zoom }}>
    {section.chairs.map((row, i) => {
      const bay = section.chairs[i - 1]?.filter(c => c.kind === 'wheelchair').length ?? 0
      const offset = section.name === 'A' ? 0 : (section.width - slots(row) + bay * 2) / 2
      return <div className="Row" key={i}>
        <span className="RowNumber">F{i + 1}</span>
        <div className="sp-line" style={{ width: `${section.width * 3.55}em`, paddingLeft: `${offset * 3.55}em` }}>
          {row.map(({ seat, kind }, j) => {
            const space = kind === 'wheelchair'
            const accessible = seat.row === 1 && 'DEJ'.includes(section.name) && (j === 0 || j === row.length - 1)
            const label = space ? 'Espaço para cadeira de rodas' : 'Cadeira'
            const info = accessible ? ', acessível' : kind === 'wide' ? ', poltrona ampla individual' : ''
            return <button key={seat.id} className={`Seat Seat--enabled sp-${kind}`} aria-pressed={ids.has(seat.id)}
              ref={el => { if (el) refs.current.set(seat.id, el); else refs.current.delete(seat.id) }}
              aria-label={`${label} ${seat.number}, fileira ${seat.row}, setor ${seat.section}${info}`}
              onKeyDown={e => navigate(e, i, j)} onClick={() => toggle(seat)}>
              {(space || accessible) && <Accessibility aria-hidden="true" size="1.2em" />}
              {ids.has(seat.id) && '✓'}{seat.number}
            </button>
          })}
        </div>
      </div>
    })}
  </div>
}

export default function SeatPicker({ tier = 'front', selected, onChange }: Props) {
  const [section, setSection] = useState<Section>()
  const [zoom, setZoom] = useState(1)
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  function show(next?: Section) {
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
      {section ? <button onClick={() => show()}>← Voltar à planta</button> : <h2>{tier === 'upper' ? 'Mezanino' : 'Térreo'}</h2>}
      <div>
        <button aria-label="Reduzir zoom" disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.25)}>−</button>
        <button aria-label="Restaurar zoom" onClick={() => setZoom(1)}>{zoom * 100}%</button>
        <button aria-label="Ampliar zoom" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.25)}>+</button>
      </div>
    </div>
    {section ? <p><strong>Setor {section.name}</strong> · Arraste para explorar. Toque no lugar para marcar ou desmarcar.</p>
      : <p>Escolha um setor em destaque. Amplie e arraste para explorar.</p>}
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
        : <div style={{ width: `${zoom * 100}%` }}><Plan tier={tier} open={show} selected={ids} /></div>}
    </div>
    {!section && <div className="sp-shortcuts">{sections.filter(s => s.tier === tier).map(s =>
      <button key={s.name} onClick={() => show(s)}>Setor {s.name}{selected.some(seat => seat.section === s.name) && ' ✓'}</button>)}</div>}
    <small>Planta ilustrativa · Fileira 1 mais próxima do palco.
      {section && 'FGHI'.includes(section.name) && ' A poltrona ampla é individual.'}
      {section?.name === 'I' && ' I-907 a I-909: espaços para cadeira de rodas, sem poltrona fixa.'}
      {section && 'DEJ'.includes(section.name) && ' As cadeiras sinalizadas na primeira fila são acessíveis.'}
    </small>
  </section>
}
