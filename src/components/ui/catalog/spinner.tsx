/*
 * Spinner: os "4 pontos girando" do app. Não existe no Figma; tudo aqui é do app (docs/DECISOES.md, onda 1b e D20).
 * Tokens em tokens/components/spinner.tokens.json.
 *
 * Do app (AppLoadingIndicator, app_loading_indicator.dart): LoadingAnimationWidget.fourRotatingDots, o
 * four_rotating_dots.dart de watery-desert/loading_animation_widget, reproduzido exato (Davi, 2026-10-21, D20):
 *   tamanhos  18 (sufixo de campo), 22 (padrão, botões) e 34 (sobre cards e telas)  → size sm, md e lg
 *             desenhado na caixa de 22 e posto em escala (18/22 e 34/22), como a pastilha do icon-button
 *   cor       primária da marca por padrão; o app também usa interaction e white      → tone
 *   ciclo     2.200 ms em repeat()                                                    → duration-spinner-cycle
 *   pontos    4 em cruz (−x, +x, −y, +y): grande 0,30 da caixa (6,6 em 22, size-spinner-dot), pequeno 0,14
 *             (scale-spinner-dot-small, 0,46667 do grande), afastamento máximo 0,35 (7,7, size-spinner-offset)
 *   fases     (o giro de cada fase é linear, como o evalDouble, salvo o da 3)
 *             1  0–18%    grandes, afastamento do máximo a 0 (easeInQuart); giro 0 → 22,5°
 *             2  18–36%   afastamento 0 → máximo e grande → pequeno (easeOutQuart); giro 22,5° → 45°
 *             3  36–60%   pequenos no máximo; giro 45° → 315° (easeInOutSine)
 *             4  60–78%   afastamento máximo → 0 e pequeno → grande (easeInQuart); giro 315° → 360°
 *             5  78–96%   grandes, afastamento 0 → máximo (easeOutQuart), sem giro; 96–100% parado
 *   curvas    as do Flutter (curves.dart), cúbicas exatas: easeInQuart (0,895, 0,03, 0,685, 0,22), easeOutQuart
 *             (0,165, 0,84, 0,44, 1), easeInOutSine (0,445, 0,05, 0,55, 0,95)  → ease-spinner-*
 * Montagem: o grupo gira (dry-spinner-spin, na propriedade `rotate`); cada braço fica girado de k × 90°; o ponto anda
 * no eixo do braço e muda de tamanho (dry-spinner-dot, em `translate` e `scale`); o rosto do ponto desfaz os dois giros
 * (dry-spinner-counter, com as mesmas curvas do giro, e o `transform` do braço), para a luz ficar sempre de cima à
 * esquerda. O `data-slot="spinner-dot"` fica no rosto, o elemento visível do ponto. As curvas vão por extenso nos
 * @keyframes: o navegador ignora var() em animation-timing-function ali.
 * Proposta (não existe no Figma nem no app): o ponto neumórfico, uma esfera em relevo na cor do tom, com a luz das
 * pastilhas aprovadas: degradê radial com o centro claro a 35% 30% (o tom com branco), o tom no meio e a borda de baixo
 * à direita mais escura (o tom com preto, color-spinner-dot-shade); brilho branco fraco em cima à esquerda e sombra
 * suave para baixo e à direita (shadow-spinner-dot), proporcionais ao ponto.
 * Reduzir movimento: parado, com os pontos grandes no afastamento máximo.
 * Extraído do `button` (onde era o LoadingDots interno): o botão usa este componente, decorativo, porque ele mesmo
 * anuncia `aria-busy`.
 */

import { cva } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../../../lib/catalog/utils';

// As curvas vão por extenso: o navegador ignora var() em animation-timing-function dentro de @keyframes (medido no
// navegador: o getKeyframes() dava linear em todos os trechos).
/** ease-spinner-in-quart: Curves.easeInQuart do Flutter. */
const IN_QUART = 'cubic-bezier(0.895, 0.03, 0.685, 0.22)';
/** ease-spinner-out-quart: Curves.easeOutQuart do Flutter. */
const OUT_QUART = 'cubic-bezier(0.165, 0.84, 0.44, 1)';
/** ease-spinner-in-out-sine: Curves.easeInOutSine do Flutter. */
const IN_OUT_SINE = 'cubic-bezier(0.445, 0.05, 0.55, 0.95)';

const KEYFRAMES = [
  '@keyframes dry-spinner-spin {',
  '0% { rotate: 0deg; animation-timing-function: linear; }',
  '18% { rotate: 22.5deg; animation-timing-function: linear; }',
  `36% { rotate: 45deg; animation-timing-function: ${IN_OUT_SINE}; }`,
  '60% { rotate: 315deg; animation-timing-function: linear; }',
  '78%, 100% { rotate: 360deg; }',
  '}',
  '@keyframes dry-spinner-counter {',
  '0% { rotate: 0deg; animation-timing-function: linear; }',
  '18% { rotate: -22.5deg; animation-timing-function: linear; }',
  `36% { rotate: -45deg; animation-timing-function: ${IN_OUT_SINE}; }`,
  '60% { rotate: -315deg; animation-timing-function: linear; }',
  '78%, 100% { rotate: -360deg; }',
  '}',
  '@keyframes dry-spinner-dot {',
  `0% { translate: var(--cypher-size-spinner-offset) 0; scale: 1; animation-timing-function: ${IN_QUART}; }`,
  `18% { translate: 0 0; scale: 1; animation-timing-function: ${OUT_QUART}; }`,
  '36% { translate: var(--cypher-size-spinner-offset) 0; scale: var(--cypher-scale-spinner-dot-small); animation-timing-function: linear; }',
  `60% { translate: var(--cypher-size-spinner-offset) 0; scale: var(--cypher-scale-spinner-dot-small); animation-timing-function: ${IN_QUART}; }`,
  `78% { translate: 0 0; scale: 1; animation-timing-function: ${OUT_QUART}; }`,
  '96%, 100% { translate: var(--cypher-size-spinner-offset) 0; scale: 1; }',
  '}',
].join(' ');

const root = cva('relative block shrink-0', {
  variants: {
    // Desenhado na caixa de 22 (md) e posto em escala, sombras juntas.
    size: { sm: 'size-4.5 [--spinner-scale:calc(18/22)]', md: 'size-5.5 [--spinner-scale:1]', lg: 'size-8.5 [--spinner-scale:calc(34/22)]' },
    tone: { primary: 'text-primary', interaction: 'text-interaction', white: 'text-white' },
  },
  defaultVariants: { size: 'md', tone: 'primary' },
});

/** Os 4 braços em cruz (+x, +y, −x, −y); o rosto desfaz o giro do braço, para a luz ficar fixa. */
const ARMS = [
  { arm: '[rotate:0deg]', face: '[transform:rotate(0deg)]' },
  { arm: '[rotate:90deg]', face: '[transform:rotate(-90deg)]' },
  { arm: '[rotate:180deg]', face: '[transform:rotate(-180deg)]' },
  { arm: '[rotate:270deg]', face: '[transform:rotate(-270deg)]' },
] as const;

const GROUP = 'absolute inset-0 [rotate:0deg] motion-safe:animate-[dry-spinner-spin_var(--cypher-duration-spinner-cycle)_linear_infinite]';

// Parado (e com reduzir movimento): grande, no afastamento máximo.
const DOT =
  'absolute inset-0 m-auto size-(--cypher-size-spinner-dot) [translate:var(--cypher-size-spinner-offset)_0] [scale:1] motion-safe:animate-[dry-spinner-dot_var(--cypher-duration-spinner-cycle)_linear_infinite]';

// Proposta: a esfera em relevo na cor do tom, com a luz de cima à esquerda.
const FACE =
  'block size-full rounded-full shadow-spinner-dot bg-[radial-gradient(circle_at_35%_30%,color-mix(in_srgb,currentColor_55%,var(--cypher-color-white))_0%,currentColor_50%,color-mix(in_srgb,currentColor_78%,var(--cypher-color-spinner-dot-shade))_100%)] motion-safe:animate-[dry-spinner-counter_var(--cypher-duration-spinner-cycle)_linear_infinite]';

export type SpinnerProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** Lado da caixa, do app: `sm` 18, `md` 22 (padrão) e `lg` 34. */
  size?: 'sm' | 'md' | 'lg';
  /** Cor dos pontos, por token: `primary` (padrão), `interaction` ou `white`. */
  tone?: 'primary' | 'interaction' | 'white';
  /** Texto lido pelo leitor de tela. */
  label?: string;
  /** Sem anúncio: para quando quem envolve já anuncia o carregamento (ex.: o `button`, com `aria-busy`). */
  decorative?: boolean;
};

export function Spinner({ size = 'md', tone = 'primary', label = 'Carregando', decorative = false, className, ...props }: SpinnerProps) {
  return (
    <span
      data-slot="spinner"
      {...(decorative ? { 'aria-hidden': true } : { role: 'status' })}
      {...props}
      className={cn(root({ size, tone }), className)}
    >
      <style href="dry-spinner-keyframes" precedence="default">
        {KEYFRAMES}
      </style>
      <span
        data-slot="spinner-stage"
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 size-5.5 -translate-x-1/2 -translate-y-1/2 [scale:var(--spinner-scale)]"
      >
        <span data-slot="spinner-group" className={GROUP}>
          {ARMS.map(({ arm, face }) => (
            <span key={arm} data-slot="spinner-arm" className={cn('absolute inset-0', arm)}>
              <span data-slot="spinner-dot-mover" className={DOT}>
                <span data-slot="spinner-dot" className={cn(FACE, face)} />
              </span>
            </span>
          ))}
        </span>
      </span>
      {decorative ? null : <span className="sr-only">{label}</span>}
    </span>
  );
}
