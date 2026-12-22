import { beforeEach, expect, it, vi } from 'vitest'
import { sections } from '../features/seats/venue'
import { renderHook } from '@testing-library/react'
import { confirmPurchase, occupiedIds, PURCHASES_KEY, resetPurchases, useAvailability } from './availability'
import { saveSelection, loadSelection } from './storage'

const front = { day: 11, tier: 'front' } as const

beforeEach(() => localStorage.clear())

it('revalida no toggle e na confirmação, sem bloquear remoção ou a outra sessão', () => {
  const { result } = renderHook(() => useAvailability(11))
  const { canToggle } = result.current
  expect(canToggle('A-101', false)).toBe(true)
  expect(confirmPurchase(front, ['A-101', 'A-101']).error).toMatch(/repetida/)
  expect(confirmPurchase(front, ['inexistente']).error).toBeTruthy()
  expect(confirmPurchase(front, [[...occupiedIds(11)][0]]).error).toMatch(/ocupados/)
  expect(confirmPurchase(front, ['A-101']).id).toBeTruthy()
  expect(canToggle('A-101', false)).toBe(false)
  expect(canToggle('A-101', true)).toBe(true)
  expect(confirmPurchase(front, ['A-101']).error).toContain('A-101')
  expect(confirmPurchase({ ...front, day: 12 }, ['A-101']).id).toBeTruthy()
})

it('preserva compra V6 anterior ao misturar, valida conflitos e duplicatas em qualquer andar', () => {
  const legacy = { ...front, id: 'original', ids: ['A-101'] }
  localStorage.setItem(PURCHASES_KEY, JSON.stringify([legacy]))
  const ids = ['B-101', 'E-101', 'M-101']
  expect(confirmPurchase(front, [...ids, 'M-101']).error).toMatch(/repetida/)
  expect(confirmPurchase(front, [...ids, 'A-101']).error).toContain('A-101')
  expect(confirmPurchase(front, ids).id).toBeTruthy()
  expect(confirmPurchase({ day: 11, tier: null }, ['M-101'], legacy.id).error).toContain('M-101')
  for (const id of [...legacy.ids, ...ids]) expect(occupiedIds(11).has(id)).toBe(true)
})

it('edita apenas a própria compra e invalida edições antigas', () => {
  const own = confirmPurchase(front, ['A-101']).id!
  confirmPurchase(front, ['B-101'])
  expect(occupiedIds(11, own).has('A-101')).toBe(false)
  expect(confirmPurchase(front, ['B-101'], own).error).toContain('B-101')
  expect(occupiedIds(11).has('A-101')).toBe(true)
  expect(confirmPurchase(front, ['C-101'], own).id).toBeTruthy()
  expect(confirmPurchase(front, ['A-101'], own).error).toMatch(/mudou/)
  expect(occupiedIds(11).has('A-101')).toBe(false)
  expect(occupiedIds(11).has('B-101')).toBe(true)
  expect(occupiedIds(11).has('C-101')).toBe(true)
})

it('ignora dados inválidos e continua em memória com armazenamento bloqueado', () => {
  localStorage.setItem(PURCHASES_KEY, '{')
  expect(occupiedIds(11).has('A-101')).toBe(false)
  localStorage.setItem(PURCHASES_KEY, '[null,{"id":"x","day":11,"ids":["A-101"]}]')
  expect(occupiedIds(11).has('A-101')).toBe(false)
  vi.stubGlobal('localStorage', undefined)
  try {
    const purchaseId = confirmPurchase(front, ['A-101']).id
    expect(occupiedIds(11).has('A-101')).toBe(true)
    saveSelection({ choice: front, confirmed: false, seats: [], purchaseId })
    expect(loadSelection()?.purchaseId).toBe(purchaseId)
    resetPurchases()
    expect(occupiedIds(11).has('A-101')).toBe(false)
  } finally {
    vi.unstubAllGlobals()
    resetPurchases()
    saveSelection(null)
  }
})

it('distribui grupos estáveis e distintos por sessão em todos os setores', () => {
  const days = [occupiedIds(11), occupiedIds(12)]
  expect(occupiedIds(11)).toEqual(days[0])
  for (const { chairs } of sections) {
    const subsets = days.map(ids => chairs.flat().filter(c => ids.has(c.seat.id)))
    expect(subsets[0]).not.toEqual(subsets[1])
    for (const ids of days) {
      expect(chairs.some(row => row.some(({ seat }, i) => i > 0 && ids.has(seat.id) && ids.has(row[i - 1].seat.id)))).toBe(true)
      expect(chairs.flat().some(c => !ids.has(c.seat.id))).toBe(true)
    }
  }
  for (const ids of days) {
    for (const id of ['H-108', 'I-907', 'A-101', 'M-101']) expect(ids.has(id)).toBe(false)
    for (const kind of ['cadeirante', 'ampla']) expect(sections.flatMap(s => s.chairs.flat()).some(c => c.kind === kind && !ids.has(c.seat.id))).toBe(true)
  }
})
