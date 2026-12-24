import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Clock3 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import TempleViewer from './TempleViewer'
import SeatView from './seatView/SeatView'
import { thumbnailUrl, useSeatViews } from './seatView/media'
import { forgetAllSeats, forgetSeat, preloadSeat } from './seatView/preload'
import type { Seat } from './types'
import { placeLabel, summarize, tiers, type Choice, type Tier } from './venue'
import './checkout.css'

export type { Choice }
type Props = {
  day: Choice['day']
  initialTier?: Choice['tier']
  initialSeats?: Seat[]
  onDraft?: (choice: Choice, seats: Seat[]) => void
  onBack: () => void
  onConfirm: (c: Choice, seats: Seat[]) => void
}
export const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
function Session({ day }: Pick<Choice, 'day'>) {
  return <time className="sp-session" dateTime={`2026-12-${day}T19:30`}>
    <Clock3 size={16} aria-hidden />{day} dez 2026 · 19h30
  </time>
}

const floors = [
  { name: 'Térreo', categories: ['front', 'back'] },
  { name: 'Superior', categories: ['upper'] },
] as const

export default function Checkout({ day, initialTier = null, initialSeats = [], onDraft, onBack, onConfirm }: Props) {
  const [tier, setTier] = useState(initialTier)
  const [selected, setSelected] = useState(initialSeats)
  const [viewRequest, setViewRequest] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [viewing, setViewing] = useState<Seat>()
  const seatViews = useSeatViews()
  const summary = useRef<HTMLElement>(null)
  const review = useRef<HTMLButtonElement>(null)
  const { groups, total } = summarize(selected)

  useEffect(() => forgetAllSeats, [])

  function update(seats: Seat[]) {
    const added = seats.filter(seat => seatViews.has(seat.id) && !selected.some(s => s.id === seat.id))
    const removed = selected.filter(seat => !seats.some(s => s.id === seat.id))
    for (const seat of removed) forgetSeat(seat.id)
    for (const seat of added) preloadSeat(seat.id)
    setSelected(seats)
    onDraft?.({ day, tier }, seats)
  }
  function canDiscard() {
    return !selected.length || window.confirm('Ao continuar, você perderá os lugares selecionados. Deseja prosseguir?')
  }
  function change(next: Tier) {
    setViewRequest(n => n + 1)
    setTier(next)
    onDraft?.({ day, tier: next }, selected)
  }
  function toggleReview() {
    setExpanded(!expanded)
    const target = expanded ? review.current : summary.current
    target?.focus({ preventScroll: true })
  }

  return <main className="sp-checkout" onFocus={event => {
    if (!summary.current?.contains(event.target)) setExpanded(false)
  }}>
    <div className="sp-heading">
      <div><p>O Rei do Meu Nariz · IPALPHA Tamboré</p><h1>Escolha seus lugares</h1></div>
      <Session day={day} />
      <Button variant="background" onClick={() => { if (canDiscard()) onBack() }}>Voltar ao evento</Button>
    </div>
    <div className="sp-options">
      <div><h2 id="explore">Explore o espaço</h2><p>Atalhos de câmera · Combine setores e andares.</p></div>
      <div className="sp-floors" role="group" aria-labelledby="explore">
        {floors.map(floor => <fieldset key={floor.name}>
          <legend>{floor.name}</legend>
          {floor.categories.map(key => <button key={key} aria-pressed={tier === key} onClick={() => change(key)}>
            {tiers[key].label} <strong>{currency.format(tiers[key].price)}</strong>
          </button>)}
        </fieldset>)}
      </div>
    </div>
    <div className="sp-grid">
      <div className="sp-map-area">
        <TempleViewer day={day} tier={tier} selected={selected} onChange={update} viewRequest={viewRequest} />
      </div>
      <aside className="sp-summary" id="resumo" ref={summary} tabIndex={-1} aria-label="Sua seleção"
        onKeyDown={event => { if (expanded && event.key === 'Escape') toggleReview() }}>
        <Session day={day} />
        <div className="sp-total" aria-live="polite" aria-atomic="true">
          <span>{selected.length} {selected.length === 1 ? 'lugar' : 'lugares'}</span>
          <strong>{currency.format(total)}</strong>
        </div>
        <button ref={review} className="sp-review" aria-expanded={expanded} aria-controls="sp-details" onClick={toggleReview}>
          {expanded ? <>Recolher <ChevronDown aria-hidden /></> : <>Revisar seleção <ChevronUp aria-hidden /></>}
        </button>
        <div id="sp-details" className="sp-details">
          <h2>Sua seleção</h2>
          {groups.map(group => <div key={group.tier}>
            <h3>{group.title} · {currency.format(group.price)} por lugar</h3>
            <ul>{group.seats.map(seat => <li key={seat.id}>
              <span><b>Setor {seat.section}</b> · Fila {seat.row} · {placeLabel(seat.id)} {seat.number}</span>
              {seatViews.has(seat.id) && <button className="sv-open" aria-haspopup="dialog" aria-label={`Ver do seu lugar ${seat.id}`} onClick={() => setViewing(seat)}>
                <img loading="lazy" src={thumbnailUrl(seat.id)} alt="" width="768" height="432" />
                <span>Ver do seu lugar<small>Voo e vista em 360°</small></span>
              </button>}
              <button aria-label={`Remover ${placeLabel(seat.id).toLowerCase()} ${seat.id}`} onClick={event => {
                const buttons = Array.from(summary.current!.querySelectorAll<HTMLButtonElement>('li button'))
                const index = buttons.indexOf(event.currentTarget)
                const target = buttons[index + 1] ?? buttons[index - 1] ?? summary.current
                target?.focus()
                update(selected.filter(s => s.id !== seat.id))
              }}>Remover</button>
            </li>)}</ul>
          </div>)}
          {!selected.length && <p className="sp-empty">Selecione ao menos um lugar para continuar.</p>}
          <small>Demonstração · Sem cobrança ou reserva real.</small>
        </div>
        <Button disabled={!selected.length} onClick={() => onConfirm({ day, tier }, selected)}>Continuar para confirmação</Button>
      </aside>
    </div>
    {viewing && <SeatView seat={viewing} label={`${placeLabel(viewing.id)} ${viewing.number}`} close={() => setViewing(undefined)} />}
  </main>
}
