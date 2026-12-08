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
    id: 'b0', code: 'B0', status: 'testing', system: 'material',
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
  { id: 'b1', code: 'B1', status: 'planned', name: () => tr('Guloso', 'Greedy'), summary: () => tr('Olha 1 lance à frente e joga o de maior nota.', 'Looks 1 move ahead and plays the best-scored one.') },
  { id: 'b2', code: 'B2', status: 'planned', name: () => tr('Monte Carlo', 'Monte Carlo'), summary: () => tr('Simula partidas inteiras para cada lance e joga o de melhor média.', 'Simulates whole games for each move and plays the best average.') },
  { id: 'b3', code: 'B3', status: 'planned', name: () => tr('Minimax', 'Minimax'), summary: () => tr('Olha 2 a 3 lances à frente, supondo o melhor do adversário.', 'Looks 2 to 3 moves ahead, assuming the opponent’s best.') },
  { id: 'b4', code: 'B4', status: 'planned', name: () => tr('Alfa-beta', 'Alpha-beta'), summary: () => tr('O minimax que corta ramos inúteis e olha mais fundo.', 'Minimax that prunes useless branches and looks deeper.') },
  { id: 'b5', code: 'B5', status: 'planned', name: () => tr('Alfa-beta com memória', 'Alpha-beta with memory'), summary: () => tr('Lembra posições e resolve trocas de capturas.', 'Remembers positions and resolves capture exchanges.') },
  { id: 'b6', code: 'B6', status: 'planned', name: () => tr('Motor rápido', 'Fast engine'), summary: () => tr('Mesmas decisões do B5, com mais velocidade.', 'Same decisions as B5, faster.') },
  { id: 'b7', code: 'B7', status: 'planned', name: () => tr('Nota ajustada', 'Tuned evaluation'), summary: () => tr('Pesos da nota aprendidos com as partidas do Laboratório.', 'Evaluation weights learned from Lab games.') },
  { id: 'b8', code: 'B8', status: 'planned', name: () => tr('MCTS', 'MCTS'), summary: () => tr('Simulações guiadas por estatística; estilo diferente.', 'Statistics-guided simulations; a different style.') },
  { id: 'b9', code: 'B9', status: 'planned', name: () => tr('Aprendiz', 'Learner'), summary: () => tr('Treina sozinho, jogando contra si e contra versões antigas.', 'Trains itself, playing against itself and older versions.') },
  { id: 'b10', code: 'B10', status: 'planned', name: () => tr('Oráculo', 'Oracle'), summary: () => tr('Opcional: resultado exato de cada posição (jogo resolvido).', 'Optional: exact result of every position (solved game).') },
]
