import { sections, unavailable, type Choice } from '../features/seats/venue'
import type { Seat } from '../features/seats/types'

export const STORAGE_KEY = 'igreja-seat-picker-selection'
const version = 'rei-2026-v1'
export type Selection = { choice: Choice; seats: Seat[]; confirmed: boolean }

export function loadSelection(): Selection | null {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (data?.version !== version || typeof data.confirmed !== 'boolean') return null
    const { day, tier, ids, confirmed } = data
    if ((day !== 11 && day !== 12) || !Array.isArray(ids) || !ids.length) return null
    // Only restore current venue data, never a stored price, row or label.
    const available = new Map(sections.filter(s => s.tier === tier)
      .flatMap(s => s.chairs.flat().map(({ seat }) => [seat.id, seat] as const)))
    if (ids.length > available.size || new Set(ids).size !== ids.length) return null
    const seats: Seat[] = []
    for (const id of ids) {
      const seat = available.get(id)
      if (!seat || unavailable.has(id)) return null
      seats.push(seat)
    }
    return { choice: { day, tier }, seats, confirmed }
  } catch { return null }
}

export function saveSelection({ choice, seats, confirmed }: Selection) {
  try {
    if (!seats.length) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, JSON.stringify({ version, ...choice, confirmed, ids: seats.map(s => s.id) }))
  } catch { /* Private browsing or quota: continue in memory. */ }
}
