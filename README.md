# Jarmo and Jazir: Mongolian board game online
[![en](https://img.shields.io/badge/lang-en-red.svg)](README.md) [![pt-br](https://img.shields.io/badge/lang-pt--br-green.svg)](README.pt-br.md)

Play **Jarmo** and its variant **Jazir** in your browser, free, with nothing to install and no sign-up. Two people play on the same device (hot-seat), on desktop or mobile.

**Play now:** https://augustobosa.github.io/jarmo/

> The interface is in Brazilian Portuguese for now; all text goes through `tr()` so translations can be added.

## What is Jarmo

Jarmo is an abstract strategy game for 2 players, traditionally linked to the Mongols and Tatars (legend says Batu Khan played it before battles; no historical record confirms this). The board has 25 points joined by lines in an asymmetric layout. Each player has 5 pieces:

- move one piece per turn, along a line, to a connected point;
- capture by moving onto an enemy piece; the capturing piece is **promoted**;
- a piece that reaches the enemy home row stays there; if it is promoted, its owner may **bring back** a captured piece.

**Jazir:** in Jazir pieces cannot move backwards and there is an extra link between points 21 and 22.

## Features

- Jarmo and Jazir rules enforced by the engine (the site never shows an illegal move).
- Series of 1, 2, 4 or 8 games, swapping sides and who starts, to keep the asymmetric board fair.
- Optional clock (3+2, 5+3, 10+5, 15+10 or custom).
- Move history in chess-like notation (`b1-a3`, `b1xa3`, `@c1`), undo and resign.
- Coming soon: play against bots and a lab to build and train bots.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest
npm run build
```

Every push to `main` deploys to GitHub Pages (`.github/workflows/pages.yml`).

## Structure

- `src/engine/`: pure TypeScript engine (rules, board in `board.json`), deterministic and ready for bots.
- `src/`: Vite + TypeScript + SVG interface, no UI framework.
- `docs/`: research on rules, variants, history and sources, in Portuguese ([index](docs/index.md)).
