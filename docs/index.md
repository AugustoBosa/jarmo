# Wiki do Jarmo / Jazir

Site estático (Vite + TypeScript + SVG) com o jogo de tabuleiro **Jarmo** e a variante **Jazir (Jasir)**, para duas pessoas no mesmo aparelho. Publicado em https://augustobosa.github.io/jarmo/ (cada push na `main` publica).

## Estado (2026-11-28)

| Fase | Estado |
|---|---|
| 1. Motor e funcionalidade | Pronta e validada pelo usuário |
| 2. Visual | Pronta; falta o usuário aprovar como final |
| 3. Bots | Ainda não começou (só depois do visual aprovado) |

O que está em aberto: [10 Roadmap](10-roadmap.md).

## Mapa

| Página | Conteúdo |
|---|---|
| [01 Visão geral](01-visao-geral.md) | O que é o site e o que ele faz hoje |
| [02 Regras do Jarmo](02-regras-jarmo.md) | A regra padrão, como o motor aplica |
| [03 História](03-historia.md) | Lenda, fundo histórico, o nome e o que se sabe do jogo |
| [04 Variações](04-variacoes.md) | As versões de regra do Jarmo e os presets do motor |
| [05 Jazir](05-jazir.md) | A variante sem recuo e os presets dela |
| [06 Tabuleiro](06-tabuleiro.md) | Geometria: 25 casas, 37 ligações, coordenadas |
| [07 Fontes](07-fontes.md) | De onde veio cada informação |
| [08 Design](08-design.md) | Direção visual, sons, layout e acessibilidade |
| [09 Arquitetura](09-arquitetura.md) | O código: pastas, módulos e testes |
| [10 Roadmap](10-roadmap.md) | Trabalho em aberto e ideias futuras |
| [11 Regras do projeto](11-regras-do-projeto.md) | Como trabalhar neste repo (fases, i18n, graphify) |
| [12 Decisões](12-decisoes.md) | Decisões de regra e de produto já tomadas |

Fora da wiki: [DESIGN.md](../DESIGN.md) (sistema visual) e [PRODUCT.md](../PRODUCT.md) (produto), lidos pela skill impeccable.

## Como rodar e testar

1. `npm install`
2. `npm run dev` (http://localhost:5173)
3. `npm test` e `npm run build` antes de cada commit.

Layout: toda tela cabe sem rolar em 1024×768, 1280×720, 1366×768, 1440×900, 1910×949 e 2560×1440. Medir `document.documentElement.scrollHeight` nesses tamanhos depois de mudar a interface.

## Cuidados

- Antes de dar push, `git fetch`: às vezes há commits feitos fora da sessão.
- O deploy do Pages às vezes falha com "No artifacts named github-pages" (erro do GitHub). Rode de novo o **workflow inteiro** (`gh run rerun <id>`), não só o job que falhou.
- Material de terceiros (PDFs, imagens de outros sites) não entra no repo.
- Todo texto visível passa por `tr('pt', 'en')`.
