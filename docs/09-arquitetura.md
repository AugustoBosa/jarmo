# 09 Arquitetura

[← índice](index.md) · Presets: [04](04-variacoes.md) · Tabuleiro: [06](06-tabuleiro.md) · Regras do projeto: [11](11-regras-do-projeto.md)

Vite + TypeScript, sem framework de UI, SVG para o tabuleiro, Vitest para testes. Uma página (`index.html`) com rotas por hash. Deploy no GitHub Pages por `.github/workflows/pages.yml`.

## Princípio

O **motor é puro**: sem DOM, determinístico (RNG com semente), estado serializável e imutável. Os bots (fase 3) vão usar o mesmo motor em Node ou num Web Worker.

## Pastas

| Caminho | O que faz |
|---|---|
| `src/engine/board.json`, `board.ts` | casas, ligações, `neighbors`, fileiras, `forwardDelta` |
| `src/engine/rules.ts` | `RuleConfig`, `PRESETS`, `DEFAULT_PRESETS` |
| `src/engine/game.ts` | `newGame`, `legalMoves`, `applyMove`, `score`, `timeout`, resultado |
| `src/engine/series.ts` | série equilibrada, placar 1/½, desempate |
| `src/engine/notation.ts` | `square`, `moveText`, `moveRows`, `resultText` |
| `src/engine/rng.ts` | RNG com semente |
| `src/clock.ts` | relógio com incremento |
| `src/match.ts` | a série em andamento (estado da sessão) |
| `src/settings.ts` | preferências do aparelho (`localStorage`): tema, animações, destinos, girar, som, idioma |
| `src/i18n.ts` | `tr('pt', 'en')`, `pickLang` |
| `src/main.ts` | rotas `#/`, `#/novo`, `#/jogo`, `#/regras`, `#/config` e a viga |
| `src/ui/board.ts` | tabuleiro SVG, peças que deslizam, arrastar e tocar, teclado |
| `src/ui/game.ts` | tela da partida: jogadores, relógio, ações, lances |
| `src/ui/setup.ts` | nova série: regra, jogadores, partidas, quem começa, relógio |
| `src/ui/home.ts`, `rules.ts`, `config.ts` | início, regras (abas), configurações (com prévia) |
| `src/ui/sound.ts` | sons sintetizados |
| `src/styles.css` | todos os estilos e tokens de cor |

## Fluxo de um lance

1. Toque, arrasto ou Enter numa casa chama `onNode(casa)` em `src/ui/game.ts`.
2. `onNode` procura o lance em `legalMoves(state)`: reposição, passo da peça escolhida ou escolha de peça.
3. `applyMove` devolve o novo estado; a tela redesenha com `board.update(state, ui)`.
4. Se `state.result` existe, a série registra o resultado (`recordResult`).

## Testes (`npm test`)

`board.test.ts` (37 ligações, assimetria), `game.test.ts` (cada preset: lance, captura, promoção, reposição, repetição, fim, pontos; partidas aleatórias sem quebrar invariantes), `series.test.ts`, `notation.test.ts`, `clock.test.ts`, `i18n.test.ts`.

Próximo: [10 Roadmap](10-roadmap.md).
