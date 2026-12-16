import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import SeatPicker, { seatMap } from './SeatPicker'
import type { Seat } from './types'

function ControlledPicker() { const [selected, setSelected] = useState<Seat[]>([]); return <SeatPicker selected={selected} onChange={setSelected} /> }
const actualCounts = {
  ground: { H: [8, 9, 9, 10, 10, 10, 4, 4], I: [9, 10, 11, 11, 12, 12, 12, 13, 6, 6], J: [9, 9, 9, 10, 10, 10, 11, 11, 12, 12], E: [8, 9, 9, 10, 10, 10, 11, 11, 11, 12], F: [9, 10, 11, 11, 12, 12, 13, 13, 14, 10] },
  upper: { K: [5, 5, 5, 5], L: [6, 6, 6, 6], M: [13, 13, 4, 2], N: [6, 6, 6, 6], O: [5, 5, 5, 5] },
}

describe('SeatPicker', () => {
  it('has every supplied row count and unique IDs on both floors', () => {
    for (const [floor, bySection] of Object.entries(actualCounts) as Array<[Seat['floor'], Record<string, number[]>]>) {
      const seats = seatMap(floor)
      for (const [section, rows] of Object.entries(bySection)) rows.forEach((count, index) => expect(seats.filter((seat) => seat.section === section && seat.row === index + 1)).toHaveLength(count))
      expect(new Set(seats.map((seat) => seat.id)).size).toBe(seats.length)
    }
    expect(seatMap('ground').find((seat) => seat.id === 'H-108')).toMatchObject({ section: 'H', row: 1, number: 8 })
  })

  it('uses overview blocks to change section, select/deselect, preserve across floors and remove from summary', async () => {
    const user = userEvent.setup(); render(<ControlledPicker />)
    expect(screen.getByRole('button', { name: /seção h/i })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /seção h/i }))
    expect(screen.getByLabelText(/Térreo, seção H/i)).toBeInTheDocument()
    const seat = screen.getByRole('button', { name: /cadeira 1, fileira 1, seção h/i })
    await user.click(seat); expect(seat).toHaveAttribute('aria-pressed', 'true'); expect(screen.getByText(/1 cadeira selecionada/i)).toBeInTheDocument()
    await user.click(seat); expect(screen.getByText(/0 cadeiras selecionadas/i)).toBeInTheDocument()
    await user.click(seat); await user.click(screen.getByRole('button', { name: /superior/i }))
    await user.click(screen.getByRole('button', { name: /seção o/i }))
    expect(screen.getByLabelText(/Superior \(Mezanino\), seção O/i)).toBeInTheDocument()
    expect(screen.getByText(/1 cadeira selecionada/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remover cadeira h-101/i })); expect(screen.getByText(/0 cadeiras selecionadas/i)).toBeInTheDocument()
  })
})
