# 14 Estado da fase 2 (handoff, 2026-11-28)

[← índice](index.md) · Plano: [11](11-plano-de-execucao.md) · Roadmap: [10](10-roadmap.md) · Design: [DESIGN.md](../DESIGN.md)

**Comece por aqui para retomar as melhorias.** A fase 2 (visual) está em andamento e publicada em https://augustobosa.github.io/jarmo/ (cada push na `main` publica). O usuário ainda não aprovou o visual como final. Os bots (fase 3) só começam depois disso.

## O que está pronto

| Área | Estado | Onde |
|---|---|---|
| App em tela cheia "Dentro da ger" | rotas `#/`, `#/regras`, `#/config`, `#/novo`, `#/jogo` | `src/main.ts`, `src/ui/*` |
| Tabuleiro SVG da Mitra | peças persistentes, deslizam ao mover, gira para quem joga (opção) | `src/ui/board.ts` |
| Arrastar e soltar | a peça "levanta" (sobe, cresce, sombra se afasta); solta num destino = lance; fora = volta; tocar continua funcionando | `dragAndTap()` em `src/ui/board.ts`, estilos `.piece.lifted` |
| Layout desktop | toda tela usa a largura toda e cabe sem rolar em 1024×768, 1280×720, 1366×768, 1440×900, 1910×949, 2560×1440 | `src/styles.css` (breakpoints de altura 820px e 760px) |
| Layout celular (≤ 860px) | viga em uma linha; na partida: jogador de cima, tabuleiro, jogador de baixo, barra de ações, lances; botão Começar fixo no rodapé | bloco `@media (max-width: 860px)` |
| Sons | sintetizados (Web Audio), tom grave e volume baixo; opção "Sons das peças" em Configurações | `src/ui/sound.ts` |
| Série, placar 1/½, relógio, desistir | prontos (fase 1 + D1–D3) | `src/engine/series.ts`, `src/clock.ts` |

### Sons (lista fechada: **não adicionar novos**, pedido do usuário)

| Situação | Nome em `SOUNDS` |
|---|---|
| pegar a peça (toque ou arrasto) | `select` |
| soltar fora, a peça volta | `back` |
| lance / captura | `move` / `capture` |
| repor / não repor | `reenter` / `skip` |
| promoção | `promote` |
| desfazer | `undo` |
| começo de cada partida | `start` |
| fim com vencedor / empate / fim da série | `end` / `draw` / `series` |
| relógio nos últimos 10 s / 5 s | `tick` / `tickFinal` |

`play(...nomes)` toca em sequência; quem chama confere `settings.sound`. Ajustar timbre ou volume só se o usuário pedir.

## Não verificado

- Arrastar com o dedo num celular de verdade (só testado com mouse).
- Sons de repor, não repor e empate no navegador (só revisão de código). Nenhum som foi ouvido por pessoa até agora, exceto os ajustes de tom aprovados ("ficou bom").

## Como testar

1. `npx vite --port 5173`
2. Scripts `playwright-cli run-code --filename <script>` medem `document.documentElement.scrollHeight` nos 6 tamanhos de desktop e salvam capturas em `.impeccable/review/` (no `.gitignore`). Contar sons: envolver `AudioContext.prototype.createOscillator` num contador antes da ação.
3. `npm test` (63 testes) e `npm run build` antes de cada commit.

## Cuidados

- Deploy do Pages às vezes falha com "No artifacts named github-pages" (erro do GitHub). Rodar de novo o **workflow inteiro** (`gh run rerun <id>`), não só o job que falhou.
- Antes de dar push, `git fetch`: houve commits de README feitos fora da sessão.
- Material de terceiros (`docs/ref/`, PDF da Ludosofia, imagens do ocastudios, `ludosofia-raw.json`, `docs/img/board.png`) fica só local.
- Todo texto visível passa por `tr()`.

## Próximo passo

O usuário vai pedir melhorias. Depois que ele aprovar o visual: expandir idiomas ([12](12-regras-do-projeto.md)) e começar os bots ([10](10-roadmap.md#fase-3--bots-só-após-o-visual-finalizado)).
