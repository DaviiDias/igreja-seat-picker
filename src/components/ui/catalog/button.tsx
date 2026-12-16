'use client';

/*
 * From Uiverse.io by devdariill - https://uiverse.io/devdariill/cuddly-quail-26
 * MIT License, Copyright (c) ke1221, devdariill (devdariill)
 *
 * Button: CTA sem aro externo (a face é a própria superfície) e a variante
 * "Botons Background". A descrição histórica abaixo documenta a antiga montagem
 * com aro; BTN-01 mantém apenas as dimensões de raiz/face e aplica concavidade
 * própria do Button, sem mudar ButtonFace nos consumidores compartilhados.
 * Valores do Figma (ozKy3qmfbqkMSFeadMvQ9Y), todos em tokens/components/button.tokens.json:
 *
 * primary · Boton Coloridos 2:1152 (CTA esticado: 434:17392 na Recarga)
 *   largura (D19, Davi, 2026-10-21): 298 por padrão (a do CTA da Recarga 434:17392, size-button-cta-width), centrado;
 *          numa caixa mais estreita, encolhe até 100% dela; com texto mais longo, cresce até 100% da caixa; só corta
 *          (reticências) quando nem 100% da caixa cabe o texto. Nunca passa da caixa: `width: max-content`,
 *          `min-width: min(100%, 298px)` e `max-width: 100%`. Não `fit-content`: com o rótulo `min-w-0 truncate`, o
 *          min-content é quase zero, e numa caixa que se ajusta ao conteúdo o CTA desabava (30 numa caixa de 70) e o
 *          texto longo cortava antes de crescer até a caixa (medido no navegador). Numa caixa que se ajusta ao
 *          conteúdo, o CTA fica do tamanho do texto.
 *   aro    2:1152  altura 43 (hug), padding 5, raio 15,5051, fundo interaction
 *                  sombras 2,7918 2,7918 5,5837 preto 24% · -2,7918 -2,7918 5,5837 branco   → shadow-button-ring
 *   face   2:1153  raio 12,4041, fundo background, padding 9 × 29, traço interno 0,7753 em gradiente
 *                  branco → D7D7D7 (104,78°, 5,73% → 100,84% na face de 121 × 33)
 *                  sombras 3,8763 4,6515 1,7056 preto 36% · -2,7918 -2,7918 5,5837 branco 20% ·
 *                  0,7753 1,5505 1,3179 preto 49%                                   → shadow-button-face-outer
 *                  interna 6,2021 6,2021 12,4041 preto 10% · interna -6,2021 -6,2021 12,4041 branco
 *                                                                                   → shadow-button-face-inner
 *          a face é o `ButtonFace`, exportado daqui e usado também pelo `ring-button` e pelo compacto com moldura do
 *          `icon-button`. Davi, 2026-10-21: "um pouco mais de neumorfismo, está um pouco seco". A montagem antiga
 *          (um `border` de 0,7753 com as 5 sombras no mesmo elemento) tinha os defeitos da pastilha antes dos ajustes
 *          4 a 8: o Chrome arredonda o `border` para 1 px; as internas ficavam por dentro dele e na ordem do token (a
 *          branca por cima). Medido contra o render do Figma a 1× (get_screenshot do 2:1152 e do 2:1161, alinhado a
 *          1/8 de pixel pelo aro, o rótulo fora da conta), diferença média da face: com moldura 6,33 → 3,93; sem
 *          moldura 3,84 → 1,73. Na beirada da esquerda o traço branco não aparece no Figma (227): as internas ficam
 *          por cima do traço, e a preta por cima da branca (com a branca por cima, 4,52 e 2,32). Do fundo para cima:
 *            1. as 3 de fora, num elemento sem fundo do tamanho da face, sem recuo nem spread: recuado com spread,
 *               como na pastilha, o Chrome escurecia a beirada de baixo do aro (diferença 12,0 contra 3,6 ali)
 *            2. o fundo, filho dela, recuado meia largura do traço (button-face-fill-inset, raio
 *               rounded-button-face-fill), com overflow escondido: a beirada de fora é só do anel
 *            3. o traço: um anel de 0,7753 de `padding` com máscara que tira o content box e o degradê
 *            4. as 2 internas, na face inteira, num elemento recortado por um pai com overflow escondido
 *            5. o conteúdo (rótulo, spinner, ícone), posicionado para ficar por cima
 *   rótulo 2:1154  Montserrat Bold 12 (Corpo 03), na cor interaction, sombra interna 0 0,7753 0,7753 preto 30%
 *                  A sombra interna é uma camada por cima do texto (`LabelShadow`, exportado daqui e usado também pelo
 *                  `ring-button`): o mesmo texto num ::before com o filtro SVG que devolve só a sombra. Com o
 *                  `filter: url(#…)` no próprio rótulo (até o ajuste 56), o texto ia para uma textura do filtro: perdia
 *                  o antisserrilhado de subpixel e a beirada ficava borrada (Davi, 2026-10-22: "perde completamente a
 *                  qualidade, parece que fica com poucos pixels"). Assim o texto fica nítido e a sombra é a mesma conta.
 *   Parado, o CTA fica sempre na cor de interação (Davi, 2026-10-21): o aro na primária (2:1155) saiu (D18).
 * background · Botons Background 2:1147
 *   do Figma: padding 10 × 20, altura 40 (hug), Montserrat Medium 16 (Corpo 01), cor interaction (2:1147) ou primary
 *   (2:1149), pela prop `accent`, que só existe nesta variante; largura do texto
 *   peso do rótulo pela prop `weight` (só nesta variante): `medium` (o padrão, o do mestre 2:1147), `semibold` ou
 *   `bold`; só o peso muda. Nas telas do Figma o texto varia: Medium 16 (14 usos), Medium 14 (17), Medium 12 (15),
 *   SemiBold 12 (12), Bold 12 (2) e Bold 16 (3, todos o VOLTAR MAIS TARDE da Sem conexão, 307:5603, 307:5616 e
 *   307:5634: o `error-state` usa `bold`; Davi, 2026-10-21). Os tamanhos 12 e 14 ainda não têm opção (D13, conversa
 *   de tamanho de texto)
 *   da imagem da designer (não está no Figma; P6a B, Davi, 2026-10-21), valores ajustados à imagem 4.png (pílula do
 *   VOLTAR, 571 × 225, escala 40 ÷ 225, erro médio menor que 1 nível de 255, peso 5 na beirada):
 *     raio 13,84                                                                          → rounded-button-background
 *     face  degradê 169,875°, background 37,5% → o fundo 4,22% mais escuro a 100% (button-background-face-end)
 *           internas (a primeira por cima) 0,989 1,167 0,583 branco 91% · -0,156 -0,067 0,8 preto 14% ·
 *           -0,811 0,256 1,067 preto 4%                                                   → shadow-button-background-inner
 *     de fora (a primeira por cima) -3,744 -3,244 4,622 branco 57% · 1,511 1,956 3,822 preto 13% ·
 *           4 5,45 8,4 preto 20,5%                                                        → shadow-button-background
 *   Montagem, a da pastilha aprovada: as de fora num elemento sem fundo recuado 0,5 (raio 13,34) e com spread de 0,5,
 *   para o furo do box-shadow ficar embaixo da face e não vazar o fio do fundo da página; a face com o degradê e as
 *   internas por cima; o texto por cima de tudo.
 *
 * Do app (app_primary_button.dart), porque o Figma não desenha:
 *   desabilitado: aro e rótulo em `disabled`;
 *   carregando: encolhe para o quadrado da altura do botão em 350 ms (ease-in-out-cubic); o aro fica
 *   em `primary` (a laranja de cada marca, a `loadingColor` do app) com o `shadow-button-ring` (o
 *   `AppNeumorphism.elevatedCard` do app), padding 5 e raio do aro, em volta da face de 33 × 33 (Davi, 2026-10-22,
 *   ajuste 43: "no app ele tem uma borda laranja, igual aos outros componentes do button, mas laranja"; desfaz o aro
 *   transparente do ajuste 15); a cor troca na mesma transição; os 4 pontos na primária (caixa de 22) dentro da face côncava, que são o `spinner` (@cypher-ui/spinner, o fourRotatingDots
 *   exato com pontos neumórficos, D20), decorativo, porque o botão já anuncia `aria-busy`. O brilho em varredura
 *   girando em volta do aro saiu (Davi, 2026-10-21).
 *   A largura do carregando (e a volta) anima pelo Web Animations, de px a px: o CSS não transiciona de `max-content`
 *   para uma medida (só com `interpolate-size`, que nem todo navegador tem), e o `min-width` da D19 fica zerado
 *   durante a troca. Com reduzir movimento, na hora.
 *   O carregando guarda o lugar do botão; os vizinhos não andam (Davi, 2026-11-06): as margens crescem o que a
 *   largura encolhe, na mesma animação, e o botão encolhe para o mesmo lado de antes (ver `useLoadingResize`).
 *
 * Hover e apertado (D18, board da 2-V), nunca em desabilitado nem carregando; o hover só onde há mouse (o `hover:` do
 * Tailwind v4 vale com `@media (hover: hover)`, D13). Trocas em 120 ms (duration-pressed), ease-out-cubic:
 *   primary    hover: só o aro vai para a primária, sem brilho e sem pulso; o rótulo não muda (Davi, 2026-10-30,
 *              D18 em docs/DECISOES.md: o brilho pulsando da P3 B saiu).
 *              apertado (P4 A): o aro fica na primária, liso (sem a sombra de fora); a face perde as sombras de fora
 *              e mantém as internas (as de fora vão a shadow-button-face-outer-pressed); o rótulo vai para a primária.
 *              A cor do aro troca em 120 ms também ao sair do carregando e do desabilitado (antes, 350 ms).
 *   background sem hover, só o cursor (P6b A); apertado, afunda como o BackButton: as de fora zeram
 *              (shadow-button-background-pressed) e a face ganha o côncavo do app depois das internas
 *              (shadow-button-background-inner-pressed, o shadow-pressed, já no tamanho real em 40); o rótulo não muda.
 * Reduzir movimento: troca na hora; no hover, também só a cor do aro.
 *
 * Aberto (D40 B, Davi, 2026-11-09, board S-B2, https://claude.ai/artifact/K8AGzvjH2LKDXAVtu4pNVz): o botão que abre um
 * menu ou um painel e diz isso com `aria-expanded="true"` fica no apertado da D18 enquanto está aberto, nas duas
 * variantes: o CTA com o aro liso na primária, a face só com as internas e o rótulo na primária; o background afundado
 * (as de fora zeram e a face ganha o côncavo), com o rótulo como está. Sem prop nova: o próprio `aria-expanded` liga o
 * estilo (`aria-expanded:` e `group-aria-expanded/button:` do Tailwind), na mesma troca de 120 ms. Desabilitado e
 * carregando não afundam. Com `aria-expanded="false"` ou sem ele, nada muda.
 *
 * `aria-disabled` de quem chama (S-C3, 49-A do dry-core-front): vence o do componente. O clique continua chegando a
 * quem chama (o botão que diz o que falta no formulário); só `disabled` e `loading` bloqueiam o clique. O visual não
 * muda por ele.
 *
 * Cuidado (D19): o CTA tem 298 de largura, centrado; ao lado do VOLTAR, numa caixa estreita, ele não cabe. O ideal é
 * um embaixo do outro, o CTA em cima.
 *
 * No grupo (D49, o `@cypher-ui/button-group`): o par das confirmações (Botons_CTA 450:11008), em 14. O grupo avisa pelo
 * `ButtonGroupContext`, sem prop de tamanho (D13), e o botão de dentro fica assim:
 *   background  altura 37 (size-button-group-background-height), Medium 14 (Corpo 02), padding 10 × 20;
 *   primary     altura 45 (size-button-group-cta-height), rótulo Bold 14; abraça o texto (sem os 298 da D19 e sem o
 *               `mx-auto`), até 100% da caixa; carregando, o quadrado de 45.
 * O botão solto não muda, e o par do Wizard (VOLTAR 16 com o CTA 12) também não.
 * Uso:
 *   <Button loading={enviando}>AVANÇAR</Button>
 *   <Button variant="background">VOLTAR</Button>
 *   <Button variant="background" weight="bold">VOLTAR MAIS TARDE</Button>
 *   <Button variant="background" aria-expanded={aberto} aria-controls="painel" onClick={alterna}>ATRIBUIR</Button>
 */

import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cloneElement, createContext, isValidElement, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../../lib/catalog/utils';
import { Spinner } from './spinner';

type Accent = 'interaction' | 'primary';
type Weight = 'medium' | 'semibold' | 'bold';
type State = 'idle' | 'disabled' | 'loading';

// Cor do aro e sombra em 120 ms (D18); a largura do carregando (350 ms, como o AnimatedContainer do app) vai pelo
// useLoadingResize.
const PRIMARY_TRANSITION =
  '[transition:background-color_var(--cypher-duration-pressed)_var(--cypher-ease-out-cubic),box-shadow_var(--cypher-duration-pressed)_var(--cypher-ease-out-cubic)]';
const LOADING_TRANSITION =
  '[transition:background-color_var(--cypher-duration-button-loading-resize)_var(--cypher-ease-in-out-cubic),box-shadow_var(--cypher-duration-button-loading-resize)_var(--cypher-ease-in-out-cubic)]';
const PRESSED_TRANSITION = 'duration-(--cypher-duration-pressed) ease-out-cubic motion-reduce:transition-none';

// Botons Background (imagem da designer, P6a B): as de fora num elemento sem fundo, recuado 0,5 com spread de 0,5,
// para o furo do box-shadow ficar embaixo da face; a face com o degradê e as internas por cima.
const BACKGROUND_SHADOW = cn(
  'pointer-events-none absolute inset-0 m-(--cypher-size-button-background-shadow-inset) rounded-button-background-shadow shadow-button-background transition-shadow',
  PRESSED_TRANSITION,
);
const BACKGROUND_FACE = cn(
  'pointer-events-none absolute inset-0 rounded-button-background shadow-button-background-inner transition-shadow [background:linear-gradient(169.875deg,var(--cypher-color-background)_37.5%,var(--cypher-color-button-background-face-end)_100%)]',
  PRESSED_TRANSITION,
);

/**
 * Dentro do `@cypher-ui/button-group` (D49): o grupo põe `true`, e o botão fica no par das confirmações em 14 (ver o
 * cabeçalho). Uso interno do grupo; o botão solto fica como está.
 */
export const ButtonGroupContext = createContext(false);

const root = cva(
  'group/button relative z-(--cypher-z-relief) shrink-0 items-center justify-center select-none [outline:none] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-interaction',
  {
    variants: {
      variant: {
        // Largura da D19: 298 por padrão, cresce com o texto e encolhe com a caixa, sem passar dela.
        // BTN-01: não há aro, fundo, padding ou sombra decorativa fora da própria ButtonFace.
        primary: 'flex w-max max-w-full motion-reduce:transition-none',
        background: 'inline-flex max-w-full rounded-button-background',
      },
      accent: { interaction: '', primary: '' },
      weight: { medium: '', semibold: '', bold: '' },
      state: { idle: 'cursor-pointer', disabled: 'cursor-not-allowed', loading: 'cursor-progress' },
      grouped: { false: '', true: '' },
    },
    compoundVariants: [
      // Solto: 298 e centrado (D19). No grupo (D49): 45 de altura, do tamanho do texto, sem margem automática.
      { variant: 'primary', grouped: false, className: 'mx-auto h-10.75 min-w-[min(100%,var(--cypher-size-button-cta-width))]' },
      { variant: 'primary', grouped: true, className: 'h-(--cypher-size-button-group-cta-height)' },
      { variant: 'primary', state: ['idle', 'disabled'], className: PRIMARY_TRANSITION },
      { variant: 'primary', state: 'loading', className: cn('min-w-0', LOADING_TRANSITION) },
      { variant: 'primary', state: 'loading', grouped: false, className: 'w-10.75' },
      { variant: 'primary', state: 'loading', grouped: true, className: 'w-(--cypher-size-button-group-cta-height)' },
      { variant: 'primary', state: 'disabled', className: 'bg-disabled' },
      { variant: 'primary', state: 'idle', className: PRIMARY_TRANSITION },
      { variant: 'background', className: 'px-5' },
      { variant: 'background', grouped: false, className: 'h-10 text-body-1' },
      { variant: 'background', grouped: true, className: 'h-(--cypher-size-button-group-background-height) text-body-2' },
      // Só o peso do rótulo; tamanho e cor não mudam.
      { variant: 'background', weight: 'medium', className: 'font-medium' },
      { variant: 'background', weight: 'semibold', className: 'font-semibold' },
      { variant: 'background', weight: 'bold', className: 'font-bold' },
      { variant: 'background', accent: 'interaction', state: ['idle', 'loading'], className: 'text-interaction' },
      { variant: 'background', accent: 'primary', state: ['idle', 'loading'], className: 'text-primary' },
      { variant: 'background', state: 'disabled', className: 'text-disabled' },
    ],
    defaultVariants: { variant: 'primary', accent: 'interaction', weight: 'medium', state: 'idle', grouped: false },
  },
);

// Aberto (D40 B) e toggle (BTN-01): preservam o afundamento da face, sem criar aro externo.
const BUTTON_IDLE_FACE_SHADOW = 'shadow-button-face-outer-button';
const EXPANDED_FACE = 'group-aria-expanded/button:shadow-button-face-outer-pressed';
const SELECTED_FACE = 'group-data-[selected=true]/button:shadow-button-face-outer-pressed';
// BTN-01: só o Button troca a camada interna pela concavidade real; RingButton/IconButton conservam ButtonFace intacta.
const BUTTON_CONCAVE_INNER = cn(
  'group-active/button:shadow-button-face-inner-pressed',
  'group-aria-expanded/button:shadow-button-face-inner-pressed',
  'group-data-[selected=true]/button:shadow-button-face-inner-pressed',
);

// Padding do Figma (29): sem `border`, a medida vale da beirada da face.
const facePadding = { idle: 'px-7.25', disabled: 'px-7.25', loading: 'px-0' } as const;

/** O apertado da face por grupo (`group-active/<grupo>`), em classes literais para o Tailwind achar. */
const BUTTON_FACE_PRESSED = {
  button: 'group-active/button:shadow-button-face-outer-pressed',
  'ring-button': 'group-active/ring-button:shadow-button-face-outer-pressed',
  'icon-button': 'group-active/icon-button:shadow-button-face-outer-pressed',
} as const;

export type ButtonFaceProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** O grupo do botão que a usa: dá o `group-active/<grupo>` do apertado. */
  group: keyof typeof BUTTON_FACE_PRESSED;
  /** O `data-slot` da face; as camadas ganham `<slot>-shadow`, `-fill`, `-stroke` e `-inner`. */
  slot: string;
  /** Com moldura (2:1153) ou sem (2:1159): muda só as 3 sombras de fora. */
  framed?: boolean;
  /** Afunda quando o botão é apertado (as de fora zeram; as internas ficam). */
  pressable?: boolean;
  /** Classes a mais na camada das sombras de fora (por exemplo, o tempo da troca do selecionado do `ring-button`). */
  shadowClassName?: string;
  /** Classes opt-in para as sombras internas; Button usa isto para sua concavidade sem afetar os consumidores compartilhados. */
  innerClassName?: string;
  /** O conteúdo, por cima das camadas: precisa ser posicionado (`relative`, `absolute`). */
  children?: ReactNode;
};

/**
 * A face do Boton Coloridos (2:1153 com moldura, 2:1159 sem), na montagem da pastilha, medida contra o render do
 * Figma (ver o cabeçalho): as 3 de fora num elemento sem fundo, do tamanho da face; o fundo recuado meia largura do
 * traço; o anel do traço de `padding` com o degradê de 104,78°; as 2 internas por cima do traço, a preta por cima da
 * branca; o conteúdo por cima de tudo. Usada pelo CTA (`button`), pelo `ring-button` e pelo compacto com moldura do
 * `icon-button`.
 */
export function ButtonFace({ group, slot, framed = true, pressable = false, shadowClassName, innerClassName, className, children, ...props }: ButtonFaceProps) {
  return (
    <span data-slot={slot} className={cn('relative flex size-full min-w-0 items-center justify-center rounded-button-face', className)} {...props}>
      <span
        aria-hidden="true"
        data-slot={`${slot}-shadow`}
        className={cn(
          'pointer-events-none absolute inset-0 rounded-button-face transition-shadow',
          PRESSED_TRANSITION,
          framed ? 'shadow-button-face-outer' : 'shadow-button-face-frameless-outer',
          pressable && BUTTON_FACE_PRESSED[group],
          shadowClassName,
        )}
      >
        <span
          data-slot={`${slot}-fill`}
          className="absolute inset-0 m-(--cypher-size-button-face-fill-inset) overflow-hidden rounded-button-face-fill bg-background"
        />
      </span>
      <span
        aria-hidden="true"
        data-slot={`${slot}-stroke`}
        className="pointer-events-none absolute inset-0 rounded-button-face p-(--cypher-size-button-face-stroke) [background:linear-gradient(104.78deg,var(--cypher-color-white)_5.73%,var(--cypher-color-button-face-stroke-end)_100.84%)_border-box] [mask:linear-gradient(var(--cypher-color-white)_0_0)_content-box_exclude,linear-gradient(var(--cypher-color-white)_0_0)]"
      />
      {/* Recortada também por um pai com overflow: medido, a beirada fica mais perto do render (121 contra 151, Figma 99). */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-button-face">
        <span data-slot={`${slot}-inner`} className={cn('absolute inset-0 rounded-button-face shadow-button-face-inner transition-shadow', PRESSED_TRANSITION, innerClassName)} />
      </span>
      {children}
    </span>
  );
}

const label = cva(cn('min-w-0 truncate font-bold transition-colors', PRESSED_TRANSITION), {
  variants: {
    state: {
      idle: 'relative text-interaction group-active/button:text-text group-aria-expanded/button:text-text group-data-[selected=true]/button:text-text',
      disabled: 'relative text-disabled',
      loading: 'sr-only',
    },
  },
});

/** The plain text of a label (strings, numbers and the children of elements), for the shadow layer. */
function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

/**
 * The label's inner shadow (Figma INNER_SHADOW 0 0.7753 0.7753, button-label-shadow) as a layer over the text: the same
 * text in a ::before, through an SVG filter that outputs only the shadow. The text itself stays out of the filter, so
 * it keeps the browser's text rendering. Goes inside the label (which must be `relative`); the layer copies the label's
 * font, so the font size and weight go on the label, not on an element inside it.
 */
export function LabelShadow({ children }: { children: ReactNode }) {
  const id = cssId(useId());
  return (
    <>
      <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0 overflow-hidden">
        <filter id={id} colorInterpolationFilters="sRGB">
          <feOffset in="SourceAlpha" dx={0} dy={0.7753} />
          <feGaussianBlur stdDeviation={0.38765} result="blur" />
          <feComposite in="blur" in2="SourceAlpha" operator="arithmetic" k2={-1} k3={1} result="edge" />
          <feFlood style={{ floodColor: 'var(--cypher-color-button-label-shadow)' }} />
          <feComposite in2="edge" operator="in" />
        </filter>
      </svg>
      <span
        aria-hidden="true"
        data-slot="label-shadow"
        data-text={textOf(children)}
        className="pointer-events-none absolute inset-0 truncate before:content-[attr(data-text)]"
        style={{ filter: `url(#${id})` }}
      />
    </>
  );
}

/** Converte um tempo CSS (`0.35s`, `350ms`) em ms; o navegador devolve a variável como foi escrita. */
function toMs(value: string): number {
  const match = /^(-?\d*\.?\d+)(ms|s)$/i.exec(value.trim());
  if (!match) return 0;
  const amount = Number.parseFloat(match[1]);
  return match[2].toLowerCase() === 's' ? amount * 1000 : amount;
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A largura e as margens usadas (px) de um nó, e a posição dele no `offsetParent`. */
type Box = { width: number; left: number; right: number; offset: number };

function measureBox(node: HTMLElement): Box {
  const style = getComputedStyle(node);
  const px = (name: string) => Number.parseFloat(style.getPropertyValue(name)) || 0;
  return { width: node.offsetWidth, left: px('margin-left'), right: px('margin-right'), offset: node.offsetLeft };
}

const frame = (box: Box) => ({
  width: `${box.width}px`,
  minWidth: '0px',
  marginLeft: `${box.left}px`,
  marginRight: `${box.right}px`,
});

/**
 * Carregando (do app): a largura vai da atual ao quadrado de 43 em 350 ms, e volta. Anima de px a px pelo Web
 * Animations, porque a largura parada é `max-content` (D19), que o CSS não transiciona; o `min-width` fica zerado
 * durante a troca.
 *
 * O carregando guarda o lugar do botão; os vizinhos não andam (Davi, 2026-11-06). Na mesma animação, as margens
 * crescem o que a largura encolhe: largura + margens fica igual à de parado, do começo ao fim, e parado no carregando
 * (`fill: forwards`) até sair. O botão encolhe para o mesmo lado de antes: a parte de cada margem é a que o próprio
 * layout daria (com `mx-auto`, metade de cada lado, para o centro; sem margem automática, pelo lado para onde ele
 * andaria, como o fim de uma linha com `justify-end`). As margens de partida são as calculadas (`getComputedStyle`),
 * então um `mr-*` de quem chama fica. Com reduzir movimento, sem animação, mas o lugar fica reservado. Saindo no meio
 * da animação, a nova parte de onde o botão está.
 */
function useLoadingResize(active: boolean, loading: boolean) {
  const nodeRef = useRef<HTMLElement | null>(null);
  const idle = useRef<Box | null>(null);
  const previous = useRef(loading);
  const observer = useRef<ResizeObserver | null>(null);
  const running = useRef<Animation | null>(null);
  const interrupted = useRef<Box | null>(null);

  const ref = useCallback((node: HTMLElement | null) => {
    observer.current?.disconnect();
    nodeRef.current = node;
    if (!node || typeof ResizeObserver === 'undefined') return;
    observer.current = new ResizeObserver(() => {
      // Durante a volta, a largura é a da animação: a medida de parado fica a do fim (a do efeito).
      if (node.dataset.state !== 'loading' && running.current?.playState !== 'running') idle.current = measureBox(node);
    });
    observer.current.observe(node);
  }, []);

  useIsomorphicLayoutEffect(() => {
    const node = nodeRef.current;
    const was = previous.current;
    previous.current = loading;
    const from = interrupted.current;
    interrupted.current = null;
    if (!node || !active) return;
    if (!loading) idle.current = measureBox(node);
    if (was === loading || typeof node.animate !== 'function') return;
    const rest = idle.current;
    if (!rest || !rest.width) return;
    const style = getComputedStyle(node);
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduce ? 0 : toMs(style.getPropertyValue('--cypher-duration-button-loading-resize'));
    const easing = style.getPropertyValue('--cypher-ease-in-out-cubic').trim() || 'linear';
    let animation: Animation | null = null;
    if (loading) {
      const square = node.offsetHeight;
      const freed = rest.width - square;
      if (!square || freed <= 0) return;
      // Para que lado o layout empurraria o botão sem a reserva: pelas próprias margens, ou pela posição.
      const natural = measureBox(node);
      const grown = natural.left - rest.left + (natural.right - rest.right);
      const share = grown > 0.5 ? (natural.left - rest.left) / grown : Math.min(1, Math.max(0, (natural.offset - rest.offset) / freed));
      const reserved = { width: square, left: rest.left + freed * share, right: rest.right + freed * (1 - share), offset: 0 };
      animation = node.animate([frame(from ?? rest), frame(reserved)], { duration, easing, fill: 'forwards' });
    } else {
      const start = from ?? { width: node.offsetHeight, left: rest.left, right: rest.right, offset: 0 };
      if (!duration || !start.width || start.width === rest.width) return;
      animation = node.animate([frame(start), frame(rest)], { duration, easing });
    }
    running.current = animation;
    return () => {
      // Saindo do carregando (parado ou no meio) ou da volta no meio, a próxima parte de onde o botão está agora.
      if (loading || animation?.playState === 'running') interrupted.current = measureBox(node);
      animation?.cancel();
      if (running.current === animation) running.current = null;
    };
  }, [active, loading]);

  return ref;
}

const cssId = (id: string) => `dry-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

type SharedProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** Carregando (do app): bloqueia o clique e anuncia `aria-busy`. */
  loading?: boolean;
  /** Repassa o visual para o filho único (ex.: `<a>`), como no Radix Slot. */
  asChild?: boolean;
  /** Torna a seleção opcional; sem isto o Button continua momentâneo. */
  toggle?: boolean;
  /** Seleção controlada (só com `toggle`). */
  pressed?: boolean;
  /** Seleção inicial não controlada (só com `toggle`). */
  defaultPressed?: boolean;
  /** Recebe a próxima seleção quando o clique não foi cancelado. */
  onPressedChange?: (pressed: boolean) => void;
  children?: ReactNode;
};

export type ButtonProps = SharedProps &
  (
    | {
        /** `primary`: o CTA com aro (Boton Coloridos), 298 por padrão e cabendo na caixa (D19), sempre na cor de interação (D18). */
        variant?: 'primary';
        accent?: never;
        weight?: never;
      }
    | {
        /** `background`: "Botons Background" (2:1146). */
        variant: 'background';
        /** Cor do rótulo: `interaction` (2:1147, o padrão) ou `primary` (2:1149). Só existe nesta variante. */
        accent?: Accent;
        /**
         * Peso do rótulo (Montserrat; só existe nesta variante, e só o peso muda: tamanho e cor ficam).
         * `medium` é o padrão, o do mestre Botons Background 2:1147 (Medium 16). As telas do Figma variam o peso:
         * use `bold` no "VOLTAR MAIS TARDE" da tela Sem conexão (307:5603, Bold 16; o `error-state` já usa);
         * `semibold` existe nas telas em 12, tamanho que o componente ainda não tem (o botão fica em 16).
         */
        weight?: Weight;
      }
  );

export function Button({
  variant = 'primary',
  accent = 'interaction',
  weight = 'medium',
  loading = false,
  asChild = false,
  toggle = false,
  pressed,
  defaultPressed = false,
  onPressedChange,
  disabled,
  className,
  children,
  onClick,
  ref,
  ...props
}: ButtonProps) {
  const state: State = disabled ? 'disabled' : loading ? 'loading' : 'idle';
  const [innerPressed, setInnerPressed] = useState(defaultPressed);
  const selected = toggle && (pressed ?? innerPressed);
  const grouped = useContext(ButtonGroupContext);
  const resizeRef = useLoadingResize(variant === 'primary', state === 'loading');
  const mergedRef = useCallback(
    (node: HTMLButtonElement | null) => {
      resizeRef(node);
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref, resizeRef],
  );

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading || disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
    // Quem chama pode impedir a seleção, sem perder o próprio onClick.
    if (toggle && !event.defaultPrevented) {
      const next = !selected;
      if (pressed === undefined) setInnerPressed(next);
      onPressedChange?.(next);
    }
  };

  const content = (inner: ReactNode) =>
    variant === 'primary' ? (
      <>
        <ButtonFace
          group="button"
          slot="button-face"
          pressable={state === 'idle'}
          shadowClassName={state === 'idle' ? cn(BUTTON_IDLE_FACE_SHADOW, EXPANDED_FACE, SELECTED_FACE) : undefined}
          innerClassName={state === 'idle' ? BUTTON_CONCAVE_INNER : undefined}
          // A raiz continua 43/45 para a área de toque; a única face fica nos 33/35 medidos, sem aro decorativo.
          className={cn(grouped ? '!h-(--cypher-size-button-group-face-height) !w-full text-body-2' : '!h-(--cypher-size-button-face-height) !w-full text-body-3', facePadding[state])}
        >
          {loading ? <Spinner decorative data-slot="button-loading" size="md" /> : null}
          <span data-slot="button-label" className={label({ state })}>
            {inner}
            <LabelShadow>{inner}</LabelShadow>
          </span>
        </ButtonFace>
      </>
    ) : (
      <>
        <span
          aria-hidden="true"
          data-slot="button-background-shadow"
          className={cn(
            BACKGROUND_SHADOW,
            state === 'idle' && 'group-active/button:shadow-button-background-pressed group-aria-expanded/button:shadow-button-background-pressed',
          )}
        />
        <span
          aria-hidden="true"
          data-slot="button-background-face"
          className={cn(
            BACKGROUND_FACE,
            state === 'idle' && 'group-active/button:shadow-button-background-inner-pressed group-aria-expanded/button:shadow-button-background-inner-pressed',
          )}
        />
        <span data-slot="button-label" className="relative min-w-0 truncate">
          {inner}
        </span>
      </>
    );

  // O `aria-disabled` de quem chama vence (49-A do dry-core-front): o botão que avisa o que falta fica clicável e
  // anuncia "indisponível"; o visual de quem chama fica com quem chama.
  const callerDisabled = props['aria-disabled'];
  const shared = {
    ...props,
    'aria-busy': loading || undefined,
    'aria-disabled': callerDisabled ?? (loading || (asChild && disabled) || undefined),
    'aria-pressed': toggle ? selected : undefined,
    'data-selected': toggle ? selected : undefined,
    'data-variant': variant,
    'data-state': state,
    className: cn(root({ variant, accent: variant === 'background' ? accent : 'interaction', weight: variant === 'background' ? weight : 'medium', state, grouped }), className),
    onClick: handleClick,
    ref: mergedRef,
  };

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ children?: ReactNode }>;
    return <Slot {...shared}>{cloneElement(child, undefined, content(child.props.children))}</Slot>;
  }

  return (
    <button type="button" disabled={disabled} {...shared}>
      {content(children)}
    </button>
  );
}
