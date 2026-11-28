# Jarmo e Jazir: jogo de tabuleiro mongol online

Jogue **Jarmo** e a variante **Jazir** no navegador, grátis, sem instalar nada e sem cadastro. Duas pessoas jogam no mesmo aparelho (hot-seat), no PC ou no celular.

**Jogar agora:** https://augustobosa.github.io/jarmo/

> **In English:** Play Jarmo and its variant Jazir, a traditional Mongolian/Tatar abstract strategy board game, free in your browser. Two players share one screen (hot-seat) on desktop or mobile. Correct rules, move history in chess-like notation, optional clock and balanced match series. Interface in Brazilian Portuguese for now.

## O que é o Jarmo

Jarmo é um jogo de estratégia abstrato para 2 jogadores, ligado pela tradição aos mongóis e tártaros (diz a lenda que Batu Khan jogava antes das batalhas; não há registro histórico que confirme). O tabuleiro tem 25 casas ligadas por linhas, num desenho assimétrico. Cada jogador tem 5 peças:

- move uma peça por turno, por uma linha, para uma casa ligada;
- captura entrando na casa da peça inimiga; quem captura é **promovido**;
- a peça que chega ao campo inimigo para ali; se estiver promovida, pode **repor** uma peça capturada.

**Jazir:** no Jazir as peças não recuam e existe a ligação extra entre as casas 21 e 22.

## O que o site faz

- Regras de Jarmo e Jazir aplicadas pelo motor (o site nunca mostra um lance ilegal).
- Série de 1, 2, 4 ou 8 partidas, trocando lados e quem começa, para ser justa com o tabuleiro assimétrico.
- Relógio opcional (3+2, 5+3, 10+5, 15+10 ou personalizado).
- Histórico de lances em notação estilo xadrez (`b1-a3`, `b1xa3`, `@c1`), desfazer e desistir.
- Em breve: jogar contra bots e um laboratório para criar e treinar bots.

## Rodar local

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest
npm run build
```

Cada push na `main` publica no GitHub Pages (`.github/workflows/pages.yml`).

## Estrutura

- `src/engine/`: motor puro em TypeScript (regras, tabuleiro em `board.json`), determinístico e pronto para bots.
- `src/`: interface em Vite + TypeScript + SVG, sem framework de UI.
- `docs/`: pesquisa de regras, variações, história e fontes ([índice](docs/index.md)).
