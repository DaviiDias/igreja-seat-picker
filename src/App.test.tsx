import { render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { STORAGE_KEY, saveSelection } from './lib/storage'
import { confirmPurchase, occupiedIds, PURCHASES_KEY } from './lib/availability'
import { seatMap } from './features/seats/venue'

import { seats } from '../public/templo/manifesto.json'

vi.mock('./features/seats/three/scene', () => ({ loadScene: async () => ({
  places: seats, update: vi.fn(), highlight: vi.fn(), fit: vi.fn(),
}) }))

beforeEach(() => localStorage.clear())
const click = (name: string) => fireEvent.click(screen.getByText(name))
const start = () => screen.getByRole('button', { name: 'Escolher lugares' })

it('restaura a confirmação, permite editar e reiniciar sem apagar outros dados', async () => {
  localStorage.setItem('other', 'keep')
  const view = render(<App />)
  expect(start()).toBeDisabled()
  fireEvent.click(screen.getByRole('radio', { name: /12 dez/ }))
  fireEvent.click(start())
  const sector = await screen.findByRole('button', { name: /^Setor A,/ })
  expect(sector).not.toHaveAttribute('aria-disabled', 'true')
  expect(screen.queryByRole('combobox')).toBeNull()
  fireEvent.click(sector)
  expect(screen.getByRole('button', { name: /Continuar/ })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: /^A-101 / }))
  click('Continuar para confirmação')
  view.unmount()
  render(<App />)
  expect(screen.getByText('Seleção confirmada')).toBeVisible()
  expect(screen.getByText('12 de dezembro de 2026 · 19h30')).toBeVisible()
  expect(screen.getByText(/Setor A · Fila 1 · Cadeira 1/)).toBeVisible()
  click('Editar seleção')
  expect(screen.getByLabelText('Remover cadeira A-101')).toBeVisible()
  click('Continuar para confirmação')
  click('Começar novamente')
  expect(occupiedIds(12).has('A-101')).toBe(true)
  expect(occupiedIds(11).has('A-101')).toBe(false)
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  click('Reiniciar dados da demonstração')
  expect(occupiedIds(12).has('A-101')).toBe(true)
  click('Reiniciar dados da demonstração')
  expect(confirm).toHaveBeenCalledTimes(2)
  confirm.mockRestore()
  expect(occupiedIds(12).has('A-101')).toBe(false)
  expect(occupiedIds(12).size).toBeGreaterThan(0)
  expect(localStorage.getItem('other')).toBe('keep')
  expect(start()).toBeDisabled()
})

it('mantém o recibo V6 de categoria única e rejeita lugares divergentes da compra', () => {
  const order = { day: 11, tier: 'front', ids: ['A-101'] }
  const receipt = { ...order, version: 'rei-2026-templo-v6', purchaseId: 'v6', confirmed: true }
  localStorage.setItem(PURCHASES_KEY, JSON.stringify([{ ...order, id: 'v6' }]))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(receipt))
  const view = render(<App />)
  expect(screen.getByText('Seleção confirmada')).toBeVisible()
  view.unmount()
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...receipt, ids: ['B-101'] }))
  render(<App />)
  expect(start()).toBeDisabled()
  expect(occupiedIds(11).has('A-101')).toBe(true)
})

it('restaura carrinho misto sem atalho, confirma R$ 21 e edita após recarregar', () => {
  const mixed = [...seatMap('ground'), ...seatMap('upper')].filter(s => ['A-101', 'E-101', 'M-101'].includes(s.id))
  saveSelection({ choice: { day: 11, tier: null }, seats: mixed, confirmed: false })
  const draft = render(<App />)
  for (const title of ['Térreo · Frente', 'Térreo · Fundo', 'Andar superior · Mezanino']) {
    expect(screen.getByRole('heading', { name: new RegExp(title) })).toBeVisible()
  }
  click('Continuar para confirmação')
  draft.unmount()
  const receipt = render(<App />)
  expect(screen.getByText('Seleção confirmada')).toBeVisible()
  expect(screen.getByText(/R\$\s21,00/)).toBeVisible()
  for (const [index, price] of [9, 7, 5].entries()) {
    expect(screen.getAllByRole('listitem')[index]).toHaveTextContent(`R$ ${price},00`)
  }
  click('Editar seleção')
  fireEvent.click(screen.getByLabelText(/Remover .* E-101/))
  receipt.unmount()
  render(<App />)
  click('Continuar para confirmação')
  expect(screen.getByText(/R\$\s14,00/)).toBeVisible()
  expect(occupiedIds(11).has('E-101')).toBe(false)
  expect(occupiedIds(11).has('M-101')).toBe(true)
  expect(occupiedIds(11).has('A-101')).toBe(true)
})

it('rejeita rascunho antigo e conflito após abrir o checkout, sem perder a seleção', () => {
  const choice = { day: 11, tier: 'front' } as const
  saveSelection({ choice, seats: seatMap('ground').filter(s => s.id === 'A-101'), confirmed: false })
  const view = render(<App />)
  confirmPurchase(choice, ['A-101'])
  click('Continuar para confirmação')
  expect(screen.getByRole('alert')).toHaveTextContent(/ocupados: A-101/)
  view.unmount()
  render(<App />)
  click('Continuar para confirmação')
  expect(screen.getByRole('alert')).toHaveTextContent(/ocupados: A-101/)
  fireEvent.click(screen.getByLabelText('Remover cadeira A-101'))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(occupiedIds(11).has('A-101')).toBe(true)
})

it.each([[{ id: 'A-101' }], [{ version: 'rei-2026-v1', day: 11, tier: 'front', ids: ['A-101'], confirmed: true }]])('ignora seleção legada %o', data => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  render(<App />)
  expect(start()).toBeDisabled()
})
