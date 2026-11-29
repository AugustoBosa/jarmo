# Jarmo / Jazir — regras do projeto

Site com o jogo de tabuleiro Jarmo e a variante Jazir (Jasir). Wiki completa em `docs/`: **comece por `docs/index.md`** (estado e mapa) e `docs/10-roadmap.md` (trabalho em aberto). Regras detalhadas deste arquivo: `docs/11-regras-do-projeto.md`; decisões tomadas: `docs/12-decisoes.md`.

## Regras do projeto

1. **Idioma de trabalho:** pt-BR (conversa, docs, commits). Código e identificadores em inglês.
2. **Ordem das fases (não pular):**
   1. **Motor e funcionalidade.** Foco total no engine; visual só um scaffold básico para funcionar.
   2. **Visual.** Só depois de o funcionamento ser confirmado pelo usuário.
   3. **Bots.** Só depois do visual finalizado.
3. **Bots fazem parte deste repo**, com **página dedicada** ao desenvolvimento e treinamento. O motor é puro (sem DOM) para os bots o reutilizarem.
4. **Tradução (i18n):** agora **PT-BR e inglês** (`tr('pt', 'en')`, seletor em Configurações, detecta o navegador). Outros idiomas só depois da validação do todo, no modelo do repo `../dog_chair` (`app/src/i18n.ts`, `app/src/locales/`, `app/scripts/i18n-chaves.mjs`). Todo texto visível passa por `tr()` (ver `docs/11-regras-do-projeto.md`).
5. **graphify:** manter o grafo atualizado a cada commit, com **subagentes Haiku** (`model: haiku`) na extração semântica. `graphify-out/` fica no `.gitignore` (grafo local).
6. Não publicar nada (GitHub Pages incluído) sem o usuário pedir. Não criar Artifacts sem pedir.
7. Mudanças mínimas e testáveis (skills `karpathy-guidelines` e `ponytail`).

## graphify

This project will have a knowledge graph at graphify-out/ (criar após `git init` e primeiro commit).

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` and `graphify explain "<concept>"` for focused questions.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- After modifying code, run `graphify update .` (AST-only). O hook `post-commit` (`graphify hook install`) faz isso a cada commit.
- **A cada commit** que mude código ou documentos (`docs/`, `README.md`), rode também `/graphify . --update` usando **subagentes Haiku** (`model: haiku`) para a extração semântica.

<!-- regras-globais -->
## Regras globais (graph, idiomas, skill)
- **Graph (graphify):** manter `graphify-out/` sempre atualizado, **com LLM Haiku 5.5** (`claude-haiku-5-5`): extração semântica de docs por subagentes `model: haiku` e nomes de comunidades via `GRAPHIFY_CLAUDE_CLI_MODEL=claude-haiku-5-5 graphify label . --backend=claude-cli --missing-only`. Consultar o grafo antes de abrir arquivos.
- **A cada commit:** atualizar o graph (`graphify update . --force`, o hook `pre-commit` faz isso; se faltar, rodar à mão) e atualizar as traduções afetadas pela mudança (se este projeto tem tradução). Não pular com `--no-verify`.
- **Idiomas:** durante o desenvolvimento, só **pt-BR e inglês**. Depois que o projeto estiver validado e finalizado, completar os **6 idiomas** (pt, en, de, es, fr, it) no modelo do repo `../dog_chair` (`app/src/i18n.ts`, `app/src/locales/`).
- **Skill obrigatória:** invocar `one-skill-to-rule-them-all` no início de toda sessão de trabalho.
