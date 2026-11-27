# 05 Jazir / Jasir

[← índice](index.md) · Núcleo: [02](02-regras-jarmo.md) · Comparativo Jarmo: [04](04-variacoes.md) · Tabuleiro: [06](06-tabuleiro.md)

"Jasir" = "arqueiro" em tártaro. Variante popular na **Polônia** e em partes do leste europeu. O ocastudios recomenda para jogadores mais experientes (adolescentes e adultos) porque **as peças não recuam**. O usuário pediu para registrar **todas** as versões; todas estão abaixo.

## Versão A — ocastudios (a mais completa)

Fonte: [manual](http://www.ocastudios.com/classics/jarmo/manual/) (seção "Jasir Rules"). São mudanças **sobre o Jarmo OCA**.

1. **Movimento:** peças seguem as linhas, mas só **para frente ou para os lados**; **nunca voltam a uma fileira anterior**.
2. **Linha pontilhada:** duas casas do tabuleiro têm um **pequeno círculo**. No Jasir elas ficam **ligadas por linha** (pontilhada), e as peças podem passar entre elas. (Na imagem [jasir-board.png](img/jasir-board.png): as duas casas centrais da fileira do meio; legenda "connection valid for jasir, only".)
3. **Captura de peça comum:** removida **permanentemente** da partida ("morta"); não volta.
4. **Captura de peça promovida:** **rebaixada** e posta num **espaço especial ao lado do tabuleiro**; continua "viva", como as que estão no tabuleiro.
5. **Primeira fileira protegida:** peças **não podem ser capturadas na própria primeira fileira**, **a menos que o oponente não tenha outro lance legal**.
6. **Sem reentrada ao chegar à última fileira.** Em vez disso, no seu turno o jogador pode **reintroduzir** uma peça "viva" capturada ao tabuleiro, mas **perde o lance normal** do turno.
7. **Fim da partida:** quando **todas as peças vivas do vencedor** chegam à última fileira, **ou** quando **todas as peças do perdedor morreram**.
8. **Pontuação:** o **vencedor ganha 1 ponto por arqueiro vivo** (inclui os "vivos" fora do tabuleiro, por interpretação) e o **perdedor ganha 0**. Em geral, 2 partidas com pontos acumulados.
9. Na imagem há um **espaço para peças "vivas" capturadas** ("space for captured 'living' pieces, for jasir only").
10. A regra de **repetição** do Jarmo (não mover de lá para cá por 4 turnos) vale (herdada).

### Regra em análise: primeira fileira

Texto original (ocastudios, manual e PDF, idêntico), seção Jasir Rules:

> *Men cannot be captured on their first row, unless the opponent has no other legal move. Also, when a man reaches the last row, his player may not reintroduce a captured man. Instead, in his turn a player may reintroduce a captured 'living' man to the board, but by doing so he forfeits his regular move.*

Tradução: "Peças não podem ser capturadas **em sua primeira fileira**, a menos que o oponente não tenha outro lance legal. Além disso, quando uma peça chega à última fileira, seu jogador não pode reintroduzir uma capturada. Em vez disso, no seu turno, pode reintroduzir uma peça 'viva' capturada, mas perde o lance normal."

**Ambiguidade:** o manual usa "primeira fileira" (*first row*) para a **fileira inicial do próprio jogador** ("place one man in each space of their first row") e "última fileira" (*last row*) para o campo inimigo. Lido assim, a proteção vale para a **casa de origem** (a peça recém-reposta ou que nunca saiu) e o campo inimigo continua capturável. A outra leitura (proteger peças no campo inimigo) é a do LUDOS "Jasyr", fonte diferente. **Decidido pelo usuário (2026-11-27): fileira inicial própria.** Flag `homeRowProtected: true` no preset `jasir-oca`.

## Versão B — Hidden History

Fonte: [lflank/Hidden History](https://lflank.wordpress.com/2023/11/21/the-mongol-game-of-jarmo/). Mais simples:

- **Só os arqueiros comuns não recuam; os Marcados podem recuar.** Nada sobre linha pontilhada.
- Todo o resto segue o Jarmo HH ([04](04-variacoes.md)): marcado que chega ao campo inimigo liberta um capturado; o jogo acaba quando um jogador **não consegue mais se mover**; vence quem tem mais peças na última fileira inimiga.

## Versão C — LUDOS "Jasyr"

Fonte: [rulespal](https://rulespal.com/jarmo/rulebook).

- **Sem pontos.** Vence quem leva a **última peça** ao campo inimigo.
- A **linha pontilhada até o espaço central** passa a valer.
- Peças andam **lateralmente ou para frente** apenas.
- Peças **no campo inimigo não podem ser capturadas**.
- Arqueiro capturado: **removido para sempre**.
- Guarda capturado: **volta ao dono** e só pode ser reposto **gastando um turno inteiro**.

## Versão D — Grokipedia

Fonte: [Grokipedia](https://grokipedia.com/page/jarmo_game). Resumo genérico: "restringe arqueiros **não promovidos** a andar para frente ou de lado, muda regras de captura e **pontua 1 ponto por arqueiro**". Consistente com A, só menos detalhada.

## Tabela comparativa

| Tema | A (OCA) | B (HH) | C (LUDOS Jasyr) | D (GRK) |
|---|---|---|---|---|
| Quem não recua | **todos** | só **comuns**; marcados recuam | todos (lateral/frente) | só **não promovidos** |
| Linha pontilhada central | **sim** | não cita | **sim** | não cita |
| Capturado comum | morto | removido (como Jarmo) | removido para sempre | — |
| Capturado promovido | rebaixado, **vivo**, fora do tabuleiro | removido | volta ao dono | — |
| Reentrada | **gasta o turno** | ao chegar à última fileira (como Jarmo HH) | **gasta o turno inteiro** | — |
| Peças no campo inimigo | **capturáveis** (e a 1ª fileira própria é protegida) | capturáveis | **não capturáveis** | — |
| Fim | todos vivos na última fileira ou todos do perdedor mortos | jogador sem lance | **última peça** entra no campo | — |
| Pontos | vencedor 1 por vivo, perdedor 0 | 2/1 opcional | **nenhum** | 1 por arqueiro |

## Pontos de atenção para a implementação

- No ocastudios há duas regras de **proteção** que parecem contraditórias com o "campo inimigo capturável" do Jarmo: no Jasir é a **primeira fileira própria** que é protegida (a "casa de origem"), e a última fileira (campo inimigo) **continua capturável**. Confirmar no [PDF do ocastudios](http://www.ocastudios.com/classics/jarmo/releases/version%200-1-0/Classics-Jarmo-0-1-0-EN.pdf) se há esclarecimento.
- "Frente" e "lado" dependem do lado: para quem joga embaixo, frente = para cima. **Definir por fileira**: não vai a uma fileira anterior = a fileira só pode **aumentar** (em direção ao campo inimigo) ou ficar igual.
- Casos de borda do Jasir a decidir ([99](99-lacunas-e-duvidas.md)): peça que não pode se mover; jogador sem lances; "vivo" pode ser reintroduzido onde? (provavelmente em casa livre da 1ª fileira própria).
- O par da linha pontilhada tem círculo nas **colunas 2 e 3 da fileira central** (conferir na imagem).

Próximo: [06 Tabuleiro](06-tabuleiro.md).
