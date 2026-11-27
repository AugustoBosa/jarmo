# 08 Design visual

[← índice](index.md) · Tema: [03](03-historia-e-tema.md) · Tabuleiro: [06](06-tabuleiro.md)

> Direção de arte **proposta**, ainda sem validação do usuário.

## Conceito

"Mesa de campanha do Khan": o tabuleiro como mapa/feltro de estepe visto de cima, com as linhas de ligação como **rotas/trilhas** e as casas como **pontos de acampamento**. Cada fileira inicial é um **acampamento** (yurts/tendas).

## Paleta

- Verde-estepe e **dourado** como cores dos dois exércitos (iguais às peças do ocastudios).
- Fundo: couro/feltro escuro, areia, tons terrosos; vermelho-ocre para destaque de captura.
- Contraste mínimo AA; estados **não** podem depender só de cor (usar forma/ícone): peça promovida com **coroa de louros** (como `states.png`).

## Tipografia

Display com serifa marcada/estilo "manuscrito épico" para títulos; texto de leitura sem serifa legível. Fontes via Google Fonts ou locais (decidir).

## Elementos do jogo (SVG)

- Casas: quadrados arredondados (como no desenho original), cinza-claro vazio.
- Linhas: finas, cinza; **linha pontilhada** especial no Jazir.
- Peças: cavaleiro-arqueiro (ícone), duas faces; peça no campo inimigo com marcador de "parada".
- **Destaques:** peça selecionada, casas de destino legais (anel), capturas (anel vermelho), último lance.
- **Painel lateral:** de quem é a vez, placar da partida (2/1), placar da série, peças capturadas/vivas fora do tabuleiro (necessário no Jazir), histórico de lances, botão desfazer, regras ativas.
- Responsivo: tabuleiro em `viewBox` fixo, escala com a janela; precisa funcionar em celular em pé.

## Home (guia + história)

Seções: **Hero** (título, botão "Jogar"), **Como jogar** (passos ilustrados com mini-tabuleiro), **Jarmo x Jazir**, **Versões das regras** (resumo da tabela [04](04-variacoes.md)), **História** (separar *lenda* e *o que sabemos*), **Fontes**.

## Acessibilidade

Navegação por teclado para escolher peça e destino; textos alternativos; respeitar `prefers-reduced-motion`; modo daltônico (formas diferentes além de cor).

Próximo: [09 Arquitetura](09-arquitetura.md).
