import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import Checkout from './Checkout'
import type { ComponentProps } from 'react'
import type TempleViewer from './TempleViewer'
import { seatMap } from './venue'

vi.mock('./TempleViewer', () => ({
  default: ({ day, tier, selected, onChange, viewRequest }: ComponentProps<typeof TempleViewer> & { viewRequest?: number }) => <div>
    <span>Câmera: {viewRequest}</span>
    <span>{day}:{tier ?? 'geral'}:{selected.length}</span>
    <button onClick={() => onChange(seatMap('ground').slice(0, 1))}>Marcar no 3D</button>
  </div>,
}))

it.each([11, 12] as const)('fixa a sessão %i no cabeçalho e resumo sem pré-selecionar categoria', async day => {
  const onDraft = vi.fn()
  render(<Checkout day={day} onDraft={onDraft} onBack={vi.fn()} onConfirm={vi.fn()} />)
  expect(screen.getAllByText(`${day} dez 2026 · 19h30`)).toHaveLength(2)
  expect(screen.queryByRole('button', { name: /dez|19h30/ })).toBeNull()
  const group = within(screen.getByRole('group', { name: /Explore o espaço/ }))
  expect(group.getAllByRole('button', { pressed: false })).toHaveLength(3)
  expect(screen.getByText(`${day}:geral:0`)).toBeVisible()
  expect(screen.getByRole('button', { name: /Continuar/ })).toBeDisabled()
  await userEvent.click(screen.getByText('Marcar no 3D'))
  expect(onDraft).toHaveBeenCalledWith({ day, tier: null }, seatMap('ground').slice(0, 1))
  expect(screen.queryByText(/Mapa 2D/)).toBeNull()
  expect(screen.getByRole('button', { name: /Continuar/ })).toBeEnabled()
})

it('mistura andares sem atalho, repete a câmera e só pede descarte na saída', async () => {
  const user = userEvent.setup()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const seats = [...seatMap('ground'), ...seatMap('upper')].filter(s => ['A-101', 'E-101', 'M-101'].includes(s.id))
  const onBack = vi.fn(), onConfirm = vi.fn()
  try {
    render(<Checkout day={11} initialSeats={seats} onBack={onBack} onConfirm={onConfirm} />)
    expect(screen.getByText(/R\$\s21,00/)).toBeVisible()
    await user.dblClick(screen.getByText('Mezanino'))
    expect(screen.getByText('Câmera: 2')).toBeVisible()
    expect(screen.getByText('11:upper:3')).toBeVisible()
    expect(confirm).not.toHaveBeenCalled()
    await user.click(screen.getByText('Voltar ao evento'))
    expect(confirm).toHaveBeenCalledOnce()
    expect(onBack).not.toHaveBeenCalled()
    await user.click(screen.getByLabelText(/Remover .* E-101/))
    expect(screen.getByText(/R\$\s14,00/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Continuar/ }))
    expect(onConfirm).toHaveBeenCalledWith({ day: 11, tier: 'upper' }, seats.filter(s => s.id !== 'E-101'))
  } finally { confirm.mockRestore() }
})

it('preserva seleção e sessão no rascunho e confirmação', async () => {
  const onConfirm = vi.fn(), onDraft = vi.fn()
  render(<Checkout day={12} onDraft={onDraft} onBack={vi.fn()} onConfirm={onConfirm} />)
  await userEvent.click(screen.getByText('Frente'))
  await userEvent.click(screen.getByText('Marcar no 3D'))
  const selection = seatMap('ground').slice(0, 1)
  expect(onDraft).toHaveBeenLastCalledWith({ day: 12, tier: 'front' }, selection)
  expect(screen.getByText('12:front:1')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: /Continuar/ }))
  expect(onConfirm).toHaveBeenCalledWith({ day: 12, tier: 'front' }, selection)
})

it('agrupa preços por piso e mantém foco e rascunho na troca de categoria', async () => {
  const user = userEvent.setup()
  const onDraft = vi.fn()
  render(<Checkout day={11} initialTier="front" onDraft={onDraft} onBack={vi.fn()} onConfirm={vi.fn()} />)
  const ground = within(screen.getByRole('group', { name: 'Térreo' }))
  expect(ground.getByRole('button', { name: /Frente R\$\s9,00/, pressed: true })).toBeVisible()
  expect(ground.getByRole('button', { name: /Fundo R\$\s7,00/ })).toBeVisible()
  const upper = within(screen.getByRole('group', { name: 'Superior' })).getByRole('button', { name: /Mezanino R\$\s5,00/ })
  await user.click(upper)
  expect(upper).toHaveFocus()
  expect(upper).toHaveAttribute('aria-pressed', 'true')
  expect(onDraft).toHaveBeenCalledWith({ day: 11, tier: 'upper' }, [])
})

it('expande, recolhe com Escape e preserva foco ao remover o último lugar', async () => {
  const user = userEvent.setup()
  render(<Checkout day={11} initialTier="front" initialSeats={seatMap('ground').slice(0, 1)} onBack={vi.fn()} onConfirm={vi.fn()} />)
  const toggle = screen.getByRole('button', { name: /Revisar seleção/, expanded: false })
  await user.click(toggle)
  const summary = screen.getByRole('complementary')
  expect(summary).toHaveFocus()
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await user.click(screen.getByRole('button', { name: /Remover cadeira/ }))
  expect(summary).toHaveFocus()
  expect(screen.getByRole('button', { name: /Continuar/ })).toBeDisabled()
  await user.keyboard('{Escape}')
  expect(toggle).toHaveFocus()
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
})
