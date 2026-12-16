import { useState } from 'react';
import { Button } from './components/ui/Button';
import SeatPicker from './features/seats/SeatPicker';
import { clearSeats, loadSeats, saveSeats, type Seat } from './lib/storage';

type Step = 'event' | 'seats' | 'confirm';

export default function App() {
  const [initialSeats] = useState(loadSeats);
  const [step, setStep] = useState<Step>(initialSeats.length ? 'confirm' : 'event');
  const [selected, setSelected] = useState<Seat[]>(initialSeats);
  const goConfirm = () => { if (selected.length) { saveSeats(selected); setStep('confirm'); } };
  const floorName = (seat: Seat) => seat.floor === 'ground' ? 'Térreo' : 'Superior (Mezanino)';

  return <main><header><span className="eyebrow">DEMONSTRAÇÃO</span><h1>Encontro de comunidade</h1><p>Uma experiência fictícia para conhecer o fluxo de escolha de lugares.</p></header><nav aria-label="Etapas"><b className={step === 'event' ? 'active' : ''}>Evento</b><b className={step === 'seats' ? 'active' : ''}>Escolha</b><b className={step === 'confirm' ? 'active' : ''}>Confirmação</b></nav>
    {step === 'event' && <section className="card"><h2>Participe do encontro</h2><p>Este é um evento demonstrativo, sem data, preço ou reserva real.</p><Button onClick={() => setStep('seats')}>Escolher lugares</Button></section>}
    {step === 'seats' && <section className="card card--seats"><div className="step-heading"><div><h2>Escolha de lugares</h2><p className="muted">Escolha entre Térreo e Superior (Mezanino). As fileiras seguem a numeração do mapa; a orientação física é ilustrativa.</p></div><Button variant="background" onClick={() => setStep('event')}>Voltar ao evento</Button></div><SeatPicker selected={selected} onChange={setSelected}/><Button disabled={!selected.length} onClick={goConfirm}>Continuar para confirmação</Button></section>}
    {step === 'confirm' && <section className="card"><h2>Seleção confirmada</h2><p>Registro local demonstrativo — não é ticket nem reserva real multiusuário.</p><ul>{selected.map(seat => <li key={seat.id}><strong>{floorName(seat)}</strong> · seção {seat.section} · fileira {seat.row} · cadeira {seat.number}</li>)}</ul><p className="code">Código demonstrativo: DEMO-{selected.map(seat => seat.id).join('-')}</p><div className="confirmation-actions"><Button variant="background" onClick={() => setStep('seats')}>Voltar à seleção</Button><Button onClick={() => { clearSeats(); setSelected([]); setStep('event'); }}>Começar novamente</Button></div></section>}
  </main>;
}
