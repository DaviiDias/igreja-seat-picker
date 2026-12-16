import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import LandingPage from './LandingPage';

it('permite avançar sem alterar a escolha inicial e identifica a demonstração', () => {
  const onCheckout = vi.fn();
  render(<LandingPage initial={{ day: 12, tier: 'upper' }} onCheckout={onCheckout} />);
  expect(screen.getByText(/Demonstração · valores ilustrativos/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Escolher assentos' }));
  expect(onCheckout).toHaveBeenCalledWith({ day: 12, tier: 'upper' });
});

it('restaura a escolha e envia apenas a sessão e o setor confirmados no CTA', () => {
  const onCheckout = vi.fn();
  render(<LandingPage initial={{ day: 12, tier: 'upper' }} onCheckout={onCheckout} />);
  const radio = (name: RegExp) => screen.getByRole('radio', { name });
  expect(radio(/12 dez 2026.*19h30/)).toBeChecked();
  expect(radio(/Mezanino.*R\$ 5/)).toBeChecked();
  fireEvent.click(radio(/11 dez 2026.*19h30/));
  fireEvent.click(radio(/Frente.*R\$ 9/));
  expect(radio(/12 dez/)).not.toBeChecked();
  expect(radio(/Mezanino/)).not.toBeChecked();
  expect(onCheckout).not.toHaveBeenCalled();
  const checkout = screen.getByRole('button', { name: 'Escolher assentos' });
  fireEvent.click(checkout);
  expect(onCheckout).toHaveBeenCalledWith({ day: 11, tier: 'front' });
  fireEvent.click(radio(/Fundo.*R\$ 7/));
  fireEvent.click(checkout);
  expect(onCheckout).toHaveBeenLastCalledWith({ day: 11, tier: 'back' });
  expect(onCheckout).toHaveBeenCalledTimes(2);
});
