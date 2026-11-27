# 06 Tabuleiro

[← índice](index.md) · Regras: [02](02-regras-jarmo.md) · Jasir: [05](05-jasir-jazir.md) · Dúvidas: [99](99-lacunas-e-duvidas.md)

## Resumo

- Grade **5 x 5 = 25 casas** (círculos). Linha 0 = fileira inicial do jogador de **cima**; linha 4 = fileira inicial do jogador de **baixo**; colunas 0 a 4 da esquerda para a direita.
- As casas se ligam por **37 arestas** (linhas retas); cruzamentos de linhas **não** são casas.
- **Grafo único.** O PDF da Ludosofia diz: *"cada nova partida permite usar qualquer lado do tabuleiro"*. Os dois jogadores veem **o mesmo grafo**, de lados opostos; é assimétrico porque o grafo **não** é simétrico por rotação de 180° (só 30 de 37 arestas coincidem) nem por espelho (26 de 37). Hipótese anterior de "dois conjuntos de linhas" está **descartada**.
- Jasir: o ocastudios acrescenta uma **ligação pontilhada** entre as duas casas com círculo ([05](05-jasir-jazir.md)).

## Dados prontos para o motor

**[data/board-edges.json](data/board-edges.json)** (37 arestas + `jasirEdges`). Extraído do **PDF vetorial** da Ludosofia ([ref/ludosofia-jarmo-para-imprimir.pdf](ref/ludosofia-jarmo-para-imprimir.pdf), fonte: <https://ludosofia.com.br/wp-content/uploads/2019/09/jarmo_para_imprimir.pdf>) com PyMuPDF `get_drawings()`: as linhas são segmentos exatos, o que elimina o erro de ler imagem. Scripts para reproduzir: [data/extract-board.py](data/extract-board.py) e [data/map-edges.py](data/map-edges.py) (entrada [data/ludosofia-raw.json](data/ludosofia-raw.json)).

Conferência visual: [img/ludosofia-pagina.png](img/ludosofia-pagina.png) (PDF original) x [img/board-reconstruido.png](img/board-reconstruido.png) (grafo reconstruído). Batem. Também batem as verticais e horizontais curtas com o [board.png do ocastudios](img/board.png).

### Adjacência (linha `r`, coluna `c`, escrita `rc`)

| | col 0 | col 1 | col 2 | col 3 | col 4 |
|---|---|---|---|---|---|
| **linha 0** (inicial, cima) | 12, 21 | 13, 20 | 10, 14, 21 | 11, 24 | 12, 23 |
| **linha 1** | 02, 22 | 03, 12, 21, 23 | 00, 04, 11, 13, 31 | 01, 12, 23, 34 | 02, 22 |
| **linha 2** | 01, 41 | 00, 02, 11, 31, 33, 40 | 10, 14, 30, 43 | 04, 11, 13, 33, 42, 44 | 03, 32 |
| **linha 3** | 22, 42 | 12, 21, 32, 43 | 24, 31, 33, 40, 44 | 21, 23, 32 | 13, 42 |
| **linha 4** (inicial, baixo) | 21, 32 | **20** | 23, 30, 34 | 22, 31 | 23, 32 |

Observações do grafo:

- Graus: de **1** (casa 41, só liga a 20) a **6** (casas 21 e 23). Mobilidade muito desigual: o jogo gira em torno dessas "casas-hub" (21, 23, 12, 32, 13).
- As arestas **ortogonais curtas** são só 8: `11-12`, `12-13`, `31-32`, `32-33` (horizontais) e `11-21`, `21-31`, `13-23`, `23-33` (verticais). Todo o resto são **diagonais longas** (saltos de 2 colunas x 1 linha, ou 1 x 2, etc.).
- **Nenhuma aresta liga duas casas da mesma fileira inicial**, e nenhuma liga linha 0 a linha 4 diretamente.
- A casa 41 só sai para 20; 20 liga a 01 e 41.

### Exemplo de leitura

`edges` está em pares `[[r,c],[r,c]]`. Ex.: `[[0,0],[1,2]]` = a casa do canto superior esquerdo liga à casa da linha 1, coluna 2.

## Imagens de referência

| Arquivo | Origem | Uso |
|---|---|---|
| [img/ludosofia-pagina.png](img/ludosofia-pagina.png) | página da Ludosofia (PDF, 1 página A4 paisagem) | **tabuleiro de referência**, peças azuis (cima) e amarelas (baixo) |
| [img/board-reconstruido.png](img/board-reconstruido.png) | gerado pelo script | conferência |
| [img/board.png](img/board.png) | `http://www.ocastudios.com/classics/jarmo/manual/board.png` (221x243) | tabuleiro ocastudios, mesma estrutura |
| [img/jasir-board.png](img/jasir-board.png) | `.../manual/jasir-board.png` (420x325, **girado 90°**) | mostra a linha pontilhada e o espaço de peças vivas capturadas |
| [img/states.png](img/states.png) | `.../manual/states.png` | face comum e face promovida (coroa de louros) |

O **PDF do ocastudios** (`Classics-Jarmo-0-1-0-EN.pdf`, 8 páginas) foi baixado e é **raster** (imagens embutidas, sem vetores), então **não serve** para extrair arestas; só o texto da página 3 tem as regras.

## Decisão do usuário (2026-11-27)

**O tabuleiro é o mesmo** para Jarmo e Jasir; as arestas extraídas são **definitivas**. O que muda entre as variantes é **só a regra de movimento** (e a ligação pontilhada `21`—`22` do Jasir). As pendências abaixo ficam **encerradas**, mantidas só como histórico.

## Pendências do tabuleiro (encerradas)

1. **Linha pontilhada do Jasir** (`jasirEdges`): pela imagem do ocastudios é entre as duas casas com círculo, na **linha 2, colunas 1 e 2** (`21`—`22`). **Não verificado** no PDF (que é raster). Confirmar medindo a posição dos círculos em [img/jasir-board.png](img/jasir-board.png).
2. **Orientação do ocastudios x Ludosofia:** a estrutura (horizontais nas linhas 1 e 3, verticais nas colunas 1 e 3) é a mesma. Não comparei **todas** as diagonais com o `board.png` (resolução baixa). Se o usuário tiver o tabuleiro físico, vale conferir 2 ou 3 diagonais.
3. **Qual lado fica "embaixo"** em cada fonte (verde/amarelo/azul) não importa para as regras; só para a UI.

## Uso no motor

- Montar `adj[node] = vizinhos` a partir de `edges` (não direcionadas). No Jasir, juntar `jasirEdges`.
- No Jasir, "frente/lado" = não diminuir a "fileira" **do ponto de vista do jogador** (para o jogador de cima, avançar = aumentar `r`; para o de baixo, diminuir `r`). Ver [09](09-arquitetura.md).
- Mão dupla na UI: **não girar** o tabuleiro por padrão no hot-seat; oferecer opção "girar a cada turno".

Próximo: [07 Fontes](07-fontes.md).
