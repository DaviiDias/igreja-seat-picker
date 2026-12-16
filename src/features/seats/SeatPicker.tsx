import { useRef, useState } from 'react'
import type { Seat } from './types'
import { sections, tiers, type Choice, type Section } from './venue'
import './seat-picker.css'

export { seatMap } from './venue'

type Props = { tier?: Choice['tier']; selected: Seat[]; onChange: (seats: Seat[]) => void }

function Plan({ tier, open }: Pick<Choice, 'tier'> & { open: (section: Section) => void }) {
  const upper = tier === 'upper'
  return <svg className="sp-plan" viewBox="0 0 1200 900" aria-label={upper ? 'Mezanino' : 'Térreo'}>
    <text x={upper ? 775 : 600} y="66">Entrada ↓</text>
    {upper ? <>
      <path d="M90 275H1150" stroke="#f5c568" strokeWidth="5" />
      <text x="600" y="465">Vista aberta para o palco</text>
    </> : <path d="M600 105V685 M209 598 A476 476 0 0 1 991 598" fill="none" stroke="#737d97" strokeDasharray="10 12" strokeWidth="4" />}
    {sections.filter(s => s.floor === (upper ? 'upper' : 'ground')).map(s => {
      const active = s.tier === tier
      return <g key={s.name} className="sp-block" role="button" aria-disabled={!active} tabIndex={active ? 0 : -1}
        aria-label={`Setor ${s.name}, ${tiers[s.tier].label}, ${s.chairs.flat().length} lugares`}
        onClick={() => active && open(s)} onKeyDown={event => {
          if (active && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); open(s) }
        }}>
        <polygon points={s.outline} />
        {s.chairs.flat().map(({ seat, x, y }) => <circle key={seat.id} cx={x} cy={y} r="2" />)}
        <g transform={`translate(${s.center.x} ${s.center.y})`}>
          <circle r="40" /><text y="17">{s.name}</text>
        </g>
      </g>
    })}
    <path d="M305 790L375 720H825L895 790V860H305Z" fill="#283453" stroke="#f5c568" strokeWidth="3" />
    <text x="600" y="777">PALCO</text>
    <rect x="415" y="800" width="370" height="40" rx="8" fill="#f5c568" />
    <text x="600" y="832" style={{ fill: '#10152b', fontSize: 30 }}>TELÃO</text>
  </svg>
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
    {section ? <p><strong>Setor {section.name}</strong> · Arraste para explorar. Toque na cadeira para marcar ou desmarcar.{section.demonstrative && ' Contagem demonstrativa.'}</p>
      : <p>Escolha um setor em destaque. Amplie e arraste para explorar.</p>}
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
      {section ? <div className="sp-detail" style={{ minWidth: (section.width * 50 + 80) * zoom, fontSize: 14 * zoom }}>
        {[...section.chairs].reverse().map(row => <div className="Row" key={row[0].seat.row}>
          <span className="RowNumber">F{row[0].seat.row}</span>
          {row.map(({ seat }) => <button key={seat.id} className="Seat Seat--enabled" aria-pressed={ids.has(seat.id)}
            aria-label={`Cadeira ${seat.number}, fileira ${seat.row}, setor ${seat.section}`} onClick={() => toggle(seat)}>
            {ids.has(seat.id) && '✓'}{seat.number}
          </button>)}
        </div>)}

      </div> : <div style={{ width: `${zoom * 100}%` }}><Plan tier={tier} open={show} /></div>}
    </div>
    {section && <div className="sp-stage">↓ Palco</div>}
    {!section && <div className="sp-shortcuts">{sections.filter(s => s.tier === tier).map(s =>
      <button key={s.name} onClick={() => show(s)}>Setor {s.name}{selected.some(seat => seat.section === s.name) && ' ✓'}</button>)}</div>}
    <small>Planta ilustrativa · Fileira 1 mais próxima do palco. Quantidades estimadas nos setores A–D, G e K.</small>
  </section>
}
