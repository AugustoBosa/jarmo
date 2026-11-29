# 08 Design

[← índice](index.md) · Sistema visual completo: [DESIGN.md](../DESIGN.md) · Produto: [PRODUCT.md](../PRODUCT.md) · História do tema: [03](03-historia.md)

## Direção

"Dentro da ger": o tabuleiro de madeira da Mitra posto dentro de uma ger mongol. Parede de feltro com treliça khana, viga e baús em laca vermelha, faixa azul khadag, verde-azulado para ação. Tema noite: feltro em sombra, laca e madeira acesas. Títulos em Marcellus SC, interface em Alegreya Sans. Cores, tokens e componentes: [DESIGN.md](../DESIGN.md).

## Contraste

- **Nenhum texto fica direto sobre a textura** (feltro com treliça). Todo texto vai num card liso (`.chest`, `.chest.head`, ou o fundo `--felt-2` do formulário de Nova série e do texto de Regras). Pedido do usuário: a textura atrapalha a leitura.
- Todo texto passa de 4,5:1 (WCAG AA) nos temas dia e noite; texto grande, 3:1. Medido em 2026-11-28 com varredura das 5 telas. Ao mudar uma cor ou criar uma tela, medir de novo e conferir que nenhum texto ficou sem card.

## Layout

- Desktop: a tela usa a largura toda e cabe sem rolar nos 6 tamanhos de [index](index.md#como-rodar-e-testar). Breakpoints de altura em 820px e 760px.
- Celular (≤ 860px): na partida, jogador de cima, tabuleiro, jogador de baixo, barra de ações, lances; botão Começar fixo no rodapé.
- Página de regras: cada aba cabe na tela; texto longo vira outra aba.

## Interação e acessibilidade

- Tocar ou arrastar a peça (ela "levanta"); soltar fora devolve a peça.
- Teclado: uma parada de Tab no tabuleiro; setas andam entre as casas (invertidas com o tabuleiro girado), Enter ou Espaço jogam, Esc solta a peça. Cada casa tem rótulo para leitor de tela.
- Estados não dependem só de cor: promovida tem anéis gravados; destino, captura e reposição têm formas diferentes.
- Respeita `prefers-reduced-motion`; animações desligáveis.

## Sons (lista fechada: não adicionar novos)

Sintetizados com Web Audio em `src/ui/sound.ts`, tom grave e volume baixo, desligáveis em Configurações. Todos ouvidos e aprovados pelo usuário.

| Situação | Nome |
|---|---|
| pegar a peça / soltar fora | `select` / `back` |
| lance / captura | `move` / `capture` |
| repor / não repor | `reenter` / `skip` |
| promoção / desfazer | `promote` / `undo` |
| começo de partida | `start` |
| fim com vencedor / empate / fim da série | `end` / `draw` / `series` |
| relógio nos últimos 10 s / 5 s | `tick` / `tickFinal` |

Próximo: [09 Arquitetura](09-arquitetura.md).
