# 11 Regras do projeto

[← índice](index.md) · Roadmap: [10](10-roadmap.md) · Arquitetura: [09](09-arquitetura.md) · Resumo em [CLAUDE.md](../CLAUDE.md)

## 1. Idioma de trabalho

pt-BR na conversa, nos docs e nos commits. Código e identificadores em inglês.

## 2. Ordem das fases

| Fase | Foco | Termina quando |
|---|---|---|
| 1. Motor | regras, presets, testes, UI mínima | usuário confirmou (feito) |
| 2. Visual | tema, layout, acessibilidade, PT/EN | usuário aprova o visual |
| 3. Bots | bots e página de treino | — |

## 3. Bots no repo

Os bots fazem parte deste repo, com página dedicada ([10](10-roadmap.md)). O motor continua puro (sem DOM, determinístico, serializável) para os bots usarem.

## Internacionalização

- `tr('pt', 'en', vars?)` em `src/i18n.ts`: português e inglês escritos no ponto de uso; marcadores `{n}`.
- Idioma escolhido em Configurações (`settings.lang`): `auto` segue o navegador (`pt*` = português, resto = inglês). Trocar recarrega a página.
- Todo texto visível passa por `tr()`. Textos do motor são chaves ou dados; a UI traduz.
- **Agora só PT e EN.** Outros idiomas depois da validação do todo, no modelo do repo `../dog_chair` (`app/src/i18n.ts`, `app/src/locales/`, `app/scripts/i18n-chaves.mjs`): catálogos indexados pela frase em inglês e teste de completude.

## 4. graphify

- `graphify-out/` fica no `.gitignore` (grafo local).
- O hook `post-commit` (`graphify hook install`) atualiza a parte de código (AST) a cada commit.
- A cada commit que mude código ou documentos, rodar também `/graphify . --update` com **subagentes Haiku** (`model: haiku`) na extração semântica.

## 5. Gerais

- Não publicar nada sem o usuário pedir (o deploy do Pages a cada push na `main` já foi pedido).
- Não criar Artifacts sem pedir.
- Worktrees só em `<repo>/.claude/worktrees/<nome>`.
- Mudanças mínimas e testáveis (skills `karpathy-guidelines` e `ponytail`).
- `npm test` e `npm run build` antes de cada commit.

Próximo: [12 Decisões](12-decisoes.md).
