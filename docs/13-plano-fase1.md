# Plano — Fase 1 do Jarmo/Jazir (motor + scaffold jogável em PC e celular)

## Context

A pesquisa e as decisões estão fechadas em `docs/` (geometria em `docs/data/board-edges.json`, presets em `docs/04` e `docs/05`, arquitetura em `docs/09`, passos em `docs/11`, regras do projeto em `docs/12`). Nenhum código existe e o diretório ainda não é git. Este plano começa a fase 1: motor puro com testes e um visual básico que funcione em PC **e celular** desde o primeiro commit jogável. O trabalho é executado por workers Haiku e coordenado por esta sessão (Opus, esforço medium), com commits lógicos e o grafo do graphify atualizado a cada commit.

Ambiente conferido: Node 25.8, npm 11.11, git 2.45, `graphify` instalado, `../dog_chair/app/src/i18n.ts` existe.

## Decisões novas (2026-11-27, desta conversa)

| # | Decisão |
|---|---|
| 11 | Jazir OCA: peças "vivas" fora do tabuleiro **não contam para nada** (nem fim, nem pontos). |
| 12 | Jogador **sem lance legal** (Jazir): a partida **termina** e conta pontos. O caso é **registrado** (motivo `no-moves` no resultado + estado serializado no `console.warn` e no histórico) para entender quando acontece. Exemplo plausível: peças que não recuam, bloqueadas por aliadas à frente, sem casa livre na fileira inicial para reintroduzir. |
| — | Gerente = esta sessão. **Validação do usuário só no fim** (após C12). Os marcos ★ viram autoverificação do gerente (navegador em desktop e mobile), sem pausa. |

Registrar 11 e 12 em `docs/99-lacunas-e-duvidas.md` no commit em que forem implementadas.

## Workflow (gerente Opus + workers Haiku)

1. **Início:** ajustar o esforço desta sessão para `medium` (`set_session_effort`).
2. **Por commit:** o gerente escreve um brief curto e fechado para **1 worker Haiku** (`Agent`, `model: "haiku"`, `subagent_type: "general-purpose"`): arquivos a criar/editar, assinatura das funções, testes que devem passar, "não comite, não mexa em outros arquivos, use os padrões karpathy-guidelines/ponytail".
3. **Paralelo** só quando os arquivos não se cruzam (ex.: `i18n.ts` e `board.ts`). Sem worktrees (repo novo, um commit por vez).
4. **Revisão do gerente:** ler o diff, rodar `npm test` e `npm run build`; se falhar, devolver ao mesmo worker (`SendMessage`) com o erro exato. No máximo 2 rodadas; depois o gerente corrige.
5. **Commit** pelo gerente (pt-BR, com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`). O hook `post-commit` do graphify atualiza o AST; depois o gerente roda `/graphify . --update` com subagentes Haiku (extração semântica), conforme `CLAUDE.md`.
6. **Marcos ★:** o gerente verifica sozinho no painel de navegador (desktop e mobile) e segue sem pausar. Só para antes se algo bloquear (regra ambígua, falha que 2 rodadas não resolvem). **Validação do usuário: uma vez, no fim (C12).**

## Requisitos de "funciona no celular desde o início"

- `<meta name="viewport" content="width=device-width, initial-scale=1">`.
- Tabuleiro em SVG com `viewBox` e `width: 100%`, `max-height` limitado pela altura da tela; sem tamanhos fixos em px.
- Layout CSS grid: 1 coluna (tabuleiro em cima, painel embaixo) em telas estreitas; 2 colunas a partir de ~768px.
- Interação por **toque/clique** (toca a peça, toca o destino); nada depende de hover ou arrastar. Área de toque de cada casa ≥ 44px (círculo invisível maior que o desenho).
- Conferência em cada checkpoint com o painel de navegador em preset `mobile` (375×812) e `desktop`.

## Commits (ordem)

| # | Commit | Arquivos principais | Pronto quando |
|---|---|---|---|
| C0 | `chore: inicia repo com a wiki` | `git init`, `.gitignore` (`node_modules`, `dist`, `graphify-out`), `docs/`, `CLAUDE.md` | commit feito; `graphify hook install`; `/graphify .` com Haiku gera `graphify-out/` |
| C1 | `chore: scaffold Vite + TS + Vitest` | `package.json`, `vite.config.ts` (entradas `index.html`, `play.html`; `base` configurável), `tsconfig.json` | `npm run dev`, `npm test`, `npm run build` rodam |
| C2 | `feat(i18n): tr() só PT-BR` | `src/i18n.ts`, `src/i18n.test.ts` (forma `tr('pt','en',vars?)` copiada de `../dog_chair/app/src/i18n.ts`, sem catálogos) | teste passa |
| C3 | `feat(engine): tabuleiro` | `src/engine/board.json` (cópia de `docs/data/board-edges.json`), `src/engine/board.ts` (`adj`, `rowOf`, `homeRow(side)`, `campRow(side)`, arestas Jasir por flag), `board.test.ts` | 37 arestas; simetria 30/37 e 26/37; aresta `21`—`22` só com flag |
| C4 | `feat(engine): estado, lances e captura` | `state.ts`, `moves.ts` (`legalMoves`, `applyMove`, `undo`), `rng.ts` (semente), estado serializável (JSON) | testes: aliado bloqueia, captura opcional, peça no campo fica parada e é capturável |
| C5 ★ | `feat(ui): scaffold jogável e responsivo` | `play.html`, `src/ui/boardView.ts`, `src/ui/panel.ts` (turno, histórico, desfazer, reiniciar), `index.html` simples com link | **Checkpoint 1:** partida hot-seat (movimento + captura) no PC e no celular |
| C6 | `feat(rules): RuleConfig, promoção e reposição` | `src/engine/rules.ts` (flags do `docs/04`), presets `jarmo-oca` e `jarmo-brainking`; direito guardado; reposição espera sem gastar turno | testes por preset |
| C7 | `feat(rules): repetição, fim e pontos` | `score.ts`; repetição `block-after` n=2 (padrão) e n=4; `ends-game`; fim; 2/1; empate | testes de final com pontos calculados à mão |
| C8 ★ | `feat(rules): presets HH, BEAD, LUDOS + seletor` | presets `jarmo-hidden`, `jarmo-bead`, `jarmo-ludos` (`guard-outside-camp`, `loserMayEnd`); UI: seletor de preset + `custom` com checkboxes + resumo das regras ativas | **Checkpoint 2:** todos os presets Jarmo jogáveis |
| C9 | `feat(jazir): movimento e proteção` | flag `movement: forward-or-side` (não diminui a fileira do ponto de vista do jogador; diagonais que avançam valem), `jasirEdges`, `homeRowProtected` com exceção "sem outro lance" | testes de movimento por lado |
| C10 ★ | `feat(jazir): captura, reintrodução, fim` | comum morre; promovida vira `alive-off`; reintroduzir gasta o turno; decisões 11 e 12 (fim `no-moves` registrado); presets `jasir-oca`, `jasir-hidden`, `jasyr-ludos`; UI: área de vivas fora + botão reintroduzir; atualizar `docs/99` | **Checkpoint 3:** presets Jazir jogáveis |
| C11 | `feat: série de partidas` | `series.ts` (sorteio no 1º jogo, alterna quem começa, troca de lado, soma pontos); placar na UI; opção "girar tabuleiro" (padrão desligada) | testes de série |
| C12 ★ | `test: partidas aleatórias headless` | teste de propriedade em Node com RNG por semente (≤5 peças por lado, sem aliada sobreposta, toda partida termina ou é limitada) para cada preset | **Checkpoint 4:** checklist de validação do `docs/10` (etapa 9) |

Todo texto visível passa por `tr()`. Textos do motor são chaves (ex.: `illegal.ally-occupied`, `end.no-moves`), traduzidas na UI.

## Fora deste plano

Fase 2 (tema épico, home completa, idiomas, GitHub Pages) e fase 3 (bots). Nada é publicado.

## Verificação

- Por commit: `npm test` e `npm run build` sem erro; `graphify-out/` atualizado.
- Por marco ★: `npm run dev`, abrir `play.html` no painel de navegador em `desktop` e `mobile`, jogar uma partida, conferir console sem erros (autoverificação, sem pausa).
- C12: suíte de partidas aleatórias passa para todos os presets; então entrego ao usuário o checklist do `docs/10` + screenshots desktop/mobile para a validação única.
