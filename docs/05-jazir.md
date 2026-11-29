# 05 Jazir (Jasir)

[← índice](index.md) · Jarmo: [02](02-regras-jarmo.md) · Presets: [04](04-variacoes.md) · Tabuleiro: [06](06-tabuleiro.md)

Variante em que as peças não recuam. Regra padrão do site: **ocastudios** (preset `jasir-oca`). O tabuleiro é o mesmo do Jarmo, mais uma ligação.

## Regra padrão (ocastudios), o que muda em relação ao Jarmo

1. **Movimento:** só para frente ou para o lado; nunca para uma fileira anterior (do ponto de vista do dono). Diagonais que avançam valem.
2. **Ligação extra:** a casa 21 liga à 22 (b3–c3, as duas casas com círculo, linha tracejada no site).
3. **Captura de peça comum:** ela morre; não volta.
4. **Captura de peça promovida:** volta a ser comum e fica fora do tabuleiro, ainda "viva".
5. **Fileira inicial protegida:** peça na própria fileira inicial não pode ser capturada, a menos que o adversário não tenha outro lance legal. O campo inimigo continua capturável.
6. **Repor:** colocar uma peça viva de fora numa casa livre da sua fileira inicial é o lance do turno (não há reposição ao chegar ao campo inimigo).
7. **Fim:** quando todas as peças do vencedor que estão no tabuleiro chegam ao campo inimigo, ou quando todas as peças do outro morrem. Peças vivas fora do tabuleiro não contam para nada.
8. **Pontos:** o vencedor marca 1 por peça no tabuleiro; o perdedor, 0.
9. **Repetição:** a mesma do Jarmo (5º vai-e-volta bloqueado).

## Outras versões (só no motor)

| Tema | `jasir-oca` (padrão) | `jasir-hidden` | `jasyr-ludos` |
|---|---|---|---|
| Quem não recua | todas | só as comuns; promovidas recuam | todas |
| Ligação 21–22 | sim | não | sim |
| Capturada comum | morre | fica fora, pode voltar | morre |
| Repor | gasta o turno | como no Jarmo | gasta o turno |
| Campo inimigo | capturável | capturável | **não** capturável |
| Vencedor | quem fecha | mais peças no campo | quem fecha |
| Pontos | vencedor 1 por peça | 2/1 | nenhum |

Próximo: [06 Tabuleiro](06-tabuleiro.md).
