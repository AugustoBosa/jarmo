# 04 Variações das regras do Jarmo

[← índice](index.md) · Núcleo comum: [02](02-regras-jarmo.md) · Jasir: [05](05-jasir-jazir.md)

**Instrução do usuário:** não escolher uma versão. Implementar todas como presets e flags, e comparar jogando. Esta página é a **fonte da verdade para os presets**.

Siglas das colunas: **OCA** = ocastudios ([manual](http://www.ocastudios.com/classics/jarmo/manual/)); **BK** = BrainKing ([regras](https://brainking.com/en/GameRules?tp=52)) e Board&Pieces ([página](https://sites.google.com/site/boardandpieces/list-of-games/jarmo), que cita BK como única fonte); **HH** = Hidden History ([post](https://lflank.wordpress.com/2023/11/21/the-mongol-game-of-jarmo/)); **BEAD** = [bead.game](https://www.bead.game/games/traditional/jarmo); **LUDOS** = edição comercial ([rulespal](https://rulespal.com/jarmo/rulebook)); **GRK** = [Grokipedia](https://grokipedia.com/page/jarmo_game) (resumo, pouco detalhe).

> **Instituto Ludosofia** ([PDF](ref/ludosofia-jarmo-para-imprimir.pdf), pt-BR) segue o texto do **BrainKing**: repetição "não mais de 2 vezes seguidas nas mesmas casas"; marcado = peça virada de cabeça para baixo (cruz na parte de baixo); ao repor, a peça virada é **desvirada e não repõe outra**; fim = todos os não capturados na 1ª linha do adversário; empate na igualdade; 2/1 pontos. Tratar como o mesmo preset `jarmo-brainking`.

## Tabela principal (Jarmo clássico)

| Tema | OCA | BK / Board&Pieces | HH | BEAD | LUDOS | GRK |
|---|---|---|---|---|---|---|
| Nome das peças | "men" (homens) | archers | Archer / Marked Archer | BEADs | Soldados: arqueiro / guarda | archers |
| Setup | 1 por casa da 1ª fileira | idem | idem | 5 interseções mais próximas | idem; **verde começa** | idem |
| Quem começa | escolha | cara-ou-coroa | — | dado | verde | — |
| Movimento | qualquer direção, por linhas | qualquer direção; **exceto** peça que chegou ao campo inimigo (não volta) | qualquer direção | qualquer direção | casa ligada por linha sólida | idem |
| Casa com aliado | proibido | — | — | — | proibido | — |
| Captura | substitui, opcional (não diz "opcional" explicitamente) | substitui, **opcional** | substitui, **opcional** | substitui, opcional | substitui | substitui |
| Efeito de capturar | **promove** (face coroada); capturado some e **perde promoção** | **marca** com traço (quem capturou ≥1 vez) | vira **Marked Archer**; marcar só 1x | **marca com ponto, 1x por jogo**; marcado captura várias vezes | arqueiro → **guarda** **só se captura fora do campo inimigo**; guarda que captura continua guarda; arqueiro que entra capturando no campo continua arqueiro | **promove** |
| Chegar à última fileira | fica parado; só sai se capturado | fica parado; capturável | fica parado; capturável | não pode mais mover; capturável | **peça no campo inimigo não se move**; capturável | fica |
| Reintroduzir peça | **só se promovida chegar**: reintroduz 1 capturado na **1ª fileira própria**, **imediatamente** | se **tem** peça marcada no campo inimigo: coloca 1 capturada em casa vazia da 1ª fileira própria. **Desmarca** a que usou | marcada que chega: liberta 1 capturado; marcada **volta a arqueiro e fica presa** | marcada que chega: recupera 1 capturado, põe em casa livre da 1ª fileira e **"manda de novo"** | guarda que entra **precisa virar arqueiro**; recupera 1; pode colocar **já ou guardar** para um turno futuro; se sem casa livre, espera | promovida chega → revive 1 |
| Sem peça capturada ainda? | não diz | não diz | não diz | não diz | não diz | — |
| Sem casa livre na 1ª fileira | não diz | não diz | **espera** a 1ª casa livre | não diz | **guarda para depois** | — |
| Repetição (vai-e-volta) | **proibido 4 turnos** | BK: **não mais de 2x seguidas** (exemplo: A1-C2, C2-A1, A1-C2, C2-A1, então A1-C2 é proibido). Board&Pieces: proibido **4 turnos seguidos** | — | **não mover entre os mesmos 2 pontos em turnos consecutivos** | **encerra o jogo** quando os dois repetem 2x seguidas | restringe |
| Fim da partida | jogador leva **todas as peças restantes** ao campo inimigo | idem (BK) | **jogador sem lance** (não pode mais mover) | todas as peças vivas atravessaram | **(a)** todas no campo inimigo, **(b)** capturou todas as inimigas, **(c)** repetição 2x. **O perdedor pode encerrar** | idem OCA |
| Pontuação | 2 na última fileira; **ao fim, quem fechou ganha 2 por peça; o oponente 2 por peça no campo e 1 por outras** | 2 na última fileira; 1 no resto | opcional: 2/1 (para apostas/desempate); regra principal é maioria na última fileira | **2 por peça que atravessou, 1 por peça ainda no tabuleiro** (frase ambígua; ver [99](99-lacunas-e-duvidas.md)) | 2 / 1; todas capturadas: capturador pontua normal, perdedor 0 | 2 / 1 |
| Empate | possível | **empate** se iguais | — | — | **desempate:** mais peças no campo inimigo; senão empate | — |
| Peças soltas fora do tabuleiro | não contam | não contam | "prisioneiros libertados ainda não repostos **não contam**" | — | — | — |
| Série | 2 partidas, trocando de exército | **par** de partidas, trocando de lado | 2 partidas | par de partidas | **2, 4 ou 6**, girando o tabuleiro | — |

### Observações de leitura

- **Duas lógicas de "marcação"**: (1) *OCA/GRK/LUDOS*: face promovida/guarda, que dá direito de reentrada; (2) *BK/HH/BEAD*: marca (traço/ponto) que vale para **uma** reentrada. Nas duas, a reentrada é a mesma ideia: peça "especial" chega ao campo inimigo e libera um aliado.
- **Efeito sobre a peça que reentra**: OCA não diz que a peça promovida volta a ser comum; HH e LUDOS dizem que **volta à face comum e fica presa**; BK diz que **desmarca**.
- **BEAD tem um problema de pontuação** na tradução: "2 pontos por BEAD que atravessa; 1 por BEAD no tabuleiro" — consistente com o resto.
- Em **OCA** a frase de pontuação é: o jogador que fechou ganha 2 por peça (todas estão na última fileira); o oponente ganha 2 por peça sua na última fileira e 1 por outras no tabuleiro.

## Flags sugeridas para o motor (ver [09](09-arquitetura.md))

```
promotionMode:       'promote-on-capture' | 'mark-once' | 'guard-outside-camp'
reentry:             'none' | 'on-promoted-arrive' | 'on-marked-in-camp' | 'jasir-turn-cost'
reentryTiming:       'immediate' | 'deferred-allowed'
reentryDemotes:      true | false      // peça usada volta a comum/desmarcada
campPiecesCapturable:true | false      // true no Jarmo; no Jasir e na "Lendária", não
repetition:          { kind:'block-after', n: 2 | 4 }  |  { kind:'ends-game', n: 2 }
endCondition:        'all-living-in-camp' | 'no-moves' | 'all-captured' (combináveis)
loserMayEnd:         true | false      // LUDOS
scoring:             '2-1' | 'one-per-living-winner-only' | 'none'
tiebreak:            'draw' | 'more-in-camp'
seriesGames:         2 | 4 | 6
```

## Presets propostos

| id | Nome | Base |
|---|---|---|
| `jarmo-oca` | Jarmo (ocastudios) | coluna OCA |
| `jarmo-brainking` | Jarmo (BrainKing) | coluna BK |
| `jarmo-hidden` | Jarmo (Hidden History) | coluna HH |
| `jarmo-bead` | Jarmo (BEAD) | coluna BEAD |
| `jarmo-ludos` | Jarmo (LUDOS) | coluna LUDOS |
| `jasir-oca` | Jazir (ocastudios) | [05](05-jasir-jazir.md) |
| `jasir-hidden` | Jazir (Hidden History) | [05](05-jasir-jazir.md) |
| `jasyr-ludos` | Jazir (LUDOS "Jasyr") | [05](05-jasir-jazir.md) |
| `custom` | Personalizado | todas as flags editáveis |

## Variantes e extras (futuro, fora do MVP)

Do rulebook LUDOS (via [rulespal](https://rulespal.com/jarmo/rulebook)):

- **Variante Lendária** (baseada em *AGON*, de Tamás Marosi): **sem pontos**; vence quem leva a **última peça** ao campo inimigo; peças no campo **não** podem ser capturadas; guarda que entra **não vira arqueiro na hora** — em qualquer turno seguinte pode virar e recuperar um capturado, gastando o **turno inteiro**.
- **Heroes of Asia** (2 Soldados Dourados): trocam os soldados dos cantos direitos opostos; começam como guardas; se rebaixados nunca voltam a ser promovidos; se capturados como arqueiro voltam ao saco; capturado vira **refém** sob a peça captora, imóvel; capturar a captora liberta.
- **Challenges of Asia** (2 peças de campo): "campos remotos" no tabuleiro; ocupar os dois permite reintroduzir 1 arqueiro e remove os dois; máximo 5 peças no tabuleiro por jogador.
- LUDOS: "dicas de dupla de arqueiros": sem peças marcadas, usar duas peças empilhadas ("double archers") — equivale a marcar.

Próximo: [05 Jazir / Jasir](05-jasir-jazir.md).
