import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { seats } from '../../../public/templo/manifesto.json'
import TempleViewer from './TempleViewer'
import type { Seat } from './types'
import type { Tier } from './three/places'
import { loadScene } from './three/scene'
import { occupiedIds } from '../../lib/availability'

vi.mock('./three/scene', () => ({ loadScene: vi.fn(async () => ({
  places: seats, sectors: [...new Set(seats.map(p => p.sector))], highlight: vi.fn(), update: vi.fn(), fit: vi.fn(), zoom: vi.fn(), pan: vi.fn(),
})) }))
const button = (name: RegExp) => screen.getByRole('button', { name })
function Map({tier = null, request = 0}: {tier?: Tier; request?: number}) {
  const [selected, setSelected] = useState<Seat[]>([])
  return <TempleViewer day={11} tier={tier} viewRequest={request} selected={selected} onChange={setSelected}/>
}

it('sem categoria entra pelo teclado sem marcar e bloqueia ocupados', async () => {
  const user = userEvent.setup()
  render(<Map/>)
  const f = await screen.findByRole('button', { name: /^Setor F,/ })
  expect(screen.getByText('Selecione um setor no mapa para escolher seus lugares.')).toBeVisible()
  f.focus()
  await user.keyboard('{Enter}')
  expect(button(/^F-101 /)).toHaveFocus()
  await user.keyboard('{ArrowRight}')
  expect(button(/^F-102 /)).toHaveFocus()
  const id = [...occupiedIds(11)].find(id => id.startsWith('F-'))!
  const blocked = button(new RegExp(`^${id} .*Ocupado`))
  expect(blocked).toHaveAttribute('aria-disabled', 'true')
  await user.click(blocked)
  await user.keyboard('{Enter} ')
  expect(screen.getByText('0 lugares marcados')).toBeVisible()
})

it('Frente permite Fundo pelo preço real, repete atalho e mantém seleção nos dois pisos', async () => {
  const user = userEvent.setup()
  const {rerender} = render(<Map tier="front" request={1}/>)
  await user.click(await screen.findByRole('button', {name:/^Setor H,/}))
  const wide = button(/^H-108 .*ampla.*7,00/)
  await user.click(wide)
  expect(wide).toHaveAttribute('aria-pressed','true')
  rerender(<Map tier="front" request={2}/>)
  await user.click(button(/^Setor I,/))
  expect(screen.getAllByRole('button', { name: /^I-.*Espaço para cadeirante/ })).toHaveLength(3)
  await user.click(button(/^I-907 /))
  await user.click(button(/Voltar aos setores/))
  await user.click(button(/^Setor A,/))
  await user.click(button(/^A-101 .*9,00/))
  rerender(<Map tier="upper" request={3}/>)
  button(/^Setor M,/).focus()
  await user.keyboard('{Enter}{End}{Enter}')
  expect(button(/^M-402 .*5,00/)).toHaveAttribute('aria-pressed','true')
  expect(screen.getByText('4 lugares marcados')).toBeVisible()
  rerender(<Map/>)
  await user.click(button(/^Setor H,/))
  expect(button(/^H-108 /)).toHaveAttribute('aria-pressed','true')
  await user.click(button(/^H-108 /))
  expect(screen.getByText('3 lugares marcados')).toBeVisible()
})

it('oferece nova tentativa WebGL sem perder a sessão e sem outro mapa', async () => {
  vi.mocked(loadScene).mockRejectedValueOnce(Error('WebGL'))
  render(<Map/>)
  expect(await screen.findByRole('alert')).toHaveTextContent('WebGL')
  fireEvent.click(button(/Tentar novamente/))
  expect(await screen.findByRole('button', { name: /^Setor A,/ })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: /Mapa 3D/ })).toHaveTextContent('11 dez 2026')
})
