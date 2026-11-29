# 01 Visão geral

[← índice](index.md) · Regras: [02](02-regras-jarmo.md) · Roadmap: [10](10-roadmap.md)

## O jogo

Jarmo é um jogo abstrato de estratégia para 2 jogadores. Cada lado tem 5 peças (arqueiros). O tabuleiro tem 25 casas ligadas por linhas ([06](06-tabuleiro.md)); só se anda pelas linhas. O objetivo é levar as peças ao campo inimigo (a fileira inicial do adversário), capturando pelo caminho.

O tabuleiro é **assimétrico**: as ligações não são iguais para os dois lados. Por isso se joga em série, trocando de lado.

**Jazir (Jasir)** é a variante em que as peças não recuam ([05](05-jazir.md)). O site escreve "Jazir"; as fontes escrevem "Jasir" ou "Jasyr".

## O que o site faz hoje

- Jogar Jarmo ou Jazir em hot-seat (duas pessoas, um aparelho), no PC ou no celular.
- Regra padrão: Jarmo = BrainKing/Ludosofia, Jazir = ocastudios ([12](12-decisoes.md)). As outras versões ficam só no motor, para os bots compararem ([04](04-variacoes.md)).
- Série de 1, 2, 4 ou 8 partidas (padrão 4), equilibrada: cada jogador joga dos dois lados, começando e sendo o segundo. Placar 1 por vitória, ½ por empate; desempate pelos pontos.
- Relógio opcional (3+2, 5+3, 10+5, 15+10 ou personalizado), desfazer (sem relógio), desistir.
- Histórico em notação estilo xadrez: `b1-a3`, captura `b1xa3`, reposição `@c1`, não repor `—`.
- Arrastar e soltar ou tocar; jogar pelo teclado (setas, Enter, Esc).
- Sons sintetizados, temas dia e noite, girar o tabuleiro (opção).
- Português e inglês (Configurações > Idioma; "Do navegador" detecta).
- Página de regras com abas: Jarmo, Jazir, Série e notação, História, Nome e origem ([03](03-historia.md)).

## Fora do escopo agora

- Bots e laboratório de bots: fase 3 ([10](10-roadmap.md)). Hoje a Nova série já mostra **Adversário: Outra pessoa | Bot** (bot "em breve"), e a home mostra o laboratório como "em breve".
- Jogo online, contas, outros idiomas além de PT e EN.

Próximo: [02 Regras do Jarmo](02-regras-jarmo.md).
