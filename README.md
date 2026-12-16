# Igreja Seat Picker

Demonstração local de evento fictício: escolha cadeiras no Térreo ou Superior (Mezanino), revise e confirme uma seleção local. Os dados das seções A–D e G são provisórios; a seção K é uma aproximação aprovada. Não há backend, login, compra, pagamento, check-in, wallet ou reserva real.

## Comandos

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 5178
npm test
npm run build
npm run e2e
```

Abra `http://127.0.0.1:5178`. A confirmação persiste somente em `localStorage` na chave deste app, valida JSON e volta à seleção vazia se o storage estiver indisponível ou inválido.

`npm run e2e` exige o servidor acima na porta 5178 e grava logs e capturas em `evidence/`. O cenário cobre seleção no Térreo/Superior, remoção, confirmação, reload, reset, bloqueio de confirmação vazia, teclado e viewport mobile real de 390×844 com toque. Ele exige `window.innerWidth === 390`, `document.documentElement.clientWidth === 390`, ausência de overflow da página e PNGs com escala de dispositivo 1; rolagem horizontal permanece limitada aos contêineres do mapa.

## Componentes e proveniência

Os tokens locais vêm de `D:/WorkSpace/Design System/dry-components-design/dry-components-design/dist/tokens/cypher.css` e `tailwind.css`; o `Button` é o componente real copiado do catálogo local. O CSS/markup estrutural de cadeiras (`.Seat`, `.Row`) foi adaptado de [gcedo/react-seatmap](https://github.com/gcedo/react-seatmap), sob MIT integral em `public/licenses/react-seatmap.txt`. O upstream não fornece assets de cadeira, portanto nenhum SVG foi inventado.
