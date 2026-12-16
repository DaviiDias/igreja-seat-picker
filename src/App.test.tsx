import { render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import App from './App'
import { STORAGE_KEY } from './lib/storage'

beforeEach(() => localStorage.clear())
const click = (name: string) => fireEvent.click(screen.getByText(name))

it('restaura a confirmação, permite editar e reiniciar sem apagar outros dados', () => {
  localStorage.setItem('other', 'keep')
  const view = render(<App />)
  click('Escolher assentos')
  expect(screen.getByText('Continuar para confirmação').closest('button')).toBeDisabled()
  click('Setor A')
  fireEvent.click(screen.getByLabelText('Cadeira 1, fileira 1, setor A'))
  click('Continuar para confirmação')
  view.unmount()
  render(<App />)
  expect(screen.getByText('Seleção confirmada')).toBeVisible()
  expect(screen.getByText(/Setor A · Fila 1 · Cadeira 1/)).toBeVisible()
  click('Editar seleção')
  expect(screen.getByLabelText('Remover cadeira A-101')).toBeVisible()
  click('Continuar para confirmação')
  click('Começar novamente')
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  expect(localStorage.getItem('other')).toBe('keep')
  expect(screen.getByText('Escolher assentos')).toBeVisible()
})

it('ignora a seleção do evento anterior', () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([{ id: 'A-101', floor: 'ground', section: 'A', row: 1, number: 1 }]))
  render(<App />)
  expect(screen.getByText('Escolher assentos')).toBeVisible()
})
