import { useEffect, useState } from 'react'
import { Button } from './components/ui/Button'
import LandingPage from './features/event/LandingPage'
import Checkout, { currency } from './features/seats/Checkout'
import { placeLabel, tiers, type Choice } from './features/seats/venue'
import type { Seat } from './features/seats/types'
import { loadSelection, saveSelection, type Selection } from './lib/storage'

const start: Choice = { day: 11, tier: 'front' }
type Page = Selection & { step: 'event' | 'checkout' | 'confirm' }

function restore(): Page {
  const saved = loadSelection()
  return saved ? { ...saved, step: saved.confirmed ? 'confirm' : 'checkout' }
    : { step: 'event', choice: start, seats: [], confirmed: false }
}

export default function App() {
  const [{ step, choice, seats }, setPage] = useState(restore)
  useEffect(() => {
    const heading = document.querySelector('h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    document.documentElement.scrollTop = 0
  }, [step])

  function go(step: Page['step'], choice: Choice, seats: Seat[] = []) {
    const page = { step, choice, seats, confirmed: step === 'confirm' }
    saveSelection(page)
    setPage(page)
  }
  if (step === 'event') return <LandingPage initial={choice} onCheckout={c => go('checkout', c)} />
  if (step === 'checkout') return <Checkout initial={choice} initialSeats={seats}
    onBack={c => go('event', c)} onConfirm={(c, items) => go('confirm', c, items)}
    onDraft={(c, items) => saveSelection({ choice: c, seats: items, confirmed: false })} />

  const { label, price } = tiers[choice.tier]
  return <main className="receipt">
    <header>
      <p>O Rei do Meu Nariz · IPALPHA Tamboré</p>
      <h1>Seleção confirmada</h1>
      <strong>{choice.day} de dezembro de 2026 · 19h30</strong>
    </header>
    <section>
      <p>Demonstração sem cobrança. Esta seleção não vale como ingresso ou reserva.</p>
      <h2>{choice.tier === 'upper' ? 'Andar superior' : 'Térreo'} · {label}</h2>
      <ul>{seats.map(s => <li key={s.id}>
        <span>Setor {s.section} · Fila {s.row} · {placeLabel(s)}</span><b>{currency.format(price)}</b>
      </li>)}</ul>
      <div className="receipt-total">Total demonstrativo <strong>{currency.format(price * seats.length)}</strong></div>
      <div className="receipt-actions">
        <Button variant="background" onClick={() => go('checkout', choice, seats)}>Editar seleção</Button>
        <Button onClick={() => go('event', start)}>Começar novamente</Button>
      </div>
    </section>
  </main>
}
