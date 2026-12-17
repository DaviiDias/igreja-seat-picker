import plan from './model/plan.json'
import type { Seat } from './types'

export type Choice = { day: 11 | 12; tier: 'front' | 'back' | 'upper' }
export const tiers = {
  front: { label: 'Frente', price: 9 },
  back: { label: 'Fundo', price: 7 },
  upper: { label: 'Mezanino', price: 5 },
}

// Demo inventory only. Keep wheelchair spaces and wide chairs available.
export const unavailable = new Set([
  'A-204', 'A-205', 'B-306', 'B-307', 'C-503', 'C-504', 'D-706', 'D-707',
  'E-404', 'E-405', 'F-608', 'F-609', 'G-302', 'G-303', 'H-505', 'H-506',
  'I-706', 'I-707', 'J-202', 'J-203', 'K-303', 'K-304', 'L-204', 'L-205',
  'M-208', 'M-209', 'N-302', 'N-303', 'O-402', 'O-403',
])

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
  // Follow the aisle continuously, stepping only at a true cut-out (e.g. the booth).
  function side(key: 'left' | 'right') {
    const points: string[] = []
    edges.forEach((e, i) => {
      const prev = edges[i - 1]
      if (prev && Math.abs(prev[key] - e[key]) * e.r > .8) {
        points.push(point(prev.r + .32, prev[key]), point(e.r - .32, e[key]))
      }
      points.push(point(e.r, e[key]))
    })
    return (key === 'left' ? points.reverse() : points).map(p => `L${p}`)
  }
  const first = edges[0], last = edges[edges.length - 1]
  const a = first.r - .41, b = last.r + .41
  return [
    `M${point(a, first.left)} A${a} ${a} 0 0 0 ${point(a, first.right)}`,
    ...side('right'),
    `L${point(b, last.right)} A${b} ${b} 0 0 1 ${point(b, last.left)}`,
    ...side('left'), 'Z',
  ].join(' ')
}

// Rotate the whole block toward the stage, never individual rows. The outline,
// seat centres and gaps all use the same rigid transform as the overview.
function detailLayout(chairs: Chair[][]) {
  const all = chairs.flat()
  const first = all[0], lastLeft = chairs[chairs.length - 1][0]
  const angles = all.map(angle)
  const rotation = first.seat.floor === 'upper' ? 0 : first.seat.section === 'A'
    ? Math.atan2(lastLeft.x - first.x, lastLeft.y - first.y)
    : (Math.min(...angles) + Math.max(...angles)) / 2
  const sin = Math.sin(rotation), cos = Math.cos(rotation)
  const project = (c: Chair) => ({
    x: c.x * cos - c.y * sin, y: c.x * sin + c.y * cos,
    tilt: c.seat.floor === 'upper' ? 0 : rotation - angle(c),
  })
  const points = all.map(project)
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  // Fit a 44px touch target and a small gap at the tightest seat pitch.
  const pitch = Math.min(...chairs.flatMap(row => row.slice(1).map((c, i) => Math.hypot(c.x - row[i].x, c.y - row[i].y))))
  const scale = 49 / pitch
  const left = Math.min(...xs) - .72, top = Math.min(...ys) - .62
  const width = (Math.max(...xs) + .72 - left) * scale
  const height = (Math.max(...ys) + .62 - top) * scale
  const transform = `scale(${scale}) translate(${-left} ${-top}) rotate(${rotation * 180 / Math.PI})`
  const rows = chairs.map(row => row.map(c => {
    const p = project(c)
    return { ...c, x: (p.x - left) * scale, y: (p.y - top) * scale, tilt: p.tilt }
  }))
  return { rows, width, height, transform }
}

export const sections = Array.from(rows, ([name, chairs]) => {
  for (const row of chairs) row.sort((a, b) => a.x - b.x)
  const floor = chairs[0][0].seat.floor
  const tier: Choice['tier'] = floor === 'upper' ? 'upper' : name <= 'D' ? 'front' : 'back'
  const mid = chairs[Math.floor((chairs.length - 1) / 2)]
  const center = { x: mid.reduce((n, c) => n + c.x, 0) / mid.length, y: mid.reduce((n, c) => n + c.y, 0) / mid.length }
  return { name, tier, floor, chairs, outline: outline(chairs, floor === 'upper'), center, detail: detailLayout(chairs) }
})
export type Section = typeof sections[number]
export const seatMap = (floor: Seat['floor']) => sections.filter(s => s.floor === floor).flatMap(s => s.chairs.flat().map(c => c.seat))
export const kindOf = new Map(sections.flatMap(s => s.chairs.flat().map(c => [c.seat.id, c.kind] as const)))
export function placeLabel(seat: Seat) {
  const kind = kindOf.get(seat.id)
  const label = kind === 'wheelchair' ? 'Espaço para cadeira de rodas' : kind === 'wide' ? 'Poltrona ampla' : 'Cadeira'
  return `${label} ${seat.number}`
}
