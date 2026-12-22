// Inventário local para restauração e disponibilidade, independente do WebGL.
import type { Seat } from './types'

type Source = typeof import('../../../public/templo/manifesto.json').seats[number]
declare const __TEMPLE_PLAN__: Pick<Source, 'id' | 'sector' | 'row' | 'number' | 'area' | 'position' | 'kind'>[]
const seats = __TEMPLE_PLAN__

export type Tier = keyof typeof tiers
export type Choice = { day: 11 | 12; tier: Tier | null }
export const tiers = {
  front: { label: 'Frente', price: 9 },
  back: { label: 'Fundo', price: 7 },
  upper: { label: 'Mezanino', price: 5 },
}
const areas: Record<string, Tier> = { frente: 'front', fundo: 'back', mezanino: 'upper' }

function block(name: string) {
  const places = seats.filter(s => s.sector === name).sort((a, b) => a.row - b.row || a.number - b.number)
  const tier = areas[places[0].area]
  const floor: Seat['floor'] = tier === 'upper' ? 'upper' : 'ground'
  const points = places.map(({ id, row, number, kind }) => {
    const seat: Seat = { id, floor, section: name, row, number }
    return { seat, kind }
  })
  const chairs = [...new Set(places.map(p => p.row))].map(row => points.filter(p => p.seat.row === row))
  return { name, tier, floor, chairs }
}

export const sections = [...new Set(seats.map(s => s.sector))].sort().map(block)
export type Section = typeof sections[number]
export const inventory = new Map(sections.flatMap(({ tier, chairs }) =>
  chairs.flat().map(({ seat }) => [seat.id, { seat, tier }] as const)))

export function summarize(selected: Seat[]) {
  const groups = (Object.keys(tiers) as Tier[]).map(tier => ({
    tier,
    title: `${tier === 'upper' ? 'Andar superior' : 'Térreo'} · ${tiers[tier].label}`,
    price: tiers[tier].price,
    seats: selected.filter(s => inventory.get(s.id)?.tier === tier),
  })).filter(group => group.seats.length)
  return { groups, total: groups.reduce((sum, group) => sum + group.price * group.seats.length, 0) }
}
export const seatMap = (floor: Seat['floor']) => sections.filter(s => s.floor === floor).flatMap(s => s.chairs.flat().map(c => c.seat))
const kinds = new Map(seats.map(s => [s.id, s.kind]))
export function placeLabel(id: string) {
  switch (kinds.get(id)) {
    case 'cadeirante': return 'Espaço para cadeirante'
    case 'ampla': return 'Cadeira ampla'
    default: return 'Cadeira'
  }
}
