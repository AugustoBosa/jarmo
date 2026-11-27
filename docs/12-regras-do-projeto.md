# 12 Regras do projeto

[← índice](index.md) · Execução: [11](11-plano-de-execucao.md) · Roadmap: [10](10-roadmap.md) · Arquitetura: [09](09-arquitetura.md)

Regras de trabalho definidas pelo usuário em 2026-11-27. Resumo também em `CLAUDE.md` (raiz do repo).

## 1. graphify com Haiku, atualizado a cada commit

- Manter `graphify-out/` atualizado **a cada commit**, com **LLM Haiku** na extração semântica.
- Como o repo `dog_chair` faz (modelo): hook `post-commit` instalado por `graphify hook install` (só código, AST, **sem LLM**, sequencial no Windows); quando o commit muda documentos, roda `/graphify . --update` com **subagentes Haiku** (`model: haiku`). `graphify-out/` no `.gitignore` (grafo local por máquina).
- Aqui: o hook cobre o código; a extração semântica (docs, wiki) é feita por Haiku via `/graphify . --update` **após cada commit**. Um hook shell não chama LLM sozinho; a regra fica em `CLAUDE.md` para a sessão cumprir.
- Pré-requisito: o repo **ainda não é git**. Passos: `git init` → primeiro commit → `graphify hook install` → `/graphify .` (Haiku) → conferir `graphify-out/`.

## 2. Internacionalização (modelo: `dog_chair`)

Repo de referência: `C:\Users\augus\Desktop\augusto\projects\dog_chair` (em `app/`). Como funciona lá:

| Peça | Arquivo (dog_chair) | O que faz |
|---|---|---|
| Função `tr(pt, en, vars?)` | `src/i18n.ts` | **PT e EN inline no ponto de uso**; os demais idiomas vêm de catálogos indexados pela **frase em inglês**, caindo no inglês se faltar. Marcadores `{n}`. |
| Lista de idiomas | `IDIOMAS` em `src/i18n.ts` (código, nome, bcp47, país) | Somar idioma = 1 arquivo em `locales/` + 1 import + 1 linha em `IDIOMAS`. |
| Catálogos | `src/locales/{es,fr,de,it}.ts` | `{ 'English phrase': 'tradução' }` |
| Detecção | `detectar()` | idioma salvo > idioma do navegador (só prefixo, ex.: pt-PT→pt) > inglês, com seletor destacado se não suportado. |
| Persistência | `localStorage` com chave própria | Trocar idioma recarrega a página (simples). |
| Varredura | `scripts/tr-scan.mjs` | Acha todas as chamadas `tr('pt','en')` no código. |
| Faltantes | `scripts/i18n-chaves.mjs` (`npm run i18n:faltando [idioma]`, `--json` = insumo para traduzir) | Lista frases sem tradução por idioma. |
| Teste | `src/i18n.test.ts` | Detecção, traduções no motor e **completude dos catálogos**. |

### Regras para o Jarmo

1. **Fase inicial: só PT-BR.** Nada de catálogos até o usuário validar. Mas **todo texto visível** (UI, mensagens do motor, nomes de presets, textos da home) já nasce dentro de `tr()`, para não precisar caçar strings depois.
2. Decisão de forma a confirmar na implementação: o modelo do dog_chair guarda **pt + en inline**. Como aqui o início é só PT-BR, usar `tr('pt', 'en')` com o inglês já preenchido **ou** `tr('pt')` e gerar o EN depois. **Preferência: preencher o EN já no início** (barato, evita retrabalho) mas só PT é exibido e validado.
3. **Textos do motor** (motivos de lance ilegal, nome de preset, resultado) devem ser **chaves/dados**, não frases soltas: a UI traduz. Assim o motor continua puro e reutilizável pelos bots.
4. Expansão (depois da validação do PT-BR): EN primeiro, depois es, fr, de, it e os demais, seguindo o procedimento do dog_chair (`i18n:faltando --json` como insumo).
5. Conteúdo longo (história, guia na home, tabela de variações): decidir se vai em `tr()` ou em arquivos por idioma (`content/pt/*.md`); texto longo costuma ficar melhor em arquivos por idioma.
6. Teste de completude no Vitest, como no dog_chair, quando houver o 2º idioma.

## 3. Ordem das fases

| Fase | Foco | Visual | Saída |
|---|---|---|---|
| **1. Motor** | Engine, regras, presets, testes; modo de jogo funcionando | **Scaffold mínimo** (SVG simples, sem estilo, sem tema) só para provar o funcionamento | Usuário **confirma** o funcionamento |
| **2. Visual** | Tema "estepe mongol épico", home, guia, história, responsivo, i18n expandido | Completo | Visual **finalizado** |
| **3. Bots** | Desenvolvimento e treinamento (abaixo) | Página dedicada | Bots jogáveis |

O tema épico ([08](08-design-visual.md)) e a home completa só entram na fase 2. Na fase 1 a home pode ser uma página simples com o guia mínimo.

## 4. Bots no repo, com página dedicada

- Os bots são **parte do projeto** (não repo separado).
- **Página dedicada ao desenvolvimento e treinamento** dos bots (ex.: `/bots`): escolher preset e lado, bot vs bot, bot vs humano, rodar lotes de partidas, ver estatísticas (vitórias por lado, pontos médios, duração), **comparar presets** (qual versão das regras é mais equilibrada) e treinar/ajustar.
- Requisitos do motor desde a fase 1: **determinístico** (RNG com semente injetável), **estado serializável**, `legalMoves/applyMove/undo/score` puros, **headless** (rodar em Node/worker sem DOM). Isso permite simulação em massa.
- Abordagens a avaliar na fase 3 (de [10](10-roadmap.md)): aleatório → heurísticas → minimax/alfa-beta → MCTS → aprendizado por reforço/self-play. Treinar em Web Worker ou script Node; persistir modelos/avaliações em arquivo.
- A página de bots segue as mesmas regras de i18n.

## 5. Regras gerais já em vigor

pt-BR; sem Artifacts; sem publicar sem pedir; worktrees só em `<repo>/.claude/worktrees/<nome>`; mudanças mínimas e testáveis.
