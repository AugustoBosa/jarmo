# 06 Tabuleiro

[← índice](index.md) · Regras: [02](02-regras-jarmo.md) · Jazir: [05](05-jazir.md) · Código: `src/engine/board.json`, `src/engine/board.ts`

## Resumo

- Grade **5×5 = 25 casas**, ligadas por **37 linhas** retas. Cruzamentos de linhas não são casas.
- **Grafo único**, visto de lados opostos pelos dois jogadores. É assimétrico: só 30 das 37 ligações coincidem girando 180°, e 26 de 37 no espelho.
- Jazir: uma ligação a mais, `21`–`22`.
- Fonte da geometria: o PDF vetorial do Instituto Ludosofia (linhas extraídas como segmentos exatos). Conferida contra o tabuleiro físico e o ocastudios; definitiva.

## Coordenadas

| Onde | Formato | Exemplo |
|---|---|---|
| Motor | `rc` = linha 0–4 (0 = fileira inicial de Cima), coluna 0–4 | `21` |
| Tela e notação | coluna a–e, fileira 1–5 de baixo para cima (`square()` em `src/engine/notation.ts`) | `21` = `b3` |

## Adjacência (motor, `rc`)

| | col 0 | col 1 | col 2 | col 3 | col 4 |
|---|---|---|---|---|---|
| **linha 0** (inicial, Cima) | 12, 21 | 13, 20 | 10, 14, 21 | 11, 24 | 12, 23 |
| **linha 1** | 02, 22 | 03, 12, 21, 23 | 00, 04, 11, 13, 31 | 01, 12, 23, 34 | 02, 22 |
| **linha 2** | 01, 41 | 00, 02, 11, 31, 33, 40 | 10, 14, 30, 43 | 04, 11, 13, 33, 42, 44 | 03, 32 |
| **linha 3** | 22, 42 | 12, 21, 32, 43 | 24, 31, 33, 40, 44 | 21, 23, 32 | 13, 42 |
| **linha 4** (inicial, Baixo) | 21, 32 | 20 | 23, 30, 34 | 22, 31 | 23, 32 |

## Observações

- Graus de 1 (casa 41, só liga a 20) a 6 (casas 21 e 23). O jogo gira em torno das casas centrais.
- Só 8 ligações ortogonais curtas; o resto são diagonais longas.
- Nenhuma ligação une duas casas da mesma fileira inicial, nem a linha 0 direto à linha 4.

## No motor e na tela

- `neighbors(n, jasirEdge)` monta a adjacência; `forwardDelta` diz se um lance avança (usado no Jazir).
- `src/ui/board.ts` desenha o tabuleiro em SVG; `pos(n)` converte casa em coordenada.

Próximo: [07 Fontes](07-fontes.md).
