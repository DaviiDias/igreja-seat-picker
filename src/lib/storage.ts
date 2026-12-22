import { inventory, tiers, type Choice } from '../features/seats/venue'
import { readLocal, writeLocal } from './local'
import type { Seat } from '../features/seats/types'

export const STORAGE_KEY = 'igreja-seat-picker-selection'
const version = 'rei-2026-templo-v6'
export type Selection = { choice: Choice; seats: Seat[]; confirmed: boolean; purchaseId?: string }

// Sem marcador, o formato V6 original exigia uma categoria única.
export function validCart({ day, tier }: Choice, ids: string[], mixed: unknown) {
  if (day !== 11 && day !== 12) return false
  if (mixed !== undefined && mixed !== true) return false
  if (!(mixed && tier === null) && (typeof tier !== 'string' || !Object.keys(tiers).includes(tier))) return false
  return Array.isArray(ids) && ids.length <= inventory.size && new Set(ids).size === ids.length
    && ids.every(id => inventory.has(id) && (mixed || inventory.get(id)?.tier === tier))
}

export function loadSelection(): Selection | null {
  try {
    const data = readLocal(STORAGE_KEY)
    if (data?.version !== version || typeof data.confirmed !== 'boolean') return null
    const { day, tier, ids, confirmed, purchaseId } = data
    if (purchaseId !== undefined && (typeof purchaseId !== 'string' || !purchaseId)) return null
    if (!validCart(data, ids, data.mixed) || (!ids.length && (confirmed || !purchaseId))) return null
    const seats = ids.map((id: string) => inventory.get(id)!.seat)
    return { choice: { day, tier }, seats, confirmed, purchaseId }
  } catch { return null }
}

export function saveSelection(selection: Selection | null) {
  if (!selection || (!selection.seats.length && !selection.purchaseId)) return writeLocal(STORAGE_KEY, null)
  const { choice, seats, confirmed, purchaseId } = selection
  writeLocal(STORAGE_KEY, { version, ...choice, mixed: true, confirmed, purchaseId, ids: seats.map(s => s.id) })
}
