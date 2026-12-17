import plan from './model/plan.json'
import { sections, tiers, unavailable, type Section } from './venue'

const points = (face: number[][]) => face.map(p => p.join(',')).join(' ')

function Stage() {
  return <g aria-hidden="true">
    <polyline points={points(plan.walls)} fill="none" stroke="#586480" strokeWidth=".1" />
    {[plan.landing, ...plan.passages].map((face, i) => <polygon key={i} points={points(face)} fill="#37435e" />)}
    <polygon points={points(plan.platform)} fill="#344160" stroke="#f5c568" strokeWidth=".1" />
    {plan.stairs.map((face, i) => <polygon key={i} points={points(face)} fill="#4b5978" stroke="#10152b" strokeWidth=".05" />)}
    {plan.risers.map((face, i) => <polygon key={i} points={points(face)} fill="#222d46" />)}
    <polyline points={points(plan.screen)} stroke="#f5c568" strokeWidth=".23" />
    <text y="-2.2">PALCO</text>
  </g>
}

type Props = { open: (section: Section) => void; selected: Set<string> }
export default function Plan({ open, selected }: Props) {
  return <svg className="sp-plan" viewBox="-24.5 -11 49 41.5" aria-label="Térreo e mezanino">
    <Stage />
    <text y="23.6">Mezanino</text>
    <text y="29.6">Entrada ↑</text>
    {sections.map(s => {
      const free = s.chairs.flat().filter(c => !unavailable.has(c.seat.id)).length
      return <g key={s.name} className="sp-block" role="button" tabIndex={0}
        transform={s.floor === 'upper' ? 'translate(0 5)' : undefined}
        aria-label={`Setor ${s.name}, ${tiers[s.tier].label}, ${free} lugares disponíveis`}
        onClick={() => open(s)} onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(s) }
        }}>
        <path d={s.outline} />
        {s.chairs.flat().map(({ seat, x, y, kind }) => {
          const fill = unavailable.has(seat.id) ? '#8993aa' : selected.has(seat.id) ? '#fff' : 'currentColor'
          if (kind === 'regular') return <circle key={seat.id} cx={x} cy={y} r=".17" fill={fill} />
          const h = kind === 'wide' ? .34 : 1.36
          return <rect key={seat.id} x={x - .43} y={y - h / 2} width=".86" height={h} rx=".13" fill={fill}
            transform={`rotate(${-Math.atan2(x, y + 8.45) * 180 / Math.PI} ${x} ${y})`} />
        })}
        <g transform={`translate(${s.center.x} ${s.center.y})`}>
          <circle r={s.floor === 'upper' ? '1' : '1.16'} fill="currentColor" stroke="#10152b" strokeWidth=".09" />
          <text dy=".35em">{s.name}</text>
        </g>
      </g>
    })}
  </svg>
}
