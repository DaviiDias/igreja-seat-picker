import { expect, it } from 'vitest'
import { sections, seatMap } from './venue'
import { seats as source } from '../../../public/templo/manifesto.json'

const counts = {
  A: [9,9,10,11,11,12,12,13], B: [9,9,10,11,11,12,12,13], C: [9,9,10,11,11,12,12,13], D: [9,9,10,11,11,12,12,13],
  E: [8,9,9,10,10,10,11,11,11,12], F: [9,10,11,11,12,12,13,13,14,10],
  G: [8,10,10,10,10,10,10,5], H: [8,9,9,10,10,10,4,4], I: [9,10,11,11,12,12,12,13,9,6],
  J: [9,9,9,10,10,10,11,11,12,12], K: [5,5,5,5], L: [6,6,6,6], M: [13,13,4,2], N: [6,6,6,6], O: [5,5,5,5],
}

it('preserva fileiras, tipos, totais, pisos e IDs do catálogo V6', () => {
  const seats = [...seatMap('ground'), ...seatMap('upper')]
  expect(Object.fromEntries(sections.map(s => [s.name, s.chairs.map(row => row.length)]))).toEqual(counts)
  expect(new Set(seats.map(s => s.id)).size).toBe(1029)
  expect(seats).toHaveLength(1029)
  expect(seatMap('ground')).toHaveLength(909)
  expect(seatMap('upper')).toHaveLength(120)
  const originals = new Map(source.map(p => [p.id, p]))
  for (const {seat, kind} of sections.flatMap(s => s.chairs.flat())) {
    expect(originals.get(seat.id)).toMatchObject({ sector: seat.section, row: seat.row, number: seat.number, kind })
  }
})
