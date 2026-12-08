// Bots: escolhem um lance a partir do estado, da tabela de posições e de um sorteio com semente.
import { applyInPlace, applyMove, newGame, playableMoves, type GameState, type Move, type Result } from '../engine/game'
import type { Side } from '../engine/board'
import type { RuleConfig } from '../engine/rules'
import type { PositionTable } from './position-table'
import { evalB1 } from './eval'

export interface Bot {
  id: string
  pick(s: GameState, table: PositionTable, rand: () => number): Move
}

// B0: sorteia entre os lances legais (desistir não entra)
export const randomBot: Bot = {
  id: 'b0',
  pick(s, table, rand) {
    const moves = table.moves(s)
    return moves[Math.floor(rand() * moves.length)]
  },
}

// B1: olha 1 lance à frente. Aplica cada lance, dá a nota b1 à posição nova (guardada na tabela) e joga a maior.
// Empate de nota: sorteia com a semente.
export const opportunistBot: Bot = {
  id: 'b1',
  pick(s, table, rand) {
    const me = s.turn
    let best = -Infinity
    let picks: Move[] = []
    for (const m of table.moves(s)) {
      const child = applyMove(s, m)
      let ev = table.getEval(child, 'b1')
      if (!ev) {
        const v = evalB1(child)
        ev = { top: v, bottom: -v, depth: 0 }
        table.putEval(child, 'b1', ev)
      }
      if (ev[me] > best) { best = ev[me]; picks = [m] } else if (ev[me] === best) picks.push(m)
    }
    return picks[Math.floor(rand() * picks.length)]
  },
}

// Uma simulação: lances sorteados até o fim. Usa o motor direto, sem a tabela: posições de sorteio não são guardadas.
// Devolve os pontos de Cima: 1 vitória, ½ empate (ou partida que não acaba), 0 derrota.
export function rollout(start: GameState, rand: () => number, maxPlies = 2000): number {
  const s = structuredClone(start) // uma cópia; os lances mudam ela direto
  for (let plies = 0; !s.result && plies < maxPlies; plies++) {
    const ms = playableMoves(s)
    applyInPlace(s, ms[Math.floor(rand() * ms.length)])
  }
  const w = s.result?.winner
  return w === 'top' ? 1 : w === 'bottom' ? 0 : 0.5
}

export const B2_SIMS = 30

// B2: para cada lance, a posição seguinte ganha `sims` simulações; joga a de maior média para quem está na vez.
// A nota 'b2' guarda as somas (top, bottom) e o total n. Simulações antigas da tabela contam: só completa o que falta.
export function monteCarloBot(sims = B2_SIMS): Bot {
  return {
    id: 'b2',
    pick(s, table, rand) {
      const me = s.turn
      let best = -1
      let picks: Move[] = []
      for (const m of table.moves(s)) {
        const child = applyMove(s, m)
        let ev = table.getEval(child, 'b2')
        if (!ev || (ev.n ?? 0) < sims) {
          let n = ev?.n ?? 0, top = ev?.top ?? 0
          for (; n < sims; n++) top += rollout(child, rand)
          ev = { top, bottom: n - top, depth: 0, n }
          table.putEval(child, 'b2', ev)
        }
        const avg = ev[me] / ev.n!
        if (avg > best) { best = avg; picks = [m] } else if (avg === best) picks.push(m)
      }
      return picks[Math.floor(rand() * picks.length)]
    },
  }
}

export const BOTS: Record<string, Bot> = { b0: randomBot, b1: opportunistBot, b2: monteCarloBot() }

// Confronto A × B em pares com troca de lado: a cada 2 partidas A joga uma de cada lado,
// e quem começa alterna a cada par (em 4 partidas saem todas as combinações).
export function matchSlot(g: number): { aSide: Side; first: Side } {
  return { aSide: g % 2 ? 'top' : 'bottom', first: Math.floor(g / 2) % 2 ? 'top' : 'bottom' }
}

export interface GameRecord { result: Result | null; plies: number; first: Side; capped: boolean }

// Uma partida bot × bot. Teto de lances só para detectar partida que não acaba (vira 'capped').
export function playGame(rules: RuleConfig, first: Side, bots: Record<Side, Bot>, table: PositionTable, rand: () => number, maxPlies = 2000): GameRecord {
  let s = newGame(rules, first)
  let plies = 0
  while (!s.result && plies < maxPlies) {
    s = applyMove(s, bots[s.turn].pick(s, table, rand))
    plies++
  }
  if (s.result) table.entry(s) // posição final também entra
  return { result: s.result, plies, first, capped: !s.result }
}

// Placar de um lote. Lados (top/bottom/quem começou) e, no confronto, o ponto de vista do bot A
// (vitórias, empates, derrotas, por lado) e os pares: pairs[k] = pares em que A fez k meios-pontos (0..4).
export interface Tally {
  games: number; top: number; bottom: number; draws: number
  firstWins: number; secondWins: number; plies: number; capped: number
  reasons: Record<string, number>
  a: { win: number; draw: number; loss: number; winTop: number; winBottom: number }
  pairs: number[]
  pairHalf: number // meios-pontos de A no par em andamento
}

export const newTally = (): Tally => ({
  games: 0, top: 0, bottom: 0, draws: 0, firstWins: 0, secondWins: 0, plies: 0, capped: 0, reasons: {},
  a: { win: 0, draw: 0, loss: 0, winTop: 0, winBottom: 0 }, pairs: [0, 0, 0, 0, 0], pairHalf: 0,
})

// Soma a partida g do confronto (A jogou de aSide). Partida cortada conta como empate no par.
export function addGame(t: Tally, g: number, aSide: Side, r: GameRecord): void {
  t.games++
  t.plies += r.plies
  const w = r.result?.winner ?? null
  if (r.capped) t.capped++
  else {
    if (w) { t[w]++; t[w === r.first ? 'firstWins' : 'secondWins']++ } else t.draws++
    t.reasons[r.result!.reason] = (t.reasons[r.result!.reason] ?? 0) + 1
  }
  if (!w) { t.a.draw++; t.pairHalf += 1 } else if (w === aSide) { t.a.win++; t.a[aSide === 'top' ? 'winTop' : 'winBottom']++; t.pairHalf += 2 } else t.a.loss++
  if (g % 2 === 1) { t.pairs[t.pairHalf]++; t.pairHalf = 0 }
}

// Confronto inteiro, síncrono (Node e testes). O Worker usa as mesmas peças com pausas.
export function runMatch(rules: RuleConfig, a: Bot, b: Bot, games: number, table: PositionTable, rand: () => number): Tally {
  const t = newTally()
  for (let g = 0; g < games; g++) {
    const { aSide, first } = matchSlot(g)
    const bots = aSide === 'top' ? { top: a, bottom: b } : { top: b, bottom: a }
    addGame(t, g, aSide, playGame(rules, first, bots, table, rand))
  }
  return t
}
