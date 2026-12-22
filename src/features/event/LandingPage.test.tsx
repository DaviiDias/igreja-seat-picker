import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import LandingPage, { SessionTicket } from './LandingPage';

const checkout = () => screen.getByRole('button', { name: 'Escolher lugares' });
const radio = (name: RegExp) => screen.getByRole('radio', { name });

it('exige uma sessão e envia somente o dia ao confirmar', () => {
  const onCheckout = vi.fn();
  render(<LandingPage onCheckout={onCheckout} />);
  expect(screen.getAllByRole('radio')).toHaveLength(2);
  expect(radio(/sex.*11 dez/i)).not.toBeChecked();
  expect(radio(/sáb.*12 dez/i)).not.toBeChecked();
  expect(checkout()).toBeDisabled();
  fireEvent.click(checkout());
  fireEvent.click(radio(/12 dez/));
  expect(checkout()).toBeEnabled();
  expect(onCheckout).not.toHaveBeenCalled();
  fireEvent.click(checkout());
  expect(onCheckout.mock.calls).toEqual([[12]]);
});

it('mostra horário em cada opção, local e preço inicial sem categoria', () => {
  render(<LandingPage onCheckout={vi.fn()} />);
  const ticket = within(screen.getByRole('region', { name: 'Escolha de ingressos' }));
  expect(ticket.getByRole('heading', { name: 'Escolha sua sessão' })).toBeVisible();
  expect(radio(/sexta-feira.*11 dezembro.*19h30/i)).toBeVisible();
  expect(radio(/sábado.*12 dezembro.*19h30/i)).toBeVisible();
  expect(ticket.getByRole('status')).toHaveTextContent('Nenhuma sessão escolhida');
  expect(ticket.getByText('IPALPHA Tamboré')).toBeVisible();
  expect(ticket.getByText('A partir de R$ 5,00')).toBeVisible();
  expect(ticket.getByText(/Demonstração · valores ilustrativos/)).toBeVisible();
  expect(ticket.queryByText(/Categoria/)).not.toBeInTheDocument();
});

it('restaura a sessão ao voltar e permite trocar antes de avançar', () => {
  const onCheckout = vi.fn();
  render(<LandingPage initialDay={12} onCheckout={onCheckout} />);
  expect(radio(/12 dez/)).toBeChecked();
  expect(screen.getByRole('status')).toHaveTextContent('Sessão escolhida: sábado, 12 de dezembro às 19h30');
  fireEvent.click(checkout());
  fireEvent.click(radio(/11 dez/));
  expect(radio(/12 dez/)).not.toBeChecked();
  expect(screen.getByRole('status')).toHaveTextContent('Sessão escolhida: sexta-feira, 11 de dezembro às 19h30');
  fireEvent.click(checkout());
  expect(onCheckout.mock.calls).toEqual([[12], [11]]);
});

it('seleciona automaticamente a única sessão disponível', () => {
  const onCheckout = vi.fn();
  render(<SessionTicket days={[11]} onCheckout={onCheckout} />);
  expect(screen.getByRole('radio')).toBeChecked();
  expect(screen.getByRole('status')).toHaveTextContent('11 de dezembro às 19h30');
  fireEvent.click(checkout());
  expect(onCheckout.mock.calls).toEqual([[11]]);
});

it('exige escolha também com três sessões', () => {
  const onCheckout = vi.fn();
  render(<SessionTicket days={[11, 12, 13]} onCheckout={onCheckout} />);
  expect(screen.getAllByRole('radio')).toHaveLength(3);
  expect(checkout()).toBeDisabled();
  fireEvent.click(radio(/dom.*13 dez/i));
  fireEvent.click(checkout());
  expect(onCheckout.mock.calls).toEqual([[13]]);
});
