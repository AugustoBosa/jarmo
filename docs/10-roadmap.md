# 10 Roadmap

[← índice](index.md) · Arquitetura: [09](09-arquitetura.md) · Regras do projeto: [12](12-regras-do-projeto.md)

Ordem definida pelo usuário (2026-11-27): **1. motor e funcionalidade** (visual só scaffold) → confirmação → **2. visual** → **3. bots** (com página dedicada). Não pular fases.

## Fase 1 — Motor e funcionalidade (visual mínimo)

| # | Etapa | Pronto quando |
|---|---|---|
| 0 | ~~Extrair a geometria~~ **FEITO** ([06](06-tabuleiro.md)) | [data/board-edges.json](data/board-edges.json) definitivo |
| 1 | ~~Resolver dúvidas de regra~~ **FEITO** ([99](99-lacunas-e-duvidas.md)) | decisões anotadas |
| 2 | `git init`, primeiro commit, `graphify hook install`, graphify com Haiku ([12](12-regras-do-projeto.md)) | `graphify-out/` gerado; regra por commit ativa |
| 3 | Scaffold Vite + TS + Vitest; módulo `tr()` só PT-BR ([12](12-regras-do-projeto.md)) | `npm run dev/test/build` rodam |
| 4 | Motor: tabuleiro, estado, lances legais, captura | testes de movimento/captura |
| 5 | Motor: presets Jarmo (OCA, BK, HH, BEAD, LUDOS) | testes por preset |
| 6 | Motor: Jazir (OCA, HH, LUDOS) | testes por preset |
| 7 | Série de partidas, troca de lado, pontuação | placar correto |
| 8 | **UI mínima** (SVG cru: tabuleiro, selecionar, jogar, turno/pontos/histórico, seletor de preset) | jogar partida completa à mão |
| 9 | **Validação do funcionamento pelo usuário** | usuário confirma; só então fase 2 |

### Checklist de validação (etapa 9)

- Cada preset joga uma partida inteira dos dois lados sem erro.
- Pontuação confere com cálculo manual em ≥3 finais por preset.
- Reentrada, repetição e fim se comportam como [04](04-variacoes.md)/[05](05-jasir-jazir.md).
- Motor headless: roda partidas em Node sem DOM, com RNG por semente (pré-requisito dos bots).
- Build limpo; sem erros no console.

## Fase 2 — Visual (só após a fase 1 confirmada)

Tema estepe mongol épico ([08](08-design-visual.md)); home completa (guia, história, versões); responsivo e teclado; **expansão de idiomas** após validação do PT-BR ([12](12-regras-do-projeto.md)); deploy em GitHub Pages (pedido pelo usuário em 2026-11-28; cada push na `main` publica). Termina quando o usuário aprova o visual.

**Estado (2026-11-28):** em andamento e publicada; layout largo sem rolagem no desktop, celular compacto, arrastar e soltar, sons. Ver [14](14-estado-fase2.md).

## Fase 3 — Bots (só após o visual finalizado)

Parte do repo, com **página dedicada ao desenvolvimento e treinamento** ([12](12-regras-do-projeto.md#4-bots-no-repo-com-página-dedicada)).

- Reutiliza `legalMoves/applyMove/score` do motor; o bot recebe a `RuleConfig` do preset.
- Sequência: aleatório → heurísticas → minimax/alfa-beta → MCTS → aprendizado por reforço/self-play.
- Página `/bots`: bot vs bot em lote, bot vs humano, estatísticas, **comparar presets** (equilíbrio das regras), treino e ajuste; modelos/avaliações persistidos em arquivo.
- Cuidar da assimetria do tabuleiro (jogar dos dois lados).
- **Barra de força da posição** para cada jogador, ao lado do tabuleiro, quando houver bot (pedido do usuário, 2026-11-28). O layout da partida já reserva o espaço entre o tabuleiro e os baús.

## Ideias futuras

Variante Lendária (AGON) e expansões LUDOS ([04](04-variacoes.md)); jogo online; compartilhar partidas por URL; tutorial interativo.
