---
name: Jarmo
description: O tabuleiro físico da Mitra posto dentro de uma ger mongol.
colors:
  felt: "#e9e1d1"
  felt-2: "#f3eee3"
  lattice: "#b98a52"
  lacquer: "#c4421b"
  lacquer-2: "#a83514"
  on-lacquer: "#fff4ea"
  on-lacquer-2: "#ffd9c4"
  khadag: "#24479e"
  teal: "#1f6f6a"
  teal-ink: "#145550"
  ink: "#1b1410"
  ink-2: "#5f5040"
  ink-3: "#8a7a66"
  mdf: "#cfa772"
  mdf-edge: "#b08654"
  burn: "#1b1410"
  piece-red: "#c81f35"
  piece-red-side: "#8e1222"
  piece-yellow: "#f1c83a"
  piece-yellow-side: "#b98d16"
  highlight: "#1f6f6a"
  danger: "#b3301a"
  night-felt: "#1d1713"
  night-felt-2: "#2a221c"
  night-ink: "#f1e7d7"
  night-ink-2: "#c7b59c"
  night-khadag: "#3b63c4"
  night-highlight: "#2aa197"
typography:
  display:
    fontFamily: "'Marcellus SC', 'Times New Roman', serif"
    fontSize: "clamp(44px, 7vw, 96px)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "0.02em"
  headline:
    fontFamily: "'Marcellus SC', 'Times New Roman', serif"
    fontSize: "clamp(26px, 2.6vw, 34px)"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "'Marcellus SC', 'Times New Roman', serif"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1.15
  brand:
    fontFamily: "'Marcellus SC', 'Times New Roman', serif"
    fontSize: "32px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.05em"
  body:
    fontFamily: "'Alegreya Sans', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.45
  label:
    fontFamily: "'Alegreya Sans', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.45
  clock:
    fontFamily: "'Alegreya Sans', system-ui, sans-serif"
    fontSize: "clamp(44px, 4.6vw, 72px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
rounded:
  sm: "6px"
  nav: "8px"
  control: "10px"
  door: "12px"
  chest: "14px"
  dialog: "16px"
  over: "18px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "22px"
  lg: "26px"
  gutter: "clamp(16px, 2.4vw, 32px)"
components:
  button:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "46px"
  button-primary:
    backgroundColor: "{colors.teal}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "46px"
  button-lacquer:
    backgroundColor: "{colors.on-lacquer}"
    textColor: "{colors.lacquer}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "46px"
  button-big:
    rounded: "{rounded.door}"
    padding: "0 26px"
    height: "58px"
  segment:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "46px"
  segment-checked:
    backgroundColor: "{colors.khadag}"
    textColor: "#ffffff"
  input:
    backgroundColor: "{colors.felt-2}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "46px"
  beam:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.on-lacquer}"
    height: "64px"
  beam-link-current:
    backgroundColor: "{colors.lacquer-2}"
    textColor: "{colors.on-lacquer}"
    rounded: "{rounded.nav}"
    padding: "9px 12px"
  chest:
    backgroundColor: "{colors.felt-2}"
    rounded: "{rounded.chest}"
    padding: "22px"
  chest-active:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.on-lacquer}"
  door:
    backgroundColor: "{colors.felt-2}"
    rounded: "{rounded.door}"
    padding: "18px 20px"
  door-main:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.on-lacquer}"
---

# Design System: Jarmo

## Overview

**Creative North Star: "Dentro da ger"**

O app é o tabuleiro de MDF da Mitra, com linhas pretas finas e casas em círculo, posto no chão de uma ger mongol. A parede é feltro claro com a treliça khana em diagonal; a viga do teto e os baús são de laca vermelha; uma faixa azul khadag corre sob a viga. Tudo o que não é tabuleiro é mobília da tenda: a navegação é a viga, os painéis são baús, as portas da home são tampas de baú.

A densidade é de mesa de jogo, não de painel de controle: poucos elementos, grandes, tocáveis (alvo mínimo 46px). A partida ocupa a tela inteira em três colunas (baú de Cima, tabuleiro, baú de Baixo). O jogador da vez é marcado mudando o baú inteiro para laca, não com um selo. À noite o feltro fica em sombra (#1d1713) e só a laca, a madeira e as peças continuam acesas, como sob a luz de um fogão.

O mundo recusa o "site de xadrez cinza com tabuleiro de madeira genérico" e o "tema mongol de cartão-postal": os ornamentos são poucos e estruturais (treliça no fundo, nó ulzii como divisor), nunca uma moldura de padrões.

**Key Characteristics:**
- Laca vermelha marca o lugar da vez e da ação principal; não é cor de fundo genérica.
- Verde-azulado (teal) é a única cor de ação e de destaque no tabuleiro.
- Azul khadag é faixa e seleção: a faixa sob a viga, o segmento escolhido, o ornamento ulzii.
- Tabuleiro e peças são objetos físicos (MDF, cilindros com lateral escura) e não mudam com o tema.
- Títulos em Marcellus SC, interface em Alegreya Sans.

## Colors

Paleta quente de tenda: feltro e madeira neutros, laca vermelha, um azul de faixa cerimonial e um verde-azulado de ação.

### Primary
- **Laca da Viga** (lacquer): viga do topo, baú do jogador da vez, porta principal da home, barra de ações no celular. A cor do "aqui e agora".
- **Laca Funda** (lacquer-2): item de navegação ativo dentro da viga.
- **Marfim sobre Laca** (on-lacquer) e **Pêssego sobre Laca** (on-lacquer-2): texto primário e secundário sobre laca.

### Secondary
- **Azul Khadag** (khadag): a faixa de 12px sob a viga, o ornamento ulzii dos baús, o segmento escolhido, a seleção de texto. À noite clareia (night-khadag).

### Tertiary
- **Verde-azulado de Ação** (teal / highlight): botão primário, anel de foco, alvo de lance, rota de captura, peça selecionada, último lance, linha "agora" do histórico, interruptores. À noite clareia (night-highlight).

### Neutral
- **Feltro** (felt) / **Feltro Claro** (felt-2): fundo da página / superfície dos baús, campos, diálogos.
- **Treliça** (lattice): a grade khana do fundo (opacidade .26 de dia, .12 à noite) e a barra de rolagem.
- **Tinta** (ink, ink-2, ink-3): texto principal, secundário e terciário/bordas de controle.
- **MDF** (mdf, mdf-edge) e **Queimado** (burn): placa, borda e as linhas/casas/coordenadas do tabuleiro.
- **Peças**: vermelho (piece-red, lateral piece-red-side) para Cima; amarelo (piece-yellow, lateral piece-yellow-side) para Baixo.
- **Perigo** (danger): relógio com pouco tempo, botão de desistir.

### Named Rules
**A Regra da Vez em Laca.** O jogador da vez é o baú que vira laca; nenhum outro baú, cartão ou faixa fica em laca durante a partida.

**A Regra de Uma Cor de Ação.** Tudo o que o jogador pode tocar ou acabou de acontecer no tabuleiro usa o verde-azulado. Vermelho e amarelo são das peças, laca é da vez; não usar nenhum deles como destaque de lance.

**A Regra da Madeira Acesa.** O tema noturno muda feltro, tinta, khadag e destaque; tabuleiro, peças e laca ficam iguais.

## Typography

**Display Font:** Marcellus SC (com Times New Roman, serif)
**Body Font:** Alegreya Sans (com system-ui, sans-serif), pesos 500, 700, 800

**Character:** Versaletes de inscrição para nomes e títulos, como letreiro entalhado; uma sans humanista e calorosa para tudo o que se lê e se toca.

### Hierarchy
- **Display** (400, clamp(44px, 7vw, 96px), 0.95): título da home e de páginas de leitura.
- **Headline** (400, clamp(26px, 2.6vw, 34px), 1.1): seções das regras, resultado da partida (até 46px).
- **Title** (400, 24px; nome do jogador 30px; rótulo de campo 22px): nomes nos baús, rótulos de preparação, portas da home.
- **Body** (500, 17px, 1.45): texto corrido; lead em clamp(18px, 1.6vw, 22px) com até 60ch; regras até 70ch.
- **Label** (700, 17px): botões, navegação, segmentos, histórico de lances.
- **Clock** (800, clamp(44px, 4.6vw, 72px), algarismos tabulares): relógio do jogador.

### Named Rules
**A Regra dos Números Tabulares.** Relógio, placar, histórico e cronograma usam `font-variant-numeric: tabular-nums`.

**A Regra do Letreiro.** Marcellus SC só em peso 400 e só para nomes e títulos; nunca em botões ou texto corrido.

## Layout

App de tela cheia em grade de três linhas: viga (mín. 64px), faixa khadag (12px), conteúdo. Margem lateral clamp(16px, 2.4vw, 32px) em tudo.

- **Regra geral:** toda tela usa a largura toda e cabe sem rolar no desktop (medido de 1024×768 a 2560×1440). Em duas colunas, cada bloco fica centrado na sua metade. Telas baixas (altura ≤ 820px e ≤ 760px) compactam baús, relógio e interruptores.
- **Partida:** três colunas `minmax(220px,.8fr) | auto | minmax(300px,1.2fr)` (histórico, tabuleiro, baús), travada na altura da viewport; o tabuleiro ocupa a altura útil (`aspect-ratio: 700/744`). Os baús são empilhados e crescem pelo conteúdo; o relógio fica na linha do nome.
- **Home, preparação, regras, configurações:** duas colunas (regras em colunas de texto de 280px); o painel lateral fica `sticky` no topo.
- **Celular (≤ 860px):** viga numa linha (sem o link Início). Na partida: baú de cima, tabuleiro, baú de baixo (trocam ao girar), barra de ações numa linha, lances. Baús em faixa com o relógio à direita. Portas da home em duas colunas; botão Começar fixo no rodapé; prévia das configurações logo abaixo do título.
- Ritmo de espaçamento: 6 / 12 / 22 / 26px.

## Elevation & Depth

Profundidade de objeto, não de interface: os baús e as portas têm uma sombra quente e baixa, como móveis no chão; o tabuleiro projeta uma sombra mais funda; diálogos e o resultado da partida flutuam com sombra escura e ampla. Peças têm lateral escura (cilindro), não sombra.

### Shadow Vocabulary
- **Sombra de baú** (`box-shadow: 0 10px 24px #3b221030`; noite `0 10px 28px #0008`): baús, portas da home.
- **Sombra do tabuleiro** (`filter: drop-shadow(0 16px 22px #3b221055)`): só o SVG do tabuleiro.
- **Sombra de sobreposição** (`0 24px 60px #0006` no resultado; `0 30px 80px #0008` em diálogos).

### Named Rules
**A Regra do Móvel no Chão.** Só baú, porta, tabuleiro e sobreposições têm sombra. Botões, campos e segmentos são planos, delimitados por borda de 2px.

## Shapes

Cantos suaves e crescentes com o tamanho do objeto: 6px (destaque no histórico, foco), 8px (navegação), 10px (controles), 12px (portas, notas, botão grande), 14px (baús), 16–18px (diálogo, resultado). O círculo é a forma do jogo: casas, peças, marcadores de cor e a coroa toono. Controles usam borda de 2px (currentColor ou ink-3). O nó ulzii (losango duplo em linha) é o único ornamento repetido, sempre como faixa de 22px em khadag mascarada.

## Components

### Buttons
Robustos e honestos: contorno quando secundários, cheios quando primários.
- **Shape:** cantos de 10px; altura mínima 46px; padding 0 18px; borda 2px.
- **Padrão:** fundo transparente, borda e texto na cor do contexto; hover com 10% da cor de fundo.
- **Primário:** fundo e borda teal, texto branco; hover escurece 15%.
- **Laca:** fundo marfim e texto laca, para ação sobre um baú em laca.
- **Perigo:** contorno na cor danger.
- **Grande:** 58px, 20px de letra, cantos de 12px.
- **Estados:** `:active` desce 1px; desabilitado com opacidade .45; foco com anel teal de 3px.

### Chips (segmentos)
- **Style:** rótulo de 46px, borda 2px ink-3, texto ink-2, cantos de 10px.
- **State:** escolhido vira khadag cheio com texto branco; foco com anel teal.

### Cards / Containers (baús)
- **Corner Style:** 14px.
- **Background:** feltro claro; o baú do jogador da vez vira laca (transição de .35s).
- **Shadow Strategy:** sombra de baú.
- **Internal Padding:** 22px (14px no celular).
- **Ornamento:** faixa ulzii de borda a borda em khadag; no baú da vez vira teal.

### Inputs / Fields
- **Style:** 46px, borda 2px ink-3, fundo feltro claro, cantos de 10px. Rótulo do campo em Marcellus SC 22px.
- **Interruptores:** checkbox nativo com `accent-color` teal, linha separada por borda de 2px.

### Navigation (viga)
- **Style:** faixa em laca com a marca em Marcellus SC 32px, links em 700 pêssego; hover com véu branco 10%; atual em laca funda. À direita, a coroa toono com o progresso da série e o placar. No celular os nomes somem e a viga quebra linha.

### Tabuleiro da Mitra
Placa MDF com borda mais escura, linhas de 2.6px em "queimado" (tracejadas 8/8 nas ligações exclusivas do Jazir), casas como furos circulares com aro, coordenadas a–e / 1–5 na borda. Peças são cilindros: tampo na cor da peça, lateral mais escura; a coroa de promoção aparece em escala. Seleção, alvos (círculo cheio que surge com `pop` .25s), alvo de captura (aro tracejado) e último lance usam teal. A peça desliza .38s `cubic-bezier(.2,.8,.2,1)`; virar o tabuleiro gira .6s. Ao arrastar, a peça "levanta": sobe 12px, cresce 14% e a sombra se afasta (.2s); solta fora de um destino, volta ao lugar.

### Sons
Sintetizados com Web Audio em `src/ui/sound.ts`: batidas de madeira (lances) e sinos suaves (promoção, começo e fim), tom grave e volume baixo, desligáveis em Configurações. Lista fechada; ver [docs/14](docs/14-estado-fase2.md).

### Portas da home
Tampas de baú em grade de duas colunas: título Marcellus 22px, descrição 15px ink-2; a porta principal ocupa a linha inteira em laca com título de 30px. Hover sobe 2px.

## Do's and Don'ts

### Do:
- **Do** marcar o jogador da vez trocando o baú inteiro para laca (#c4421b) com texto marfim.
- **Do** usar teal para toda ação e todo destaque de lance, inclusive o anel de foco de 3px.
- **Do** manter alvos de toque com no mínimo 46px.
- **Do** passar movimento pelo interruptor `data-motion='off'` e respeitar `prefers-reduced-motion`.
- **Do** manter tabuleiro, peças e laca iguais no tema noturno; só feltro, tinta, khadag e destaque mudam.

### Don't:
- **Don't** usar vermelho ou amarelo das peças como cor de interface além dos marcadores de lado.
- **Don't** pôr sombra em botões, campos ou segmentos; só móveis (baús, portas, tabuleiro) e sobreposições têm sombra.
- **Don't** espalhar padrões mongóis como moldura; os ornamentos são só a treliça do fundo e a faixa ulzii.
- **Don't** usar Marcellus SC em botões, texto corrido ou números do relógio.
