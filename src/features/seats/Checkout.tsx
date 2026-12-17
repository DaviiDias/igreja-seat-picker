import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import SeatPicker from './SeatPicker'
import type { Seat } from './types'
import SeatPreview, { previewUrl } from './SeatPreview'
import { kindOf, placeLabel, tiers, type Choice } from './venue'

export type { Choice }
type Props = {
  initial: Choice
  initialSeats?: Seat[]
  onDraft?: (choice: Choice, seats: Seat[]) => void
  onBack: (c: Choice) => void
  onConfirm: (c: Choice, seats: Seat[]) => void
}
export const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export default function Checkout({ initial, initialSeats = [], onDraft, onBack, onConfirm }: Props) {
  const [choice, setChoice] = useState(initial)
  const [selected, setSelected] = useState(initialSeats)
  const [preview, setPreview] = useState<Seat>()
  function update(seats: Seat[]) {
    setSelected(seats)
    onDraft?.(choice, seats)
  }
  const { day, tier } = choice
  const { label, price } = tiers[tier]
  function canDiscard() {
    return !selected.length || window.confirm('Ao continuar, você perderá as cadeiras selecionadas. Deseja prosseguir?')
  }
  function change(next: Choice) {
    if (next.day === day && next.tier === tier) return true
    if (!canDiscard()) return false
    update([])
    setChoice(next)
    return true
  }
  return <main className="sp-checkout">
    <div className="sp-heading">
      <div><p>O Rei do Meu Nariz · IPALPHA Tamboré</p><h1>Escolha seus lugares</h1></div>
      <Button variant="background" onClick={() => { if (canDiscard()) onBack(choice) }}>Voltar ao evento</Button>
    </div>
    <div className="sp-options">
      <fieldset><legend>Sessão · dezembro de 2026</legend>
        {([11, 12] as const).map(date => <button key={date} aria-pressed={date === day} onClick={() => change({ tier, day: date })}>
          {date} dez · 19h30
        </button>)}
      </fieldset>
      <fieldset><legend>Categoria · valores demonstrativos</legend>
        {(Object.keys(tiers) as Choice['tier'][]).map(key => <button key={key} aria-pressed={key === tier} onClick={() => change({ day, tier: key })}>
          {tiers[key].label} · R$ {tiers[key].price}
        </button>)}
      </fieldset>
    </div>
    <div className="sp-grid">
      <div className="sp-map-area">
        <SeatPicker key={day} tier={tier} selected={selected} onChange={update} onTier={next => change({ day, tier: next })} />
        {selected.length > 0 && <button className="sp-review" onClick={() => {
          const summary = document.getElementById('resumo')!
          summary.focus()
          summary.scrollIntoView()
        }}>Revisar seleção · {currency.format(price * selected.length)} ↓</button>}
      </div>
      <aside className="sp-summary" id="resumo" tabIndex={-1}>
        <h2>Sua seleção</h2>
        <p>{day} dez 2026 · 19h30</p>
        <p>{label} · {currency.format(price)} por lugar</p>
        {selected.length ? <ul>{selected.map(seat => <li key={seat.id}>
          <span><b>Setor {seat.section}</b> · Fila {seat.row} · {placeLabel(seat)}</span>
          <button className="sp-see" aria-haspopup="dialog" aria-label={`Ver do seu lugar ${seat.id}`} onClick={() => setPreview(seat)}>
            <img loading="lazy" src={previewUrl(seat)} alt={`Vista aproximada do lugar ${seat.id}`} width="768" height="432" />
            <span>Ver do seu lugar<small>Prévia de {seat.id}</small></span>
          </button>
          <button aria-label={`Remover ${kindOf.get(seat.id) === 'wheelchair' ? 'espaço' : 'cadeira'} ${seat.id}`} onClick={() => update(selected.filter(s => s.id !== seat.id))}>Remover</button>
        </li>)}</ul> : <p className="sp-empty">Selecione ao menos uma cadeira para continuar.</p>}
        <div className="sp-total" aria-live="polite" aria-atomic="true">
          <span>{selected.length} {selected.length === 1 ? 'lugar' : 'lugares'}</span>
          <strong>{currency.format(price * selected.length)}</strong>
        </div>
        <Button disabled={!selected.length} onClick={() => { if (selected.length) onConfirm(choice, selected) }}>Continuar para confirmação</Button>
        <small>Demonstração · Sem cobrança ou reserva real.</small>
      </aside>
    </div>
    {preview && <SeatPreview seat={preview} close={() => setPreview(undefined)} />}
  </main>
}
