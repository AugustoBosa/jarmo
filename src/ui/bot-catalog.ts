// Catálogo dos bots da trilha (docs/bots-aplicacao/12-trilha-de-bots.md): nome, estado e características.
// Só a UI usa; o código dos bots fica em src/bots/. Bot sem `details` ainda não foi feito.
import { tr } from '../i18n'

export type BotStatus = 'testing' | 'approved' | 'planned'

export interface BotInfo {
  id: string // id do bot em src/bots/bot.ts (BOTS)
  code: string // B0..B10
  name: () => string
  summary: () => string
  status: BotStatus
  system?: string // coluna de nota na tabela de posições
  details?: {
    how: () => string[] // passos da decisão
    concepts: () => [string, string][] // conceito, explicação
    ready: () => string[] // critérios de "pronto quando"
    left: () => string // o que fica de fora
    level: () => string // nível no site
  }
}

export const statusLabel = (s: BotStatus): string =>
  ({ testing: tr('em teste', 'testing'), approved: tr('aprovado', 'approved'), planned: tr('planejado', 'planned') })[s]

export const CATALOG: BotInfo[] = [
  {
    id: 'b0', code: 'B0', status: 'approved', system: 'material',
    name: () => tr('Aleatório', 'Random'),
    summary: () => tr('Sorteia um lance entre os lances legais. É o piso: qualquer bot sério deve vencê-lo quase sempre.', 'Picks a random legal move. It is the floor: any serious bot should beat it almost always.'),
    details: {
      how: () => [
        tr('Pega os lances legais da posição na tabela de posições (calcula e guarda se for nova).', 'Gets the legal moves from the position table (computes and stores them if new).'),
        tr('Tira o lance bloqueado pela regra do vai-e-volta, se houver.', 'Removes the move blocked by the back-and-forth rule, if any.'),
        tr('Sorteia um lance com a semente (mesma semente = mesma partida).', 'Draws a move with the seed (same seed = same game).'),
        tr('Nunca desiste.', 'Never resigns.'),
      ],
      concepts: () => [
        [tr('Lance legal', 'Legal move'), tr('Um lance que a regra permite. O motor calcula, inclusive reposição e repetição.', 'A move the rules allow. The engine computes it, re-entry and repetition included.')],
        [tr('Semente', 'Seed'), tr('Número que fixa a sequência de sorteios. Repete uma partida para estudar um erro.', 'Number that fixes the random sequence. Replays a game to study an error.')],
        [tr('Perft', 'Perft'), tr('Conta as posições depois de 1, 2, 3… lances. Se o número muda sem querer, o gerador de lances quebrou.', 'Counts positions after 1, 2, 3… moves. If it changes unexpectedly, move generation broke.')],
        [tr('Divide', 'Divide'), tr('O perft separado por lance inicial. Mostra qual lance mudou.', 'Perft split by first move. Shows which move changed.')],
        [tr('Fator de ramificação', 'Branching factor'), tr('Quantos lances existem, em média, por posição. Decide quão fundo os próximos bots conseguem olhar.', 'Average number of moves per position. Decides how deep the next bots can look.')],
      ],
      ready: () => [
        tr('Perft de 1 a 4 lances gravado como teste no Jarmo e no Jazir.', 'Perft 1 to 4 recorded as a test for Jarmo and Jazir.'),
        tr('1.000 partidas B0 × B0 terminam sem travar.', '1,000 B0 × B0 games finish without hanging.'),
        tr('A tabela de posições continua igual depois de recarregar e depois de importar o arquivo do terminal.', 'The position table stays the same after reloading and after importing the terminal file.'),
      ],
      left: () => tr('Qualquer critério de escolha.', 'Any choice criterion.'),
      level: () => tr('Iniciante.', 'Beginner.'),
    },
  },
  {
    id: 'b1', code: 'B1', status: 'testing', system: 'b1',
    name: () => tr('Oportunista', 'Opportunist'),
    summary: () => tr('Olha 1 lance à frente: aplica cada lance, dá uma nota à posição nova e joga o de maior nota.', 'Looks 1 move ahead: applies each move, scores the new position and plays the best-scored one.'),
    details: {
      how: () => [
        tr('Pega os lances legais na tabela de posições.', 'Gets the legal moves from the position table.'),
        tr('Para cada lance, monta a posição seguinte e busca a nota b1 dela na tabela; se não houver, calcula e guarda.', 'For each move, builds the next position and looks up its b1 score in the table; if missing, computes and stores it.'),
        tr('Jarmo: nota = 10 × (meus pontos − pontos dele) − (meus passos até o campo − os dele).', 'Jarmo: score = 10 × (my points − theirs) − (my steps to the camp − theirs).'),
        tr('Jazir (vence quem leva todas ao campo): nota = −(meus passos − os dele) − 6 se eu ficar com 1 lance ou menos (+6 se for ele). Pontos não entram: capturar encurta a corrida dele.', 'Jazir (whoever brings all pieces to camp wins): score = −(my steps − theirs) − 6 if I am left with 1 move or fewer (+6 if they are). Points are ignored: capturing shortens their race.'),
        tr('Fim de partida vale ±1.000. Joga o lance de maior nota; empate de nota, sorteia com a semente.', 'Game end is worth ±1,000. Plays the highest-scored move; ties are drawn with the seed.'),
      ],
      concepts: () => [
        [tr('Nota da posição', 'Position score'), tr('Um número que diz quão boa está a posição. Aqui, sempre do ponto de vista de Cima; para Baixo, o sinal troca.', 'A number saying how good the position is. Here always from Top’s view; for Bottom the sign flips.')],
        [tr('Diferença de pontos', 'Point difference'), tr('Meus pontos menos os do adversário (2 por peça no campo, 1 por peça no tabuleiro). Termo principal no Jarmo.', 'My points minus theirs (2 per piece in camp, 1 per piece on board). Main term in Jarmo.')],
        [tr('Soma zero', 'Zero-sum'), tr('O que um ganha, o outro perde. Basta uma nota para os dois lados.', 'What one gains, the other loses. One score serves both sides.')],
        [tr('Distância ao campo', 'Distance to camp'), tr('Passos de cada peça até o campo inimigo pelas linhas do tabuleiro (busca em largura, calculada uma vez). As linhas longas deixam a fileira inicial a só 2 ou 3 passos.', 'Steps from each piece to the enemy camp along the board lines (breadth-first search, computed once). Long lines put the home row only 2 or 3 steps away.')],
        [tr('Regra de vitória muda a nota', 'Win rule changes the score'), tr('No Jazir, capturar ajuda o adversário a terminar a corrida. A primeira nota (só pontos) vencia o B0 em 57%; seguindo a regra, passou de 90%.', 'In Jazir, capturing helps the opponent finish the race. The first score (points only) beat B0 57% of the time; following the rule, over 90%.')],
      ],
      ready: () => [
        tr('Vence o B0 em pelo menos 90% das partidas, em pares com troca de lado, no Jarmo e no Jazir.', 'Beats B0 in at least 90% of games, in side-swapped pairs, in Jarmo and Jazir.'),
        tr('Medido: Jarmo 99,5% e Jazir 92,2% (1.000 partidas, semente 2). Fica como teste automático.', 'Measured: Jarmo 99.5% and Jazir 92.2% (1,000 games, seed 2). Kept as an automatic test.'),
      ],
      left: () => tr('Não vê a resposta do adversário: captura uma peça mesmo quando perde outra no lance seguinte.', 'Does not see the opponent’s reply: captures a piece even when it loses another on the next move.'),
      level: () => tr('Fácil.', 'Easy.'),
    },
  },
  {
    id: 'b2', code: 'B2', status: 'testing', system: 'b2',
    name: () => tr('Monte Carlo', 'Monte Carlo'),
    summary: () => tr('Simula partidas inteiras para cada lance e joga o de melhor média.', 'Simulates whole games for each move and plays the best average.'),
    details: {
      how: () => [
        tr('Pega os lances legais na tabela de posições.', 'Gets the legal moves from the position table.'),
        tr('Para cada lance, monta a posição seguinte e joga N partidas até o fim com lances sorteados (padrão: 30).', 'For each move, builds the next position and plays N games to the end with random moves (default: 30).'),
        tr('Conta os pontos: vitória 1, empate ½, derrota 0. Joga o lance de maior média; empate de média, sorteia.', 'Counts points: win 1, draw ½, loss 0. Plays the move with the best average; ties are drawn.'),
        tr('Guarda na tabela a nota b2 da posição seguinte: pontos de Cima, de Baixo e o total de simulações. Na próxima vez, só completa o que falta.', 'Stores the b2 score of the next position in the table: Top points, Bottom points and the number of simulations. Next time, it only adds what is missing.'),
        tr('As posições de dentro das simulações não entram na tabela: são sorteio, e seriam milhões.', 'Positions inside the simulations are not stored: they are random and would be millions.'),
      ],
      concepts: () => [
        [tr('Simulação (rollout)', 'Simulation (rollout)'), tr('Uma partida inteira jogada rápido, com lances sorteados. As partidas do Jarmo e do Jazir são curtas, e a repetição não deixa laço sem fim.', 'A whole game played fast with random moves. Jarmo and Jazir games are short, and the repetition rule prevents endless loops.')],
        [tr('Média de resultados', 'Average result'), tr('Pontos das N simulações divididos por N. Lance com média maior provavelmente é melhor.', 'Points of the N simulations divided by N. A move with a higher average is probably better.')],
        [tr('Sem nota feita à mão', 'No hand-made score'), tr('Não precisa saber o que é bom no jogo: só a regra de quem vence. Por isso entende o Jazir sozinho.', 'It does not need to know what is good in the game, only who wins. That is why it understands Jazir on its own.')],
        [tr('Anytime', 'Anytime'), tr('Mais simulações = escolha melhor e mais lenta. Bom para níveis.', 'More simulations = better and slower choice. Good for levels.')],
      ],
      ready: () => [
        tr('Vence o B0 com folga, em pares com troca de lado, no Jarmo e no Jazir.', 'Beats B0 by a wide margin, in side-swapped pairs, in Jarmo and Jazir.'),
        tr('Força perto do B1.', 'Strength close to B1.'),
        tr('Medido com 30 simulações: contra o B0, Jarmo 99,5% e Jazir 98,5% de vitórias (200 partidas); contra o B1, Jarmo 40% e Jazir 58,5% dos pontos (100 partidas).', 'Measured with 30 simulations: against B0, Jarmo 99.5% and Jazir 98.5% wins (200 games); against B1, Jarmo 40% and Jazir 58.5% of the points (100 games).'),
        tr('Com 100 simulações, contra o B1: Jarmo 57% e Jazir 84% dos pontos (100 partidas), mais lento.', 'With 100 simulations, against B1: Jarmo 57% and Jazir 84% of the points (100 games), slower.'),
      ],
      left: () => tr('As simulações jogam ao acaso, os dois lados. Um lance que só perde contra a resposta certa pode parecer bom.', 'Simulations play at random for both sides. A move that only loses to the right reply can look good.'),
      level: () => tr('Fácil a médio (pelo número de simulações).', 'Easy to medium (by the number of simulations).'),
    },
  },
  { id: 'b3', code: 'B3', status: 'planned', name: () => tr('Minimax', 'Minimax'), summary: () => tr('Olha 2 a 3 lances à frente, supondo o melhor do adversário.', 'Looks 2 to 3 moves ahead, assuming the opponent’s best.') },
  { id: 'b4', code: 'B4', status: 'planned', name: () => tr('Alfa-beta', 'Alpha-beta'), summary: () => tr('O minimax que corta ramos inúteis e olha mais fundo.', 'Minimax that prunes useless branches and looks deeper.') },
  { id: 'b5', code: 'B5', status: 'planned', name: () => tr('Alfa-beta com memória', 'Alpha-beta with memory'), summary: () => tr('Lembra posições e resolve trocas de capturas.', 'Remembers positions and resolves capture exchanges.') },
  { id: 'b6', code: 'B6', status: 'planned', name: () => tr('Motor rápido', 'Fast engine'), summary: () => tr('Mesmas decisões do B5, com mais velocidade.', 'Same decisions as B5, faster.') },
  { id: 'b7', code: 'B7', status: 'planned', name: () => tr('Nota ajustada', 'Tuned evaluation'), summary: () => tr('Pesos da nota aprendidos com as partidas do Laboratório.', 'Evaluation weights learned from Lab games.') },
  { id: 'b8', code: 'B8', status: 'planned', name: () => tr('MCTS', 'MCTS'), summary: () => tr('Simulações guiadas por estatística; estilo diferente.', 'Statistics-guided simulations; a different style.') },
  { id: 'b9', code: 'B9', status: 'planned', name: () => tr('Aprendiz', 'Learner'), summary: () => tr('Treina sozinho, jogando contra si e contra versões antigas.', 'Trains itself, playing against itself and older versions.') },
  { id: 'b10', code: 'B10', status: 'planned', name: () => tr('Oráculo', 'Oracle'), summary: () => tr('Opcional: resultado exato de cada posição (jogo resolvido).', 'Optional: exact result of every position (solved game).') },
]

// Bots já feitos (com características), na ordem da trilha: os que dá para escolher no Laboratório e em Nova série
export const PLAYABLE: BotInfo[] = CATALOG.filter((b) => b.details)
