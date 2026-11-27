import { opponent, type Side } from './board'
import type { Result } from './game'

export type Player = 'A' | 'B'
export interface Series { games: number; firstStarter: Player; played: { aSide: Side; result: Result }[] }

const other = (p: Player): Player => (p === 'A' ? 'B' : 'A')

// A joga de 'bottom' nos jogos pares e de 'top' nos ímpares (troca de lado)
const aSideOf = (i: number): Side => (i % 2 === 0 ? 'bottom' : 'top')
const sideOf = (p: Player, aSide: Side): Side => (p === 'A' ? aSide : opponent(aSide))

export function newSeries(games: number, rand: () => number): Series {
  return { games, firstStarter: rand() < 0.5 ? 'A' : 'B', played: [] }
}

export function nextGame(s: Series): { aSide: Side; first: Side } | null {
  const i = s.played.length
  if (i >= s.games) return null
  const aSide = aSideOf(i)
  // quem começa alterna a cada jogo
  const starter = i % 2 === 0 ? s.firstStarter : other(s.firstStarter)
  return { aSide, first: sideOf(starter, aSide) }
}

export function recordGame(s: Series, aSide: Side, result: Result): Series {
  return { ...s, played: [...s.played, { aSide, result }] }
}

export function totals(s: Series): Record<Player, { points: number; wins: number }> {
  const t: Record<Player, { points: number; wins: number }> = {
    A: { points: 0, wins: 0 },
    B: { points: 0, wins: 0 },
  }
  for (const { aSide, result } of s.played) {
    const side: Record<Player, Side> = { A: aSide, B: opponent(aSide) }
    for (const p of ['A', 'B'] as Player[]) {
      t[p].points += result.points[side[p]]
      if (result.winner === side[p]) t[p].wins += 1
    }
  }
  return t
}
