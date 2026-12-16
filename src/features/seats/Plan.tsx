import plan from './model/plan.json'
import { sections, tiers, type Choice, type Section } from './venue'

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

type Props = Pick<Choice, 'tier'> & { open: (section: Section) => void; selected: Set<string> }
export default function Plan({ tier, open, selected }: Props) {
  const upper = tier === 'upper'
  return <svg className="sp-plan" viewBox={upper ? '-17 14 34 12' : '-24.5 -11 49 35.5'} aria-label={upper ? 'Mezanino' : 'Térreo'}>
    {upper ? <><text y="16.6">↑ Palco</text><path d="M-15 18.5H15" stroke="#f5c568" strokeWidth=".08" /></> : <Stage />}
    <text y={upper ? 25 : 23.7}>Entrada ↑</text>
    {sections.filter(s => s.floor === (upper ? 'upper' : 'ground')).map(s => {
      const active = s.tier === tier
      return <g key={s.name} className="sp-block" role="button" aria-disabled={!active} tabIndex={active ? 0 : -1}
        aria-label={`Setor ${s.name}, ${tiers[s.tier].label}, ${s.chairs.flat().length} lugares`}
        onClick={() => active && open(s)} onKeyDown={event => {
          if (active && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); open(s) }
        }}>
        <path d={s.outline} />
        {s.chairs.flat().map(({ seat, x, y, kind }) => {
          const fill = selected.has(seat.id) ? '#fff' : 'currentColor'
          if (kind === 'regular') return <circle key={seat.id} cx={x} cy={y} r=".17" fill={fill} />
          const h = kind === 'wide' ? .34 : 1.36
          return <rect key={seat.id} x={x - .43} y={y - h / 2} width=".86" height={h} rx=".13" fill={fill}
            transform={`rotate(${-Math.atan2(x, y + 8.45) * 180 / Math.PI} ${x} ${y})`} />
        })}
        <g transform={`translate(${s.center.x} ${s.center.y})`}>
          <circle r={upper ? '1' : '1.16'} fill="currentColor" stroke="#10152b" strokeWidth=".09" />
          <text dy=".35em">{s.name}</text>
        </g>
      </g>
    })}
  </svg>
}
