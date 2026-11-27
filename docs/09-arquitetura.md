# 09 Arquitetura (plano técnico)

[← índice](index.md) · Regras: [04](04-variacoes.md) · [05](05-jasir-jazir.md) · Tabuleiro: [06](06-tabuleiro.md)

> Plano aprovado em 2026-11-27. **Nada foi implementado.** Stack: **Vite + TypeScript** (template `vanilla-ts`), sem framework de UI, SVG para o tabuleiro, **Vitest** para testes.

> **Atualização (2026-11-27):** ordem das fases (motor → visual → bots), i18n no modelo do `dog_chair` e página de bots: ver [12](12-regras-do-projeto.md). Acrescentar à estrutura abaixo: `src/i18n.ts` + `src/locales/`, `scripts/i18n-chaves.mjs`, `bots.html` e `src/bots/` (fase 3); o motor deve ser **headless**, com **RNG de semente injetável** e **estado serializável**.

## Princípio

O **motor de regras é puro** (sem DOM, sem aleatoriedade, estado imutável ou com `apply`/`undo`) para que a fase 2 (bots) o reutilize sem mexer.

## Estrutura de pastas sugerida

```
jarmo/
  docs/                 (esta wiki)
  index.html            home: guia + história + versões
  play.html             jogo
  dev-board.html        editor/validador de arestas (só dev)
  src/
    engine/
      board.ts          carrega board.json; adjacência; fileiras; casas do Jasir
      board.json        nodes, edges, jasirEdges  (gerado; ver 06)
      rules.ts          tipo RuleConfig + presets (jarmo-oca, ...)
      state.ts          GameState, Piece, histórico
      moves.ts          legalMoves(state), applyMove(state,m), undo
      score.ts          pontuação, fim, desempate
      series.ts         partidas em série, troca de lado
    ui/
      boardView.ts      SVG do tabuleiro, peças, destaques
      panel.ts          painel lateral, histórico, placar
      home.ts
    main.ts
  tests/                Vitest
```

## Modelo de dados

```ts
type Side = 'top' | 'bottom';
type Piece = { id: string; owner: Side; promoted: boolean; at: NodeId | null; // null = fora (capturada viva / reserva)
               status: 'board' | 'dead' | 'alive-off' | 'stuck-in-camp' };
type GameState = { pieces: Piece[]; turn: Side; repetition: RepetitionLog; history: Move[]; rules: RuleConfig; over?: Result };
type Move = { kind:'step', pieceId, to } | { kind:'reenter', pieceId, to } // Jasir: reentrada custa o turno
```

## RuleConfig (flags das variações)

Ver a lista completa em [04 — Flags sugeridas](04-variacoes.md#flags-sugeridas-para-o-motor-ver-09). Resumo: `promotionMode`, `reentry`, `reentryTiming`, `reentryDemotes`, `campPiecesCapturable`, `homeRowProtected` (Jasir OCA, com exceção "só se o oponente não tem outro lance"), `movement` (`any` | `forward-or-side` | `forward-or-side-unless-marked`), `jasirLine` (liga o par central), `repetition`, `endCondition[]`, `loserMayEnd`, `scoring`, `tiebreak`, `seriesGames`.

Presets: `jarmo-oca`, `jarmo-brainking`, `jarmo-hidden`, `jarmo-bead`, `jarmo-ludos`, `jasir-oca`, `jasir-hidden`, `jasyr-ludos` e `custom`. Preencher cada preset **estritamente da tabela [04](04-variacoes.md)/[05](05-jasir-jazir.md)**. Onde a fonte é omissa, usar o valor do OCA e anotar em [99](99-lacunas-e-duvidas.md).

## Regras de implementação sensíveis

- **"Frente" no Jasir:** definir por fileira: o movimento só pode **aumentar** a fileira (em direção ao campo inimigo) ou manter; nunca diminuir. Considerar a perspectiva de cada jogador (para `top`, "frente" é o sentido oposto).
- **Linha pontilhada** só existe quando a flag `jasirLine` está ligada (arestas extras em `board.json`).
- **Campo inimigo:** peça que chega fica `stuck-in-camp`; no Jarmo ainda pode ser capturada.
- **Repetição:** registrar por peça os últimos movimentos; flags para `block-after` (n=2 ou 4) e `ends-game`.
- **Reentrada:** casa livre na 1ª fileira própria; se não há casa, aguardar (`deferred`) conforme preset.
- **Fim da partida:** combinação das condições; no LUDOS **o perdedor pode encerrar** (ação extra na UI).
- **Sem lances legais:** definir no preset (HH = fim; Jasir OCA = a 1ª fileira fica capturável).
- **Série:** `series.ts` alterna lados a cada partida e soma pontos; o tabuleiro físico é o mesmo, **muda quem joga de cima/de baixo**.

## UI

- `play.html`: escolher **preset**, lado inicial, nº de partidas; modo **personalizado** com checkboxes de cada flag.
- SVG: casas, arestas, peças; clique em peça → mostra destinos legais → clique no destino.
- Painel: turno, pontos ao vivo, peças vivas/capturadas, histórico, **desfazer**, reiniciar, regras ativas (resumo).
- Texto das regras no jogo vem dos mesmos dados dos presets (uma fonte).

## Testes (Vitest)

- Adjacência bate com `board.json`.
- Cada preset: lance legal, captura, promoção/marcação, reentrada, repetição, fim, pontuação, empate.
- Jasir OCA: sem recuo, linha pontilhada, 1ª fileira protegida, reentrada gastando turno, peça comum morre, promovida volta "viva".
- Propriedade: partidas aleatórias contra o motor não quebram invariantes (ex.: ≤5 peças por lado; nenhuma peça em casa ocupada por aliada).

## Build e deploy

`vite build` gera site estático (`dist/`). Hospedagem **a decidir** (GitHub Pages, Netlify, Cloudflare Pages). Não publicar sem confirmar.

Próximo: [10 Roadmap](10-roadmap.md).
