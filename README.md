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

O último comando precisa do servidor acima e do Chromium do Playwright. Testa desktop, tablet e celular de 390 × 844 com eventos de toque emulados, navegação por teclado, mapa, trocas, totais e persistência. Capturas locais em `evidence/rei/`. Para publicação na raiz do domínio, use apenas o conteúdo de `dist/` gerado pelo build, incluindo as licenças.

## Roteiro

1. Selecione 11 ou 12 de dezembro de 2026, às 19h30. Escolha Frente (R$ 9), Fundo (R$ 7) ou Mezanino (R$ 5).
2. Em **Escolher assentos**, abra um setor em destaque na planta ou pelos atalhos. O Mezanino tem planta própria. Use os controles de zoom e arraste para explorar. A fila 1 fica junto ao palco.
3. Marque ou desmarque cadeiras. Volte à planta para incluir outro setor da mesma categoria. Trocar a sessão ou a categoria ou sair do mapa pede autorização para descartar a seleção.
4. Confira os lugares e o total. Continue para a confirmação demonstrativa. Recarregue, edite a seleção ou use **Começar novamente** para limpar os dados do aplicativo.

A seleção não vazia, em edição ou confirmada, fica no `localStorage` deste navegador. O aplicativo valida versão, sessão, categoria e identificadores sem duplicidade, recalculando preços pelo catálogo local. Ignora dados antigos ou inválidos. Se o armazenamento estiver bloqueado, funciona em memória.

## Referências e créditos

- [Evento IPALPHA](https://www.ipalpha.com.br/events/musical-o-rei-do-meu-nariz). Quatro fotografias: [Ipalpha Fotos · O Rei do Meu Nariz (2026)](https://www.flickr.com/photos/ipalpha/albums/72177720337411158), usadas com autorização para esta demonstração.
- [Auditório · Bianca Campagnucci Arquitetura](https://campagnucci.com/AUDITORIO-IGREJA-TAMBORE). Planta esquemática, sem escala ou lotação oficial. Quantidades estimadas nos setores A–D, G e K.
- Componentes do catálogo local e Montserrat. Estrutura e estilos das cadeiras adaptados de [gcedo/react-seatmap](https://github.com/gcedo/react-seatmap); licença MIT em `public/licenses/react-seatmap.txt`.
