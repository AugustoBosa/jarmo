import { opponent, type Side } from './board'
import type { Result } from './game'

export type Player = 'A' | 'B'
export interface Series { games: number; firstStarter: Player; played: { aSide: Side; result: Result }[] }

export interface PlayerTotals { score: number; points: number; wins: number; draws: number }

const other = (p: Player): Player => (p === 'A' ? 'B' : 'A')

// Ciclo de 4 jogos: A joga 2 de 'bottom' e 2 de 'top'
const aSideOf = (i: number): Side => (i % 4 < 2 ? 'bottom' : 'top')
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

export function totals(s: Series): Record<Player, PlayerTotals> {
  const t: Record<Player, PlayerTotals> = {
    A: { score: 0, points: 0, wins: 0, draws: 0 },
    B: { score: 0, points: 0, wins: 0, draws: 0 },
  }
  for (const { aSide, result } of s.played) {
    const side: Record<Player, Side> = { A: aSide, B: opponent(aSide) }
    for (const pl of ['A', 'B'] as Player[]) {
      const tp = t[pl]
      tp.points += result.points[side[pl]]
      if (result.winner === null) {
        tp.draws += 1
        tp.score += 0.5
      } else if (result.winner === side[pl]) {
        tp.wins += 1
        tp.score += 1
      }
    }
  }
  return t
}

// Desempate por points; null se tudo empatado
export function seriesWinner(s: Series): Player | null {
  const t = totals(s)
  if (t.A.score !== t.B.score) return t.A.score > t.B.score ? 'A' : 'B'
  if (t.A.points !== t.B.points) return t.A.points > t.B.points ? 'A' : 'B'
  return null
}
