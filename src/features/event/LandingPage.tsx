import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import './landing.css';

const sessions = [11, 12] as const;
const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const dayName = (date: number) => weekday.format(new Date(2026, 11, date));
type Props<Day extends number = typeof sessions[number]> = {
  initialDay?: Day;
  onCheckout: (day: Day) => void;
};

export function SessionTicket<Day extends number>({ days, initialDay, onCheckout }: Props<Day> & { days: readonly Day[] }) {
  const [selected, setSelected] = useState(initialDay);
  const day = days.length === 1 ? days[0] : days.find(date => date === selected);

  return (
    <section className="musical-ticket" aria-label="Escolha de ingressos">
      <h2>Escolha sua sessão</h2>
      <p>Selecione uma data em dezembro de 2026 para ver os lugares disponíveis.</p>
      <fieldset>
        <legend className="sr-only">Sessões de dezembro de 2026</legend>
        <div className="musical-options">
          {days.map(date => (
            <label key={date}>
              <input type="radio" name="session" checked={date === day} onChange={() => setSelected(date)} />
              <span>{dayName(date)}</span>
              <b>{date} dezembro</b>
              <time dateTime="19:30">19h30</time>
              <Check aria-hidden="true" size={20} strokeWidth={3} />
            </label>
          ))}
        </div>
      </fieldset>
      <div className="musical-action">
        <div>
          <strong role="status">{day === undefined ? 'Nenhuma sessão escolhida' :
            `Sessão escolhida: ${dayName(day)}, ${day} de dezembro às 19h30`}</strong>
          <p><span>IPALPHA Tamboré</span> · Santana de Parnaíba, SP</p>
        </div>
        <div>
          <strong>A partir de R$ 5,00</strong>
          <p>Demonstração · valores ilustrativos</p>
        </div>
        <Button type="button" disabled={day === undefined} onClick={() => {
          if (day !== undefined) onCheckout(day);
        }}>Escolher lugares</Button>
      </div>
    </section>
  );
}

const gallery = [
  ['companhia', 'Elenco reunido sob as bandeirinhas de Palhaçópolis.'],
  ['solo', 'Palhaça de vestido listrado atende um telefone vermelho sob um foco de luz.'],
  ['encontro', 'Quatro personagens diante da delegacia iluminada em azul.'],
];

export default function LandingPage(props: Props) {
  return (
    <main className="musical">
      <header className="musical-stage">
        <div className="musical-wrap">
          <div className="musical-bill">
            <p>Musical · IPALPHA Tamboré</p>
            <h1>O Rei do <em>Meu Nariz</em></h1>
            <strong>11 e 12 de dezembro de 2026 · 19h30</strong>
            <p>Santana de Parnaíba, SP</p>
          </div>
          <img src="/musical/hero.jpg" width="1024" height="683" fetchPriority="high"
            alt="Quatro palhaços conversam diante de um carro vermelho sob luz azul." />
        </div>
      </header>

      <div className="musical-wrap">
        <SessionTicket days={sessions} {...props} />

        <section className="musical-story">
          <h2>Como se faz uma gargalhada?</h2>
          <p>Em Palhaçópolis, até as piores piadas arrancam risos. Menos as de Faísca e Pirilampo. Os dois já tentaram de tudo, mas, quando chega a vez deles… silêncio. Agora a trupe inteira vai atravessar os cinco reinos da palhaçaria atrás de uma resposta: será que a alegria mora mesmo na ponta de um nariz vermelho?</p>
        </section>
        <figure>
          <div className="musical-scenes">
            {gallery.map(([file, alt]) => (
              <img key={file} src={`/musical/${file}.jpg`} width="1024" height="683" loading="lazy" alt={alt} />
            ))}
          </div>
          <figcaption>Fotos: Ipalpha Fotos · <a href="https://www.flickr.com/photos/ipalpha/albums/72177720337411158">O Rei do Meu Nariz (2026) — ver álbum</a></figcaption>
        </figure>
        <section className="musical-location">
          <div>
            <h2>IPALPHA Tamboré</h2>
            <address>Estrada Paiol Velho, 578 · Centro Empresarial Tamboré<br />Santana de Parnaíba – SP, 06544-075</address>
          </div>
          <a href="https://www.google.com/maps/search/?api=1&query=IPALPHA+Tambor%C3%A9+Estrada+Paiol+Velho+578+Santana+de+Parna%C3%ADba+SP">Ver no Google Maps <span aria-hidden="true">↗</span></a>
        </section>
      </div>
    </main>
  );
}
