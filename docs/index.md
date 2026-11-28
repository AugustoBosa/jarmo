# Wiki do projeto Jarmo / Jazir

Projeto: site estático (Vite + TypeScript) com o jogo de tabuleiro **Jarmo** e a variante **Jazir (Jasir)** em 2D, vista de cima, para 2 humanos no mesmo PC (ou 1 pessoa controlando os dois lados). Bots ficam para a fase 3, depois do visual (fase 2).

> Pesquisa feita em 2026-11-27. Fases 1 e 2 implementadas depois; o estado atual está em [14](14-estado-fase2.md).

## Mapa

| Página | Conteúdo |
|---|---|
| [01 Visão geral](01-visao-geral.md) | O que é o jogo, escopo do projeto, decisões já tomadas |
| [02 Regras do Jarmo](02-regras-jarmo.md) | Regras-núcleo, em passos |
| [03 História e tema](03-historia-e-tema.md) | Lenda de Batu Khan, origem real provável, tema visual |
| [04 Variações do Jarmo](04-variacoes.md) | **Tabela comparando todas as versões de regras** |
| [05 Jazir / Jasir](05-jasir-jazir.md) | Variante sem recuo, todas as versões, tabelada |
| [06 Tabuleiro](06-tabuleiro.md) | Geometria, imagens de referência, como extrair as linhas |
| [07 Fontes](07-fontes.md) | Links de tudo que foi consultado |
| [08 Design visual](08-design-visual.md) | Direção de arte e UI |
| [09 Arquitetura](09-arquitetura.md) | Plano técnico: motor, presets, UI, testes |
| [10 Roadmap](10-roadmap.md) | Ordem de trabalho, fase 1 (humanos) e fase 2 (bots) |
| [11 Plano de execução](11-plano-de-execucao.md) | **Comece por aqui na próxima sessão**: decisões, presets, passos |
| [12 Regras do projeto](12-regras-do-projeto.md) | graphify+Haiku por commit, i18n (modelo dog_chair), ordem das fases, bots com página própria |
| [13 Plano da fase 1](13-plano-fase1.md) | Plano executado da fase 1 |
| [14 Estado da fase 2](14-estado-fase2.md) | **Handoff atual (2026-11-28)**: o que está pronto, sons, como testar, cuidados |
| [99 Lacunas e dúvidas](99-lacunas-e-duvidas.md) | Decisões do usuário e o que NÃO foi confirmado |

## Decisões do usuário (já fechadas)

1. Stack: **Vite + TypeScript**, sem framework de UI.
2. Regras: **não escolher uma versão**. Implementar todas como presets configuráveis; o usuário compara jogando. Ver [04](04-variacoes.md) e [05](05-jasir-jazir.md).
3. Geometria do tabuleiro: **extraída** (37 arestas, [data/board-edges.json](data/board-edges.json), ver [06](06-tabuleiro.md)). Falta só conferir a linha pontilhada do Jazir e 2-3 diagonais.
4. Página inicial com guia do jogo e história.
5. Idioma do site e dos docs: pt-BR.
6. **Ordem das fases:** motor/funcionalidade (visual só scaffold básico) → confirmação → visual → bots. Bots fazem parte do repo, com **página dedicada** a desenvolvimento e treinamento. Ver [12](12-regras-do-projeto.md).
6b. **i18n** em vários idiomas (modelo `dog_chair`), começando só por PT-BR até validação. **graphify** com Haiku atualizado a cada commit ([12](12-regras-do-projeto.md)).
7. Hospedagem: **GitHub Pages**. Tema: estepe mongol épico. Série: alterna quem começa. Girar tabuleiro: opção, padrão desligada. Regras fechadas e pendentes: [99](99-lacunas-e-duvidas.md#decisões-do-usuário-2026-11-27).
