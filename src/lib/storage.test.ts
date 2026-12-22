import { expect, it, vi } from 'vitest'
import { loadSelection, saveSelection, STORAGE_KEY, type Selection } from './storage'
import { seatMap } from '../features/seats/venue'

const valid: Selection = { choice: { day: 12, tier: 'upper' }, seats: [seatMap('upper')[0]], confirmed: true }

it('restaura dados canônicos e rejeita formatos incompatíveis ou adulterados', () => {
  saveSelection(valid)
  expect(loadSelection()).toEqual(valid)
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!)
  const legacy = { ...stored, mixed: undefined }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(legacy))
  expect(loadSelection()).toEqual(valid)
  for (const bad of [{ version: 'old' }, { day: '12' }, { day: 13 }, { ...legacy, tier: 'front' }, { tier: '__proto__' },
    { ids: [] }, { ids: ['K-101', 'K-101'] }, { ids: ['K-101', 'M-413'] }, { ids: [null] }, { confirmed: 1 }]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...stored, ...bad }))
    expect(loadSelection()).toBeNull()
  }
  localStorage.setItem(STORAGE_KEY, '{bad')
  expect(loadSelection()).toBeNull()
})

it('tolera acesso bloqueado', () => {
  vi.stubGlobal('localStorage', undefined)
  try {
    expect(loadSelection()).toBeNull()
    expect(() => saveSelection(valid)).not.toThrow()
    expect(() => saveSelection({ ...valid, seats: [] })).not.toThrow()
  } finally { vi.unstubAllGlobals() }
})
