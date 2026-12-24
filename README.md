# O Rei do Meu Nariz · IPALPHA Tamboré

Demonstração de escolha de lugares para o musical. Datas, horários e valores são ilustrativos. **Não há venda, pagamento, emissão de ingresso ou reserva real.** A aplicação é estática, sem backend ou controle de disponibilidade entre visitantes.

## Executar

Com Node.js 24 e npm:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5178 --strictPort
```

Abra <http://127.0.0.1:5178/>. Em outro terminal, na mesma pasta:

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
```

O último comando precisa do servidor acima e do Chromium do Playwright. Testa desktop, tablet e celular de 390 × 844 com eventos de toque emulados, navegação por teclado, mapa, trocas, totais e persistência. Usa WebGL2 via SwiftShader, provoca perda de contexto e verifica a nova tentativa sem perder a seleção. Capturas locais em `evidence/misto/final/`. Para publicação na raiz do domínio, use apenas o conteúdo de `dist/` gerado pelo build, incluindo as licenças.

## Roteiro

1. Clique em qualquer parte do cartão de 11 ou 12 de dezembro de 2026. Confira o check e a sessão às 19h30 antes de clicar em **Escolher lugares**. O dia fica fixo no mapa e no resumo. Para mudar, use **Voltar ao evento**.
2. Selecione um setor diretamente no mapa, pela letra, pelas cadeiras ou pelo espaço entre fileiras. Corredores não abrem setores. O primeiro clique ou toque apenas aproxima o setor. Só então marque ou desmarque lugares. Os ocupados têm símbolo de bloqueio e não podem ser escolhidos. Use **Voltar aos setores** para explorar outros lugares.
3. Em **Explore o espaço**, Frente e Fundo são atalhos de câmera: ambos mantêm todo o térreo acessível. Mezanino mostra apenas o andar superior. Os atalhos preservam a seleção. O preço depende do setor do lugar, não do atalho: uma cadeira na Frente (R$ 9), uma no Fundo (R$ 7) e uma no Mezanino (R$ 5) somam **R$ 21** na mesma sessão. **Voltar ao evento** pede confirmação antes de abandonar uma seleção não vazia.
4. Arraste para mover, use +/−, roda ou pinça para zoom e **Tela cheia** para ampliar a vista. Pelo teclado, use Tab até a letra e Enter para entrar. As setas horizontais percorrem os lugares, as verticais mudam de fila e Home/End levam aos extremos. Enter ou Espaço alterna a marcação. Com foco no próprio mapa, as setas movem a câmera. O mapa é exclusivamente 3D e requer WebGL2. Se falhar, verifique o suporte do navegador e use **Tentar novamente**.
5. Confira os grupos por andar e categoria, remova lugares individualmente e revise o total (no celular, **Revisar seleção**). Após confirmar, **Editar seleção** permite substituir a própria compra na mesma sessão. **Começar novamente** inicia outra seleção sem apagar as compras anteriores. Para apagá-las, use **Reiniciar dados da demonstração** e confirme.

O modelo Tamboré V6 tem 348 lugares na Frente, 561 no Fundo e 120 no Mezanino: 1.026 poltronas, incluindo quatro amplas (F-109, G-101, H-108, I-101), mais três espaços para cadeirantes (I-907 a I-909). Não é uma declaração de lotação oficial. O mapa usa as posições do manifesto. Veja [conversão e contrato dos ativos](scripts/templo/README.md). Após alterar o manifesto, reinicie o Vite e refaça o build para atualizar também o catálogo local de validação.

A ocupação simulada é estável por sessão e permanece após o reset. Cada compra confirmada acrescenta lugares ocupados apenas naquele dia e navegador. Não há sincronização em tempo real nem garantia de concorrência entre abas. A seleção não vazia, em edição ou confirmada, e as compras ficam no `localStorage` deste navegador. Ao recarregar, o aplicativo restaura o rascunho ou o recibo, inclusive registros válidos de categoria única da V6. Valida sessão, atalho e identificadores sem duplicidade, recalcula preços pelo catálogo local e ignora registros incompatíveis ou inválidos. Se o armazenamento estiver bloqueado, funciona em memória.

## Vista do lugar

No resumo, cada lugar com renders mostra uma miniatura e **Ver do seu lugar**: um voo planado até a poltrona, seguido da vista em 360° (arraste, setas, +/− ou roda para zoom; **Voltar ao palco** recentraliza). Os renders são Cycles de `Tambore - V9.blend`, cena 04 · Musical. Ficam fora do repositório e da imagem, servidos em `/tambore/` por um volume no servidor. `/tambore/lugares.json` lista os lugares que já têm prévia, voo e 360°; os demais não mostram a opção. O 360° e o voo começam a baixar quando o lugar é marcado, um lugar por vez, e o download para se ele for desmarcado; com economia de dados ativa no navegador, só baixam ao abrir a vista. Para gerar a pasta a partir dos renders (precisa de `cwebp`, `ffmpeg` e `magick`):

```sh
scripts/vista/publicar.sh <pasta com cube/ e gl/glide/> public/tambore
```

Em desenvolvimento, o Vite serve `public/tambore/` (ignorada pelo git).

## Referências e créditos

- [Evento IPALPHA](https://www.ipalpha.com.br/events/musical-o-rei-do-meu-nariz). Quatro fotografias: [Ipalpha Fotos · O Rei do Meu Nariz (2026)](https://www.flickr.com/photos/ipalpha/albums/72177720337411158), usadas com autorização para esta demonstração.
- [Auditório · Bianca Campagnucci Arquitetura](https://campagnucci.com/AUDITORIO-IGREJA-TAMBORE). Referência arquitetônica. O mapa usa os dados do V6 fornecido para a demonstração.
- Componentes do catálogo local e Montserrat. Estrutura e estilos das cadeiras adaptados de [gcedo/react-seatmap](https://github.com/gcedo/react-seatmap); licença MIT em `public/licenses/react-seatmap.txt`.
