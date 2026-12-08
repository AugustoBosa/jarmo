// Bots: escolhem um lance a partir do estado, da tabela de posições e de um sorteio com semente.
import { applyMove, newGame, type GameState, type Move, type Result } from '../engine/game'
import type { Side } from '../engine/board'
import type { RuleConfig } from '../engine/rules'
import type { PositionTable } from './position-table'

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

export const BOTS: Record<string, Bot> = { b0: randomBot }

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
