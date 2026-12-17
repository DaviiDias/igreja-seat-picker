import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Checkout, { type Choice } from './Checkout'
import { kindOf, sections, seatMap, unavailable } from './venue'
import views from './model/views.json'

const counts = {
  A: [9,9,10,11,11,12,12,13], B: [9,9,10,11,11,12,12,13], C: [9,9,10,11,11,12,12,13], D: [9,9,10,11,11,12,12,13],
  E: [8,9,9,10,10,10,11,11,11,12], F: [9,10,11,11,12,12,13,13,14,10],
  G: [8,10,10,10,10,10,10,5], H: [8,9,9,10,10,10,4,4], I: [9,10,11,11,12,12,12,13,9,6],
  J: [9,9,9,10,10,10,11,11,12,12], K: [5,5,5,5], L: [6,6,6,6], M: [13,13,4,2], N: [6,6,6,6], O: [5,5,5,5],
}

it('preserva fileiras, totais, pisos e IDs do catálogo', () => {
  const seats = [...seatMap('ground'), ...seatMap('upper')]
  expect(Object.fromEntries(sections.map(s => [s.name, s.chairs.map(row => row.length)]))).toEqual(counts)
  expect(new Set(seats.map(s => s.id)).size).toBe(1029)
  expect(seats).toHaveLength(1029)
  expect(seatMap('ground')).toHaveLength(909)
  expect(Object.keys(views.seats).sort()).toEqual(seats.map(s => s.id).sort())
  expect(new Set(Object.values(views.seats).map(s => s.eye.join())).size).toBe(1029)
  expect(seats.filter(s => kindOf.get(s.id) === 'wide').map(s => s.id)).toEqual(['F-109', 'G-101', 'H-108', 'I-101'])
  expect(seats.filter(s => kindOf.get(s.id) === 'wheelchair').map(s => s.id)).toEqual(['I-907', 'I-908', 'I-909'])
  expect(seats.find(s => s.id === 'H-108')).toEqual({ id: 'H-108', section: 'H', row: 1, number: 8, floor: 'ground' })
})

it('mantém corredores livres, raios do leque, faixa superior e espaçamento sem colisões', () => {
  for (const floor of ['ground', 'upper']) {
    const points = sections.filter(s => s.floor === floor).flatMap(s => s.chairs.flat())
    let minimum = Infinity
    points.forEach(({ x, y, seat }, i) => {
      expect(Math.abs(x) < 23.6 && y > -4 && y < 24.85).toBe(true)
      const camera = views.seats[seat.id as keyof typeof views.seats]
      expect(camera.pos[0]).toBeCloseTo(x, 2)
      expect(camera.pos[2]).toBeCloseTo(y, 2)
      if (floor === 'ground') {
        expect(Math.abs(x)).toBeGreaterThan(1)
        const start = seat.section <= 'D' ? 13.2 : 22.15
        const radius = kindOf.get(seat.id) === 'wheelchair' ? 29.8 : start + (seat.row - 1) * .9
        expect(Math.hypot(x, y + 8.45)).toBeCloseTo(radius)
      } else {
        expect(y).toBeCloseTo(19.92 + (seat.row - 1) * .92)
      }
      for (let j = 0; j < i; j++) minimum = Math.min(minimum, Math.hypot(x - points[j].x, y - points[j].y))
    })
    expect(minimum).toBeGreaterThan(floor === 'ground' ? .47 : .53)
  }
  const last = sections.find(s => s.name === 'M')!.chairs[3]
  expect((last[0].x + last[1].x) / 2).toBeCloseTo(0)
  expect(last[1].x - last[0].x).toBeCloseTo(.54)
})

it('projeta cada setor em uma única escala, sem recentralizar as fileiras curtas', () => {
  for (const section of sections) {
    const original = section.chairs.flat(), detail = section.detail.rows.flat()
    const distance = (points: { x: number; y: number }[], i: number) =>
      Math.hypot(points[i].x - points[0].x, points[i].y - points[0].y)
    const scale = distance(detail, 1) / distance(original, 1)
    detail.forEach((chair, i) => {
      expect(chair.seat.id).toBe(original[i].seat.id)
      expect(distance(detail, i)).toBeCloseTo(distance(original, i) * scale, 5)
      if (section.floor === 'upper') expect(chair.tilt).toBe(0)
    })
  }
})

function setup(tier: Choice['tier'] = 'back') {
  const user = userEvent.setup(), onConfirm = vi.fn(), onBack = vi.fn()
  render(<Checkout initial={{ tier, day: 11 }} onBack={onBack} onConfirm={onConfirm} />)
  return { user, onConfirm, onBack }
}
const button = (name: RegExp) => screen.getByRole('button', { name })
afterEach(() => vi.restoreAllMocks())

describe('Checkout', () => {
  it('libera os 15 setores, ajusta o preço e impede a seleção dos lugares indisponíveis', async () => {
    const { user } = setup()
    expect(screen.getAllByRole('button', { name: /^Setor [A-O],/ })).toHaveLength(15)
    expect(unavailable.size).toBe(30)
    for (const id of unavailable) expect(kindOf.get(id)).toBe('regular')
    await user.click(button(/Setor A,/))
    expect(button(/Frente/)).toHaveAttribute('aria-pressed', 'true')
    const taken = button(/Cadeira 4, fileira 2, setor A, indisponível/)
    expect(taken).toBeDisabled()
    await user.click(taken)
    expect(button(/Continuar/)).toBeDisabled()
    button(/Cadeira 3, fileira 2,/).focus()
    await user.keyboard('{ArrowRight}')
    expect(button(/Cadeira 6, fileira 2,/)).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByText('R$ 9,00')).toBeVisible()
    await user.click(button(/Voltar à planta/))
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(button(/Setor I,/))
    expect(button(/Remover cadeira A-206/)).toBeVisible()
    expect(screen.getByLabelText('Visão geral')).toBeInTheDocument()
  })

  it('abre na planta, amplia e navega pelo teclado', async () => {
    const { user } = setup()
    expect(screen.queryAllByRole('button', { name: /^Cadeira / })).toHaveLength(0)
    expect(button(/Continuar/)).toBeDisabled()
    expect(screen.getByLabelText('Visão geral')).toBeInTheDocument()
    await user.click(button(/Ampliar/))
    expect(button(/Restaurar/)).toHaveTextContent('125%')
    button(/Setor H,/).focus()
    await user.keyboard('{Enter}')
    expect(screen.getAllByRole('button', { name: /^Cadeira / })).toHaveLength(64)
    expect(button(/Restaurar/)).toHaveTextContent('100%')
  })

  it('desmarca, mantém entre setores, remove, soma e entrega apenas a seleção atual', async () => {
    const { user, onConfirm } = setup()
    await user.click(button(/^Setor H$/))
    const chair = button(/Cadeira 8, fileira 1,/)
    await user.click(chair)
    expect(chair).toHaveAttribute('aria-pressed', 'true')
    await user.click(chair)
    expect(button(/Continuar/)).toBeDisabled()
    await user.click(chair)
    await user.click(button(/Voltar à planta/))
    await user.click(button(/^Setor E$/))
    await user.click(button(/Cadeira 12, fileira 10,/))
    expect(screen.getByText('R$ 14,00')).toBeInTheDocument()
    await user.click(button(/Remover cadeira E-1012/))
    expect(screen.getByText('R$ 7,00')).toBeInTheDocument()
    await user.click(button(/Continuar/))
    expect(onConfirm).toHaveBeenCalledWith({ day: 11, tier: 'back' }, [expect.objectContaining({ id: 'H-108' })])
  })

  it('exige confirmação para descartar por categoria, sessão ou saída', async () => {
    const { user, onBack } = setup('front')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    await user.click(button(/Setor A,/))
    await user.click(button(/Cadeira 1, fileira 1,/))
    expect(screen.getByText('R$ 9,00')).toBeInTheDocument()
    await user.click(button(/Frente/))
    expect(confirm).not.toHaveBeenCalled()
    await user.click(button(/Mezanino/))
    await user.click(button(/12 dez/))
    await user.click(button(/Voltar ao evento/))
    expect(confirm).toHaveBeenCalledTimes(3)
    expect(onBack).not.toHaveBeenCalled()
    expect(button(/Remover cadeira A-101/)).toBeInTheDocument()
    confirm.mockReturnValue(true)
    await user.click(button(/Mezanino/))
    expect(button(/Continuar/)).toBeDisabled()
    expect(button(/Setor A,/)).toBeVisible()
    await user.click(button(/Setor M,/))
    await user.click(button(/Cadeira 2, fileira 4,/))
    expect(screen.getByText('R$ 5,00')).toBeInTheDocument()
    await user.click(button(/12 dez/))
    expect(confirm).toHaveBeenCalledTimes(5)
    expect(button(/Continuar/)).toBeDisabled()
    await user.click(button(/Voltar ao evento/))
    expect(onBack).toHaveBeenCalledWith({ day: 12, tier: 'upper' })
  })
})
