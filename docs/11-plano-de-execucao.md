# 11 Plano de execução (handoff para a próxima sessão)

[← índice](index.md) · Arquitetura: [09](09-arquitetura.md) · Roadmap: [10](10-roadmap.md) · Decisões: [99](99-lacunas-e-duvidas.md)

> **Atualização 2026-11-28:** fase 2 (visual) em andamento e publicada; o estado atual e o handoff estão em [14](14-estado-fase2.md).
>
> **Atualização 2026-11-27 (noite):** fase 1 implementada (motor em `src/engine/`, UI mínima em `play.html`); ver [13](13-plano-fase1.md). Aguarda a validação do usuário.
>
> Estado em 2026-11-27: **pesquisa e decisões fechadas; nenhum código criado.** Esta página é o ponto de partida. Leia nesta ordem: [index](index.md) → [04](04-variacoes.md) → [05](05-jasir-jazir.md) → [06](06-tabuleiro.md) → [99](99-lacunas-e-duvidas.md) → esta.

## Já pronto (não refazer)

- Geometria: [data/board-edges.json](data/board-edges.json), 37 arestas + `jasirEdges` `[[2,1],[2,2]]`. **Definitiva** (usuário confirmou: mesmo tabuleiro nas duas variantes).
- Regras de todas as fontes, tabeladas: [04](04-variacoes.md), [05](05-jasir-jazir.md).
- PDF da Ludosofia e scripts de extração em `ref/` e `data/`.

## Decisões fechadas (resumo)

| Tema | Decisão |
|---|---|
| Stack | Vite + TypeScript (`vanilla-ts`), Vitest, SVG, sem framework de UI |
| Escopo | Fase 1: humanos (hot-seat); bots só depois de validação completa |
| Regras | **Todas as versões** como presets + modo `custom`; usuário compara jogando |
| Tabuleiro | Mesmo nos dois jogos; Jazir só muda **movimento** (+ aresta `21`—`22`, + regras do Jasir em [05](05-jasir-jazir.md)) |
| Promovida sem capturada | Direito **fica guardado** (repõe quando uma peça for capturada, se a promovida ainda estiver no campo) |
| Sem casa livre p/ repor | **Espera**, sem gastar turno |
| Repetição padrão | **Bloqueia na 3ª vez seguida** (>2x); 4 turnos (OCA) e "encerra jogo" (LUDOS) ficam nos presets deles |
| Jasir OCA, 1ª fileira | **Fileira inicial própria** protegida (exceto se o oponente não tem outro lance); campo inimigo capturável |
| Série | Alterna sempre quem começa; 1º jogo por sorteio; troca de lado a cada partida |
| Girar tabuleiro | Opção no painel, padrão desligada |
| Tema | Estepe mongol, épico ([08](08-design-visual.md)) |
| Deploy | GitHub Pages (não publicar sem o usuário pedir) |
| Idioma | pt-BR; "Jazir (Jasir)" |

## Regras do projeto adicionadas depois (2026-11-27) — ver [12](12-regras-do-projeto.md)

- **Fases:** motor/funcionalidade (UI só scaffold) → confirmação do usuário → visual → bots. **Os passos 6 e 7 abaixo (UI do jogo completa, home épica) são fase 2**; na fase 1 faça só UI mínima e home simples.
- **Tema "épico"** e **GitHub Pages**: fase 2.
- **i18n:** `tr()` desde o início, só PT-BR exibido; modelo em `../dog_chair/app/src/i18n.ts`. Textos do motor = chaves/dados.
- **graphify:** `git init` + `graphify hook install` + Haiku a cada commit; `graphify-out/` no `.gitignore`.
- **Bots:** parte do repo, página dedicada (fase 3). Motor headless, determinístico (RNG com semente), estado serializável.

## Presets: valores iniciais (RuleConfig)

Fonte de cada coluna: [04](04-variacoes.md). As decisões acima valem como **padrão** onde a fonte é omissa.

| Flag | jarmo-oca | jarmo-brainking | jasir-oca |
|---|---|---|---|
| movement | any | any | forward-or-side (nunca diminui a fileira "do jogador") |
| extraEdges | — | — | `jasirEdges` |
| promotion | promote-on-capture | mark-once | promote-on-capture |
| reentry | on-promoted-arrive | on-marked-in-camp | jasir-turn-cost (gasta o turno) |
| reentryDemotes | não especificado → padrão: sim | sim (desmarca) | — |
| reentryDeferred (sem casa livre) | espera, sem custo de turno | idem | — |
| bankRightIfNoneCaptured | sim (decisão) | sim | — |
| campPiecesCapturable | sim | sim | sim |
| homeRowProtected | não | não | **sim** (salvo "sem outro lance") |
| capturedCommon | removida | removida | **morta** (não volta) |
| capturedPromoted | removida | removida | **rebaixada, fica "viva" fora do tabuleiro** |
| repetition | block-after 4 turnos | **block-after n=2 (3ª vez)** | block-after 4 turnos (herdado) |
| end | todos os restantes no campo | idem | todos os vivos no campo **ou** todos do perdedor mortos |
| scoring | 2/1 | 2/1 | vencedor 1 por vivo; perdedor 0 |
| tiebreak | empate | empate | — |
| seriesGames | 2 | 2 | 2 |

Os presets `jarmo-hidden`, `jarmo-bead`, `jarmo-ludos`, `jasir-hidden`, `jasyr-ludos` seguem [04](04-variacoes.md)/[05](05-jasir-jazir.md); os padrões das decisões acima entram onde a fonte é omissa.

## Passos de execução

1. **Scaffold**: `npm create vite@latest . -- --template vanilla-ts`, adicionar `vitest`. Duas páginas (`index.html`, `play.html`) via `build.rollupOptions.input`; `base` configurável para GitHub Pages.
2. **Dados**: copiar `docs/data/board-edges.json` para `src/engine/board.json`; `board.ts` monta `adj`, `rowOf`, `homeRow(side)`, `campRow(side)`.
3. **Estado e lances** (`state.ts`, `moves.ts`): `legalMoves`, `applyMove`, `undo`. Peça com `status`: `board | stuck-in-camp | captured-pending | alive-off | dead`.
4. **Regras por flag** (`rules.ts`): `RuleConfig` + presets da tabela acima; implementar por camadas: movimento → captura → promoção/marca → reposição → repetição → fim → pontos → série.
5. **Testes (Vitest)** a cada camada, por preset (lista em [09](09-arquitetura.md)). Incluir teste que reproduz as 37 arestas do JSON e a simetria falsa (30/37 e 26/37).
6. **UI do jogo**: SVG do tabuleiro (posições a partir de linha/coluna), seleção de peça, destinos legais, painel (turno, pontos, vivas/capturadas, histórico, desfazer, regras ativas, girar), seletor de preset + `custom` com checkboxes, placar da série.
7. **Home**: hero, guia ilustrado, Jarmo x Jazir, tabela das versões (de [04](04-variacoes.md)), história (separar lenda e o que sabemos, de [03](03-historia-e-tema.md)), fontes ([07](07-fontes.md)).
8. **Validação com o usuário** (checklist em [10](10-roadmap.md)); só então deploy em GitHub Pages.

## Casos de borda a decidir ao implementar (não bloqueiam o início)

- Jasir: jogador **sem lance legal** (bloqueio total) e "vivos" fora do tabuleiro na condição de fim ([99](99-lacunas-e-duvidas.md) itens 11 e 12).
- "Frente" no Jasir: para o jogador de cima, avançar = aumentar a linha; para o de baixo, diminuir. Permitido: mesma linha ou avançar; proibido: voltar linha.
- Repetição por peça: definir a janela (últimos N lances da mesma peça entre as mesmas 2 casas).

## Regras de trabalho do usuário

- Responder em pt-BR; não criar Artifacts sem pedir; worktrees só em `<repo>/.claude/worktrees/<nome>`.
- Não publicar nada sem pedir. Perguntar em caso de dúvida.
- Usar as skills `karpathy-guidelines` e `ponytail` (mudanças mínimas, sem abstração desnecessária) ao escrever código.
