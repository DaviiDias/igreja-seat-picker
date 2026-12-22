import type { Seat } from '../types'

export const areas = { front: 'frente', back: 'fundo', upper: 'mezanino' } as const
export type Tier = keyof typeof areas | null
export interface Place {
  id: string
  sector: string
  row: number
  number: number
  area: typeof areas[keyof typeof areas]
  kind: 'individual' | 'ampla' | 'cadeirante'
  mesh: string | null
  position: number[]
  scale: number[]
  yaw: number
}

export function describePlace(p: Place) {
  const kind = p.kind === 'cadeirante' ? 'Espaço para cadeirante' : `Poltrona ${p.kind}`
  return `${p.id} · ${kind} · Fila ${p.row}, nº ${p.number}`
}

export function changeSelection(selected: Seat[], p: Place): Seat[] {
  if (selected.some(s => s.id === p.id)) return selected.filter(s => s.id !== p.id)
  const { id, sector: section, row, number } = p
  return [...selected, { id, section, row, number, floor: p.area === 'mezanino' ? 'upper' : 'ground' }]
}
