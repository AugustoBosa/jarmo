# 04 Variações do Jarmo e presets do motor

[← índice](index.md) · Regra padrão: [02](02-regras-jarmo.md) · Jazir: [05](05-jazir.md) · Código: `src/engine/rules.ts`

As fontes divergem em detalhes. O motor implementa cada versão como um **preset** (`RuleConfig`). A tela mostra só os padrões (`jarmo-brainking` e `jasir-oca`); os outros ficam para os bots compararem o equilíbrio das regras ([10](10-roadmap.md)).

Siglas: **OCA** = [ocastudios](http://www.ocastudios.com/classics/jarmo/manual/); **BK** = [BrainKing](https://brainking.com/en/GameRules?tp=52) e Instituto Ludosofia; **HH** = [Hidden History](https://lflank.wordpress.com/2023/11/21/the-mongol-game-of-jarmo/); **BEAD** = [bead.game](https://www.bead.game/games/traditional/jarmo); **LUDOS** = [edição comercial](https://rulespal.com/jarmo/rulebook).

## Onde as fontes divergem

| Tema | OCA | BK (padrão) | HH | BEAD | LUDOS |
|---|---|---|---|---|---|
| Promoção | ao capturar | ao capturar ("marca") | ao capturar | ao capturar | só capturando **fora** do campo inimigo |
| Repor | obrigatório | **opcional**, direito guardado | obrigatório | obrigatório | opcional |
| Repetição | 5º vai-e-volta bloqueado | idem | sem regra | não volta logo (1) | partida acaba quando os dois chegam a 4 |
| Vencedor | mais pontos | mais pontos | mais peças no campo inimigo | mais pontos | mais pontos; desempate por peças no campo |
| Extra | — | — | — | — | quem está atrás pode encerrar |

Valores comuns a todos (onde a fonte é omissa valem as decisões de [12](12-decisoes.md)): movimento em qualquer direção, capturada fica fora e pode voltar, campo inimigo capturável, pontos 2/1.

## Campos do `RuleConfig`

| Campo | Valores |
|---|---|
| `movement` | `any`, `forward-or-side`, `forward-or-side-unless-promoted` |
| `jasirEdge` | liga a casa 21 à 22 (Jazir) |
| `promotion` | `on-capture`, `on-capture-outside-camp` |
| `capturedCommon` / `capturedPromoted` | `off` (fora, pode voltar) ou `dead` |
| `reentry` | `promoted-in-camp` (Jarmo), `turn-cost` (Jazir), `none` |
| `reentryOptional` | pode não repor e guardar o direito |
| `campCapturable` | peças no campo inimigo podem ser capturadas |
| `homeRowProtected` | peça na própria fileira inicial não é capturada (salvo sem outro lance) |
| `repetition` | `none`, `block` (n lances), `ends-game` (n lances) |
| `loserMayEnd` | quem está atrás pode encerrar |
| `scoring` | `2-1`, `living-winner`, `none` |
| `winnerBy` | `points`, `camp-count`, `ender` |
| `tiebreak` | `draw`, `more-in-camp` |

## Presets

| id | Base |
|---|---|
| `jarmo-oca` | OCA |
| `jarmo-brainking` | BK (**padrão do Jarmo**) |
| `jarmo-hidden` | HH |
| `jarmo-bead` | BEAD |
| `jarmo-ludos` | LUDOS |
| `jasir-oca` | Jazir OCA (**padrão do Jazir**), ver [05](05-jazir.md) |
| `jasir-hidden` | Jazir HH |
| `jasyr-ludos` | Jazir LUDOS |

## Variantes comerciais (não implementadas)

Do livro de regras LUDOS: **Variante Lendária** (sem pontos; vence quem leva a última peça ao campo; campo não capturável; repor gasta o turno), expansões **Heroes of Asia** (soldados dourados, reféns) e **Challenges of Asia** (campos remotos). Ficam em [10](10-roadmap.md) como ideias futuras.

Próximo: [05 Jazir](05-jazir.md).
