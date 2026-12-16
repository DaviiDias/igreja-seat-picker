import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import './landing.css';

import { tiers, type Choice } from '../seats/venue';
export type { Choice };
type Props = { initial: Choice; onCheckout: (c: Choice) => void };

const sectors = Object.keys(tiers) as Choice['tier'][];

const gallery = [
  ['companhia', 'Elenco reunido sob as bandeirinhas de Palhaçópolis.'],
  ['solo', 'Palhaça de vestido listrado atende um telefone vermelho sob um foco de luz.'],
  ['encontro', 'Quatro personagens diante da delegacia iluminada em azul.'],
];

export default function LandingPage({ initial, onCheckout }: Props) {
  const [day, setDay] = useState(initial.day);
  const [tier, setTier] = useState(initial.tier);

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
        <section className="musical-ticket" aria-label="Escolha de ingressos">
          <fieldset>
            <legend>Sessão</legend>
            <div className="musical-options">
              {([11, 12] as const).map(date => (
                <label key={date}>
                  <input type="radio" name="session" checked={date === day} onChange={() => setDay(date)} />
                  <span><b>{date} dez 2026</b> 19h30</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Categoria</legend>
            <div className="musical-options">
              {sectors.map(value => (
                <label key={value}>
                  <input type="radio" name="sector" checked={value === tier} onChange={() => setTier(value)} />
                  <span><b>{tiers[value].label}</b> R$ {tiers[value].price}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="musical-action">
            <p>Demonstração · valores ilustrativos</p>
            <Button type="button" onClick={() => onCheckout({ day, tier })}>Escolher assentos</Button>
          </div>
        </section>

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
