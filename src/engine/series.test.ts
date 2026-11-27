import { expect, test } from 'vitest'
import type { Result } from './game'
import { newSeries, nextGame, recordGame, totals } from './series'

const res = (winner: Result['winner'], top: number, bottom: number): Result => ({
  reason: 'all-in-camp',
  winner,
  points: { top, bottom },
})

test('newSeries sorteia o primeiro starter com rand', () => {
  expect(newSeries(2, () => 0.2).firstStarter).toBe('A')
  expect(newSeries(2, () => 0.7).firstStarter).toBe('B')
  expect(newSeries(2, () => 0.2).played).toEqual([])
})

test('lados e quem começa nos jogos 0..3', () => {
  // firstStarter A: A começa sempre de 'bottom'
  let s = newSeries(4, () => 0.2)
  const sidesA: [string, string][] = []
  for (let i = 0; i < 4; i++) {
    const g = nextGame(s)!
    sidesA.push([g.aSide, g.first])
    s = recordGame(s, g.aSide, res(null, 0, 0))
  }
  expect(sidesA).toEqual([
    ['bottom', 'bottom'],
    ['top', 'bottom'],
    ['bottom', 'bottom'],
    ['top', 'bottom'],
  ])

  // firstStarter B: B começa sempre de 'top'
  s = newSeries(4, () => 0.7)
  const sidesB: [string, string][] = []
  for (let i = 0; i < 4; i++) {
    const g = nextGame(s)!
    sidesB.push([g.aSide, g.first])
    s = recordGame(s, g.aSide, res(null, 0, 0))
  }
  expect(sidesB).toEqual([
    ['bottom', 'top'],
    ['top', 'top'],
    ['bottom', 'top'],
    ['top', 'top'],
  ])
})

test('nextGame devolve null após `games` partidas', () => {
  let s = newSeries(2, () => 0.2)
  s = recordGame(s, 'bottom', res('top', 3, 1))
  expect(nextGame(s)).not.toBeNull()
  s = recordGame(s, 'top', res('bottom', 2, 4))
  expect(nextGame(s)).toBeNull()
})

test('totals soma pontos e vitórias dos dois lados', () => {
  let s = newSeries(2, () => 0.2)
  // jogo 0: A é 'bottom' (vence com 4), B é 'top' (3 pontos)
  s = recordGame(s, 'bottom', res('bottom', 3, 4))
  // jogo 1: A é 'top' (2 pontos, perde), B é 'bottom' (5 pontos, vence)
  s = recordGame(s, 'top', res('bottom', 2, 5))
  expect(totals(s)).toEqual({
    A: { points: 6, wins: 1 },
    B: { points: 8, wins: 1 },
  })
})
