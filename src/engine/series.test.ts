import { expect, test } from 'vitest'
import { opponent } from './board'
import type { Result } from './game'
import { newSeries, nextGame, recordGame, seriesWinner, totals } from './series'

const res = (winner: Result['winner'], top: number, bottom: number): Result => ({
  reason: 'all-in-camp',
  winner,
  points: { top, bottom },
})

// Para cada jogador: "lado-comeca" (ex.: 'bottom-true' = joga de bottom e começa)
function plays(games: number, firstStarter: 'A' | 'B') {
  let s = newSeries(games, () => (firstStarter === 'A' ? 0.2 : 0.7))
  const out = { A: [] as string[], B: [] as string[] }
  for (let i = 0; i < games; i++) {
    const g = nextGame(s)!
    const sideA = g.aSide
    const sideB = opponent(g.aSide)
    out.A.push(`${sideA}-${g.first === sideA}`)
    out.B.push(`${sideB}-${g.first === sideB}`)
    s = recordGame(s, g.aSide, res(null, 0, 0))
  }
  return out
}

const ALL = ['bottom-false', 'bottom-true', 'top-false', 'top-true']

test('newSeries sorteia o primeiro starter com rand', () => {
  expect(newSeries(2, () => 0.2).firstStarter).toBe('A')
  expect(newSeries(2, () => 0.7).firstStarter).toBe('B')
  expect(newSeries(2, () => 0.2).played).toEqual([])
})

test('lados e quem começa nos jogos 0..3 (firstStarter A)', () => {
  let s = newSeries(4, () => 0.2)
  const got: [string, string][] = []
  for (let i = 0; i < 4; i++) {
    const g = nextGame(s)!
    got.push([g.aSide, g.first])
    s = recordGame(s, g.aSide, res(null, 0, 0))
  }
  expect(got).toEqual([
    ['bottom', 'bottom'],
    ['bottom', 'top'],
    ['top', 'top'],
    ['top', 'bottom'],
  ])
})

test('4 jogos: cada combinação (lado, quem começa) aparece uma vez por jogador', () => {
  expect([...plays(4, 'A').A].sort()).toEqual(ALL)
  expect([...plays(4, 'A').B].sort()).toEqual(ALL)
  expect([...plays(4, 'B').A].sort()).toEqual(ALL)
  expect([...plays(4, 'B').B].sort()).toEqual(ALL)
})

test('8 jogos: cada combinação aparece duas vezes por jogador', () => {
  const twice = [...ALL, ...ALL].sort()
  for (const first of ['A', 'B'] as const) {
    const p = plays(8, first)
    expect([...p.A].sort()).toEqual(twice)
    expect([...p.B].sort()).toEqual(twice)
  }
})

test('1 e 2 jogos funcionam', () => {
  let s = newSeries(1, () => 0.2)
  expect(nextGame(s)).toEqual({ aSide: 'bottom', first: 'bottom' })
  s = recordGame(s, 'bottom', res('top', 3, 1))
  expect(nextGame(s)).toBeNull()

  s = newSeries(2, () => 0.2)
  s = recordGame(s, 'bottom', res('top', 3, 1))
  expect(nextGame(s)).toEqual({ aSide: 'bottom', first: 'top' })
})

test('nextGame devolve null após `games` partidas', () => {
  let s = newSeries(2, () => 0.2)
  s = recordGame(s, 'bottom', res('top', 3, 1))
  expect(nextGame(s)).not.toBeNull()
  s = recordGame(s, 'top', res('bottom', 2, 4))
  expect(nextGame(s)).toBeNull()
})

test('totals com vitória (1), empate (0.5) e derrota (0)', () => {
  let s = newSeries(3, () => 0.2)
  // jogo 0: A é 'bottom' e vence (A 4 pts, B 3 pts)
  s = recordGame(s, 'bottom', res('bottom', 3, 4))
  // jogo 1: A é 'top', empate (A 2 pts, B 2 pts)
  s = recordGame(s, 'top', res(null, 2, 2))
  // jogo 2: A é 'bottom' e perde para 'top' (A 1 pt, B 5 pts)
  s = recordGame(s, 'bottom', res('top', 5, 1))
  expect(totals(s)).toEqual({
    A: { score: 1.5, points: 7, wins: 1, draws: 1 },
    B: { score: 1.5, points: 10, wins: 1, draws: 1 },
  })
})

test('totals de derrota dá score 0', () => {
  let s = newSeries(1, () => 0.2)
  s = recordGame(s, 'bottom', res('top', 5, 1))
  expect(totals(s).A.score).toBe(0)
  expect(totals(s).B.score).toBe(1)
})

test('seriesWinner: desempate por points', () => {
  let s = newSeries(2, () => 0.2)
  // jogo 0: A vence (A 1 pt, B 4 pts)
  s = recordGame(s, 'bottom', res('bottom', 4, 1))
  // jogo 1: B vence (B 9 pts, A 0 pts)
  s = recordGame(s, 'top', res('bottom', 0, 9))
  expect(totals(s).A.score).toBe(1)
  expect(totals(s).B.score).toBe(1)
  expect(seriesWinner(s)).toBe('B')
})

test('seriesWinner: empate total dá null', () => {
  let s = newSeries(2, () => 0.2)
  s = recordGame(s, 'bottom', res(null, 2, 2))
  s = recordGame(s, 'top', res(null, 3, 3))
  expect(seriesWinner(s)).toBeNull()
})

test('seriesWinner: quem tem mais score vence', () => {
  let s = newSeries(1, () => 0.2)
  s = recordGame(s, 'bottom', res('bottom', 0, 1))
  expect(seriesWinner(s)).toBe('A')
})
