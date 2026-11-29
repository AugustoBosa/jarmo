# 10 Roadmap (trabalho em aberto)

[← índice](index.md) · Regras do projeto: [11](11-regras-do-projeto.md) · Decisões: [12](12-decisoes.md)

Ordem fixa: **1. motor** → **2. visual** → **3. bots**. Não pular fases.

## Agora (fase 2, visual)

| Item | Estado |
|---|---|
| Aprovação do visual pelo usuário | **Aguardando.** Fecha a fase 2 |

Resolvido em 2026-11-28: contraste, jogar pelo teclado, inglês, história expandida, sons ouvidos, home (fica como está), arrastar no celular (o usuário avisa se der problema).

## Depois do visual aprovado (fase 3, bots)

- Reutilizar `legalMoves`/`applyMove`/`score`; o bot recebe a `RuleConfig` do preset.
- Sequência: aleatório → heurísticas → minimax/alfa-beta → MCTS → aprendizado por reforço/self-play.
- Página dedicada (`#/bots`): bot contra bot em lote, bot contra humano, estatísticas, **comparar presets** (equilíbrio das regras), treino e ajuste; modelos salvos em arquivo.
- Jogar dos dois lados (tabuleiro assimétrico).
- **Barra de força da posição** de cada jogador, ao lado do tabuleiro, quando houver bot. O layout da partida já reserva o espaço.
- Em Nova série, ativar a opção **Adversário: Bot** (hoje "em breve") e deixar escolher qual bot. Jogar contra pessoa ou bot é o mesmo fluxo ("Jogar"); não há tela separada.
- Na home, ativar "Laboratório de bots" (hoje "em breve").
- **Jogador sem lance legal:** hoje a partida termina e registra `console.warn('[jarmo] no-moves', estado)`. Analisar quando os bots esbarrarem nessa situação.

## Depois da validação do todo

- Outros idiomas além de PT e EN (es, fr, de, it...), com catálogos ([11](11-regras-do-projeto.md#internacionalização)).

## Ideias futuras (sem data)

Variante Lendária e expansões LUDOS ([04](04-variacoes.md)); jogo online; compartilhar partida por link; tutorial interativo.
