// Perft: quantas posições existem depois de N plies (cada applyMove é 1 ply, reposição incluída).
// Desistir não conta. Partida terminada é folha. Divide = o mesmo, separado por lance da raiz.
import { applyMove, legalMoves, type GameState } from '../engine/game'
import { moveCode } from './position-table'

const playable = (s: GameState) => legalMoves(s).filter((m) => m.kind !== 'resign')

export function perft(s: GameState, depth: number): number {
  if (depth === 0 || s.result) return 1
  let n = 0
  for (const m of playable(s)) n += perft(applyMove(s, m), depth - 1)
  return n
}

export function divide(s: GameState, depth: number): Record<string, number> {
  const out: Record<string, number> = {}
  for (const m of playable(s)) out[moveCode(m)] = perft(applyMove(s, m), depth - 1)
  return out
}
