import { useEffect, useState } from 'react'
import { Button } from './components/ui/Button'
import LandingPage from './features/event/LandingPage'
import Checkout, { currency } from './features/seats/Checkout'
import { placeLabel, summarize, type Choice } from './features/seats/venue'
import type { Seat } from './features/seats/types'
import { loadSelection, saveSelection } from './lib/storage'
import { confirmPurchase, EditingPurchase, hasPurchase, resetPurchases } from './lib/availability'

type Page = { step: 'event'; day?: Choice['day'] }
  | { step: 'checkout'; day: Choice['day']; tier?: Choice['tier']; seats?: Seat[]; purchaseId?: string }
  | { step: 'confirm'; choice: Choice; seats: Seat[]; purchaseId: string }

function restore(): Page {
  const saved = loadSelection()
  if (!saved) return { step: 'event' }
  const { choice, seats, purchaseId } = saved
  if (saved.confirmed && !purchaseId) return { step: 'event' }
  if (purchaseId && !hasPurchase(choice.day, purchaseId, saved.confirmed ? seats.map(s => s.id) : undefined)) return { step: 'event' }
  return saved.confirmed && purchaseId ? { step: 'confirm', choice, seats, purchaseId }
    : { step: 'checkout', ...choice, seats, purchaseId }
}

export default function App() {
  const [page, setPage] = useState(restore)
  const [error, setError] = useState('')
  const { step } = page
  useEffect(() => {
    const heading = document.querySelector('h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    document.documentElement.scrollTop = 0
  }, [step])

  useEffect(() => {
    if (error) document.getElementById('selection-error')?.focus()
  }, [error])

  function event(day?: Choice['day']) {
    setError('')
    saveSelection(null)
    setPage({ step: 'event', day })
  }
  const reset = <Button variant="background" onClick={() => {
    if (!window.confirm('Apagar todas as compras simuladas e a seleção deste navegador?')) return
    resetPurchases()
    event()
  }}>Reiniciar dados da demonstração</Button>
  if (step === 'event') return <>
    <LandingPage initialDay={page.day} onCheckout={day => setPage({ step: 'checkout', day })} />
    {reset}
  </>
  if (step === 'checkout') return <EditingPurchase.Provider value={page.purchaseId}>
    {error && <p role="alert" id="selection-error" tabIndex={-1}>{error}</p>}
    <Checkout day={page.day} initialTier={page.tier} initialSeats={page.seats}
      onBack={() => event(page.day)} onConfirm={(choice, seats) => {
        const result = confirmPurchase(choice, seats.map(s => s.id), page.purchaseId)
        if (result.error) return setError(result.error)
        setError('')
        saveSelection({ choice, seats, confirmed: true, purchaseId: result.id })
        setPage({ step: 'confirm', choice, seats, purchaseId: result.id })
      }} onDraft={(choice, seats) => {
        setError('')
        saveSelection({ choice, seats, confirmed: false, purchaseId: page.purchaseId })
      }} />
  </EditingPurchase.Provider>

  const { choice, seats } = page

  const { groups, total } = summarize(seats)
  return <main className="receipt">
    <header>
      <p>O Rei do Meu Nariz · IPALPHA Tamboré</p>
      <h1>Seleção confirmada</h1>
      <strong>{choice.day} de dezembro de 2026 · 19h30</strong>
    </header>
    <section>
      <p>Demonstração sem cobrança. Esta seleção não vale como ingresso ou reserva.</p>
      {groups.map(group => <div key={group.tier}>
        <h2>{group.title}</h2>
        <ul>{group.seats.map(s => <li key={s.id}>
          <span>Setor {s.section} · Fila {s.row} · {placeLabel(s.id)} {s.number} <span className="whitespace-nowrap">({s.id})</span></span><b>{currency.format(group.price)}</b>
        </li>)}</ul>
      </div>)}
      <div className="receipt-total">Total demonstrativo <strong>{currency.format(total)}</strong></div>
      <div className="receipt-actions">
        <Button variant="background" onClick={() => {
          saveSelection({ choice, seats, confirmed: false, purchaseId: page.purchaseId })
          setPage({ step: 'checkout', ...choice, seats, purchaseId: page.purchaseId })
        }}>Editar seleção</Button>
        <Button onClick={() => event()}>Começar novamente</Button>
        {reset}
      </div>
    </section>
  </main>
}
