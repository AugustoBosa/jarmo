# 02 Regras do Jarmo (regra padrão do site)

[← índice](index.md) · Outras versões: [04](04-variacoes.md) · Jazir: [05](05-jazir.md) · Decisões: [12](12-decisoes.md)

Esta é a regra que o site usa: BrainKing / Instituto Ludosofia, preset `jarmo-brainking` em `src/engine/rules.ts`, com as decisões do usuário onde a fonte não diz nada.

## Preparação

1. Cada jogador põe uma peça em cada casa da sua fileira inicial (a mais perto de si).
2. Quem começa a 1ª partida da série: sorteio (ou escolhido). Depois, alterna.

## Turno

1. Mova uma peça para uma casa ligada por linha à casa atual, em qualquer direção. Cruzamentos de linhas não são casas.
2. Não pode entrar numa casa com peça sua.
3. Entrar na casa de uma peça inimiga a captura. Capturar é opcional.
4. Quem captura fica **promovido** (no site: peça com anéis gravados). Capturar de novo não muda nada. Peça promovida capturada perde a promoção.

## Campo inimigo

- A fileira inicial do adversário é o campo inimigo. A peça que chega fica parada até o fim, e ainda pode ser capturada.

## Reposição

- Se você tem uma peça promovida no campo inimigo e uma peça capturada, no **fim do seu turno** (depois do lance) pode repor a capturada numa casa livre da sua fileira inicial. A promovida usada volta a ser comum.
- Pode **não repor**: o direito fica guardado e é oferecido de novo no fim dos seus turnos seguintes.
- Sem peça capturada: o direito fica guardado até uma peça sua ser capturada.
- Sem casa livre: a reposição espera, sem gastar turno.

## Repetição

A mesma peça não pode ficar indo e voltando entre as mesmas duas casas: o 5º lance seguido de vai-e-volta é bloqueado.

## Fim e pontos

- A partida acaba quando um jogador tem todas as peças que restam no campo inimigo. Também acaba se alguém fica sem lance legal, desiste ou fica sem tempo.
- Pontos: 2 por peça no campo inimigo, 1 por peça ainda no tabuleiro. Peças capturadas valem 0.
- Mais pontos vence; pontos iguais, empate. Desistir ou perder no tempo: vence o oponente.

## Dicas (das fontes)

- O caminho mais curto nem sempre é o melhor; as casas centrais ligam mais.
- Proteja as peças para poder recapturar.
- Leve uma promovida rápido ao campo inimigo para recuperar uma capturada.

Próximo: [03 História](03-historia.md).
