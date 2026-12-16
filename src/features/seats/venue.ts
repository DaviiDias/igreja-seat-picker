import plan from './model/plan.json'
import type { Seat } from './types'

export type Choice = { day: 11 | 12; tier: 'front' | 'back' | 'upper' }
export const tiers = {
  front: { label: 'Frente', price: 9 },
  back: { label: 'Fundo', price: 7 },
  upper: { label: 'Mezanino', price: 5 },
}

type Chair = { seat: Seat; x: number; y: number; kind: 'regular' | 'wide' | 'wheelchair' }
const rows = new Map<string, Chair[][]>()

// Blender's X/Z plane, in metres. The last two digits are always the seat number.
for (const [id, [x, y, kind]] of Object.entries(plan.seats)) {
  const section = id[0], row = Number(id.slice(2, -2)), number = Number(id.slice(-2))
  const seat: Seat = { id, section, row, number, floor: section >= 'K' ? 'upper' : 'ground' }
  const block = rows.get(section) ?? []
  block[row - 1] ??= []
  block[row - 1].push({ seat, x: Number(x), y: Number(y), kind: kind === 'wide' || kind === 'wheelchair' ? kind : 'regular' })
  rows.set(section, block)
}

const angle = ({ x, y }: Chair) => Math.atan2(x, y + 8.45)
const point = (r: number, a: number) => `${r * Math.sin(a)},${r * Math.cos(a) - 8.45}`

function outline(chairs: Chair[][], upper: boolean) {
  if (upper) {
    const xs = chairs.flat().map(c => c.x)
    const left = Math.min(...xs) - .39, right = Math.max(...xs) + .39
    const top = chairs[0][0].y - .44, bottom = chairs[chairs.length - 1][0].y + .44
    return `M${left} ${top}H${right}V${bottom}H${left}Z`
  }
  const edges = chairs.map((row, i) => {
    const fixed = row.find(c => c.kind !== 'wheelchair')!
    // I-907–909 occupy both rows but are selectable only once.
    const first = chairs[i - 1]?.find(c => c.kind === 'wheelchair') ?? row[0]
    const last = row[row.length - 1]
    const r = Math.hypot(fixed.x, fixed.y + 8.45)
    const margin = (c: Chair) => (c.kind === 'regular' ? .33 : .62) / r
    return { r, left: angle(first) - margin(first), right: angle(last) + margin(last) }
  })
  const first = edges[0], last = edges[edges.length - 1]
  const a = first.r - .41, b = last.r + .41
  return [
    `M${point(a, first.left)} A${a} ${a} 0 0 0 ${point(a, first.right)}`,
    ...edges.map(e => `L${point(e.r, e.right)}`),
    `L${point(b, last.right)} A${b} ${b} 0 0 1 ${point(b, last.left)}`,
    ...edges.reverse().map(e => `L${point(e.r, e.left)}`), 'Z',
  ].join(' ')
}

export const sections = Array.from(rows, ([name, chairs]) => {
  for (const row of chairs) row.sort((a, b) => a.x - b.x)
  const floor = chairs[0][0].seat.floor
  const tier: Choice['tier'] = floor === 'upper' ? 'upper' : name <= 'D' ? 'front' : 'back'
  const mid = chairs[Math.floor((chairs.length - 1) / 2)]
  const center = { x: mid.reduce((n, c) => n + c.x, 0) / mid.length, y: mid.reduce((n, c) => n + c.y, 0) / mid.length }
  const width = Math.max(...chairs.map(row => row.reduce((n, c) => n + (c.kind === 'regular' ? 1 : 2), 0)))
  return { name, tier, floor, chairs, outline: outline(chairs, floor === 'upper'), center, width }
})
export type Section = typeof sections[number]
export const seatMap = (floor: Seat['floor']) => sections.filter(s => s.floor === floor).flatMap(s => s.chairs.flat().map(c => c.seat))
export const kindOf = new Map(sections.flatMap(s => s.chairs.flat().map(c => [c.seat.id, c.kind] as const)))
export function placeLabel(seat: Seat) {
  const kind = kindOf.get(seat.id)
  const label = kind === 'wheelchair' ? 'Espaço para cadeira de rodas' : kind === 'wide' ? 'Poltrona ampla' : 'Cadeira'
  return `${label} ${seat.number}`
}
