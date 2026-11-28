# 99 Lacunas e dúvidas

[← índice](index.md)

O que **não** foi confirmado. Resolver antes (ou durante) a implementação.

## Decisões do usuário (2026-11-27)

| # | Decisão | Vale para |
|---|---|---|
| 4 | Promovida/marcada no campo inimigo **sem capturada**: **o direito fica guardado**; quando uma peça sua for capturada depois, repõe (se a promovida ainda estiver no campo) | presets Jarmo |
| 5 | **Sem casa livre** na 1ª fileira: reposição **espera sem gastar turno** até abrir casa | presets Jarmo |
| 9 | Repetição padrão: **bloqueia na 3ª vez seguida** (não repetir o mesmo vai-e-volta mais de 2x). Os outros estilos (4 turnos, encerra jogo) continuam como flags de presets específicos | padrão |
| 10 | "Não se captura na 1ª fileira" (Jasir OCA): **fileira inicial própria** da peça é protegida (salvo se o oponente não tem outro lance legal); campo inimigo continua capturável. Texto em [05](05-jasir-jazir.md#regra-em-análise-primeira-fileira) | Jasir OCA |
| 15 | Série: **alterna sempre** quem começa (no 1º jogo, sorteio) | todos |
| 11 | Jazir: peças "vivas" fora do tabuleiro **não contam para nada** (nem fim, nem pontos) — 2026-11-27 | Jazir |
| 12 | Jogador **sem lance legal**: a partida **termina** (`no-moves`) e conta pontos; vence o oponente quando o preset decide por "quem fechou". Cada ocorrência é registrada (`console.warn('[jarmo] no-moves', estado)`) para entender quando acontece — 2026-11-27 | todos |
| 13 | Jazir: diagonais que **avançam** fileira são válidas; proibido só diminuir a fileira do ponto de vista do dono — 2026-11-27 | Jazir |
| — | Repetição por peça: conta os lances seguidos do jogador que são vai-e-volta da mesma peça na mesma aresta. **Adotado (2026-11-28): o 5º lance de vai-e-volta é bloqueado** (regra BrainKing; vale também nos presets ocastudios). BEAD = 1 (não volta logo) e LUDOS (encerra quando os dois chegam a 4) ficam só nos presets deles | presets |
| — | **Regra padrão do jogo (2026-11-28):** Jarmo = BrainKing/Ludosofia (`jarmo-brainking`), Jazir = ocastudios (`jasir-oca`). A tela mostra só esses dois; os outros presets ficam no motor para os bots compararem. Quem começa: sorteio por padrão, com opção de escolher o jogador | todos |
| — | **Reposição opcional no Jarmo padrão (2026-11-28):** o jogador pode não repor e manter a peça promovida; o direito fica guardado e é oferecido de novo nos turnos seguintes | Jarmo |
| — | **Fase 2 visual (2026-11-28):** direção "Dentro da ger" (tabuleiro da Mitra + estepe mongol, com tema noite), escolhida entre protótipos do impeccable; série 1/2/4/8 (padrão 4) equilibrada; placar 1/½ com desempate por pontos; relógio opcional; desistir; notação a–e/1–5 com histórico visível | todos |
| — | **Reposição sempre no fim do turno, depois do lance (2026-11-28):** dispara assim que a promovida chega à última fileira (se houver peça fora); com direito guardado, é oferecida no fim de cada turno seguinte do dono. Nunca no início do turno | Jarmo |
| — | Girar tabuleiro: **opção no painel, padrão desligada** | UI |
| — | Hospedagem: **GitHub Pages** (não publicar sem pedir) | deploy |
| — | Tema: **estepe mongol, épico** ([08](08-design-visual.md)) | UI |
| — | Tabuleiro idêntico em Jarmo e Jasir; muda só o movimento ([06](06-tabuleiro.md)) | todos |

## Críticas (bloqueiam o motor)

1. ~~Geometria exata do tabuleiro.~~ **RESOLVIDO (2026-11-27):** 37 arestas extraídas do PDF vetorial da Ludosofia, em [data/board-edges.json](data/board-edges.json) ([06](06-tabuleiro.md)). Resta conferir 2 ou 3 diagonais contra um tabuleiro físico/ocastudios.
2. ~~Grafo único ou dois conjuntos?~~ **RESOLVIDO:** grafo único visto de lados opostos (Ludosofia: "qualquer lado do tabuleiro"); o grafo não é simétrico (rot. 180°: 30/37 arestas; espelho: 26/37).
3. ~~Linha pontilhada do Jasir~~ **DECIDIDO pelo usuário (2026-11-27):** o tabuleiro é o mesmo nas duas variantes; o que muda é **só a regra de movimento**. A ligação extra do Jasir é `21`—`22` (linha 2, colunas 1 e 2, as duas casas com círculo). Aceito sem nova verificação, e as diagonais também ficam como extraídas.

## Regras: o que as fontes não dizem

4. **Reentrada sem peça capturada**: o que acontece? (HH e BrainKing deixam essa pergunta em aberto.) Proposta: o direito é perdido, a peça segue parada.
5. **Reentrada sem casa livre**: HH/LUDOS = esperar; OCA/BK não dizem. Proposta: esperar.
6. **Esperar custa turno?** Não é dito.
7. **OCA, promovida que reentra:** a peça usada continua promovida? Parada na última fileira de qualquer forma; relevante apenas para pontuação (não muda) — registrar.
8. **Pontuação do OCA:** ver redação em [04](04-variacoes.md); o "fecha ganha 2 por peça, oponente 2/1".
9. **Repetição:** conflito entre fontes (4 turnos x "mais de 2 vezes"). Três variantes nos presets.
10. **Jasir OCA, "não se captura na 1ª fileira":** é a **fileira inicial própria** da peça? Interpretação adotada: sim. Verificar no PDF.
11. ~~Decidido (tabela acima).~~ **Jasir OCA, "vivos" fora do tabuleiro** contam como "vivos" para pontuar e para a condição de fim? O texto diz "todos os vivos chegam à última fileira"; peças fora do tabuleiro **nunca** chegam, então provavelmente precisam ser reintroduzidas antes. Decidir.
12. ~~Decidido (tabela acima).~~ **Jasir: peça sem lances legais** e **jogador sem lances** (a regra "só se não houver outro lance" cobre a proteção, mas não o caso geral de bloqueio total).
13. **Jasir "frente/lado":** a regra "não vai a fileira anterior" permite lateral na mesma fileira e avançar; confirmar que **diagonais que sobem fileira** são válidas (linhas longas atravessam fileiras).
14. **BEAD e HH divergem** sobre quando uma peça "marcada" captura várias vezes (BEAD: marcada uma vez, captura várias; HH: o mesmo).
15. **Quem começa** nas séries: alternar? Proposta: o que perdeu a partida anterior começa a seguinte (a definir).

## Históricas

16. **Nowak/1972** vem de **uma** fonte (Grokipedia). Procurar o livro original ("Zdzisław Nowak 1972" jogos de tabuleiro).
17. **Wikipedia** removida; checar histórico/arquivo (web.archive.org) do verbete para citar a versão final.
18. Se a versão de **"século VIII"** (LUDOS) deve ser mencionada: provável erro; o Império Mongol é do séc. XIII.

## Do usuário

- Hospedagem do site.
- Quer **girar o tabuleiro** a cada turno no hot-seat?
- Tema: quão "épico/mongol" vs minimalista?
