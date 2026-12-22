import { createContext, useContext } from 'react'
import { validCart } from './storage'
import { inventory, sections, type Choice } from '../features/seats/venue'
import { readLocal, writeLocal } from './local'

type Day = Choice['day']
type Purchase = Choice & { id: string; ids: string[] }
export const PURCHASES_KEY = 'igreja-seat-picker-purchases-v6'

function simulate(day: Day) {
  const occupied = new Set<string>()
  sections.forEach(({ chairs }, sector) => chairs.forEach((row, index) => {
    if ((index + sector + day) % 2 || row.length < 4) return
    // Grupos contíguos no interior da fila; preservar bordas e lugares especiais.
    const size = Math.min(2 + (sector + index) % 3, row.length - 2)
    const start = 1 + (sector * 7 + index + day) % (row.length - size - 1)
    for (const { seat, kind } of row.slice(start, start + size)) {
      if (kind === 'individual') occupied.add(seat.id)
    }
  }))
  return occupied
}
const simulated = { 11: simulate(11), 12: simulate(12) }

function purchases(): Purchase[] {
  const data = readLocal(PURCHASES_KEY)
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  return data.filter(p => {
    if (!p || typeof p.id !== 'string' || !p.id || seen.has(p.id) || !validCart(p, p.ids, p.mixed) || !p.ids.length) return false
    seen.add(p.id)
    return true
  })
}

function blocked(day: Day, editing: string | undefined, orders: Purchase[]) {
  const ids = new Set(simulated[day])
  for (const order of orders) {
    if (order.day === day && order.id !== editing) order.ids.forEach(id => ids.add(id))
  }
  return ids
}

/** Snapshot por sessão. Sem edição, inclui todas as compras locais. */
export function occupiedIds(day: Day, editing?: string): ReadonlySet<string> {
  return blocked(day, editing, purchases())
}

export const EditingPurchase = createContext<string | undefined>(undefined)

/** O7: usar no mapa para pintar occupied e chamar canToggle antes de alterar a seleção.
 * Remoção sempre permitida. A inclusão relê as compras, mesmo com snapshot antigo. */
export function useAvailability(day: Day) {
  const editing = useContext(EditingPurchase)
  return {
    occupied: occupiedIds(day, editing),
    canToggle: (id: string, selected: boolean) => selected || (inventory.has(id) && !occupiedIds(day, editing).has(id)),
  }
}

/** Cada substituição ganha novo ID para que uma edição antiga não sobrescreva a atual. */
export function confirmPurchase(choice: Choice, ids: string[], editing?: string) {
  const orders = purchases()
  if (editing && !orders.some(p => p.id === editing && p.day === choice.day)) {
    return { error: 'Esta compra mudou. Volte ao evento e faça uma nova seleção.' } as const
  }
  if (!validCart(choice, ids, true) || !ids.length) return { error: 'Seleção inválida ou repetida. Revise seus lugares.' } as const
  const unavailable = blocked(choice.day, editing, orders)
  const conflicts = ids.filter(id => unavailable.has(id))
  if (conflicts.length) return { error: `Lugares ocupados: ${conflicts.join(', ')}. Remova-os e escolha outros.` } as const
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  writeLocal(PURCHASES_KEY, [...orders.filter(p => p.id !== editing), { ...choice, mixed: true, id, ids }])
  return { id } as const
}

export function resetPurchases() {
  writeLocal(PURCHASES_KEY, null)
}

export function hasPurchase(day: Day, id: string, confirmedIds?: string[]) {
  return purchases().some(p => p.day === day && p.id === id && (!confirmedIds ||
    (p.ids.length === confirmedIds.length && p.ids.every((seat, i) => seat === confirmedIds[i]))))
}
