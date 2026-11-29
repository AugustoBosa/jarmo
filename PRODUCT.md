# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Curiosos de jogos de tabuleiro tradicionais e abstratos que descobrem o Jarmo e querem jogar com alguém ao lado, no mesmo aparelho (hot-seat), no PC ou no celular. Mais tarde (fase de bots): jogar sozinho contra um bot.

## Product Purpose

Jogar Jarmo e a variante Jazir no navegador, com as regras certas, e entender de onde o jogo vem. Sucesso: uma pessoa que nunca ouviu falar do jogo aprende a regra e termina uma série de partidas com outra pessoa, nos dois lados do tabuleiro.

## Positioning

- Jarmo e Jazir no mesmo lugar, com a diferença entre eles explícita (no Jazir as peças não recuam e há a ligação 21—22).
- Laboratório de bots no próprio site (fase seguinte): jogar contra bots e uma página para desenvolver e treinar bots, reaproveitando o mesmo motor.
- História e cultura: contexto mongol, separando lenda do que as fontes sustentam.

## Operating Context

- Partida hot-seat: duas pessoas dividem uma tela; quem está na vez toca a peça e o destino.
- Configuração só antes da partida: regra (Jarmo ou Jazir), quantidade de partidas (1, 2, 4 padrão, 8), quem começa (aleatório ou escolhido), relógio opcional (sem relógio, 3+2, 5+3, 10+5, 15+10, personalizado).
- Série equilibrada: a cada 4 partidas cada jogador joga cada lado como primeiro e como segundo. Placar 1 por vitória, ½ por empate; desempate pelo total de pontos das partidas.
- Durante a partida: mover, capturar, repor (opcional no Jarmo, sempre no fim do turno), desfazer, desistir.
- Histórico de lances sempre visível, em notação estilo xadrez: colunas a–e, fileiras 1–5 de baixo para cima; `b1-a3`, captura `b1xa3`, reposição `@c1`, não repor `—`; resultado `1-0` / `0-1` / `½-½` (Baixo primeiro). Coordenadas desenhadas na borda do tabuleiro.
- Fase de bots: barra de força da posição para cada jogador ao lado do tabuleiro (avaliação do bot).

## Capabilities and Constraints

- Motor puro em TypeScript (`src/engine/`), determinístico e serializável, pronto para bots. Regra padrão: Jarmo = BrainKing/Ludosofia, Jazir = ocastudios; outros presets ficam só no motor.
- Tabuleiro: 25 casas (grade 5×5) ligadas por 37 linhas, grafo assimétrico; coordenadas em `src/engine/board.json`.
- Stack: Vite + TypeScript, sem framework de UI, SVG; site estático no GitHub Pages (`AugustoBosa/jarmo`).
- Idiomas: português e inglês (detecta o navegador; seletor em Configurações); todo texto passa por `tr()`.
- Ordem do projeto: motor → visual (agora) → bots. Jogar contra pessoa ou bot é um fluxo só: a home tem uma porta "Jogar" e a Nova série escolhe o adversário (Outra pessoa ou Bot, este "em breve"). Laboratório de bots aparece como "em breve".
- Indefinido: nome/marca do site além de "Jarmo".

## Brand Commitments

Nenhuma além do nome do jogo, "Jarmo" (com a variante "Jazir"). Sem logo, cores ou tom definidos.

## Evidence on Hand

- Pesquisa de regras, fontes e história em `docs/` (03 história, 04/05 variações, 07 fontes; mapa em docs/index.md).
- Material de terceiros (PDF Ludosofia, imagens ocastudios) é só referência local: não redistribuir nem usar como arte do site.
- Não há jogadores, depoimentos, números de uso ou imprensa: não inventar.

## Product Principles

1. A regra certa vem primeiro: nunca mostrar algo que o motor não aplica.
2. Justo para os dois lados: o tabuleiro é assimétrico, então a série troca lados e quem começa.
3. Aprender jogando: a regra cabe na tela de jogo, sem precisar ler um manual antes.
4. Mesmo motor para pessoas e bots.

## Accessibility & Inclusion

Funcionar em celular em pé e em desktop; alvos de toque ≥ 44 px; estados que não dependem só de cor (peça promovida e destinos com forma própria); respeitar `prefers-reduced-motion`.
