import { describe, it, expect } from 'vitest'
import { PRESETS } from './rules'
import { newGame, type GameState, type Result } from './game'
import { square, moveText, resultText, moveRows } from './notation'

const game = (history: GameState['history']): GameState => ({
  ...newGame(PRESETS['jarmo-brainking'], 'top'),
  history,
})

describe('notation', () => {
  it('square: cantos e centro', () => {
    expect(square('00')).toBe('a5')
    expect(square('04')).toBe('e5')
    expect(square('40')).toBe('a1')
    expect(square('44')).toBe('e1')
    expect(square('22')).toBe('c3')
  })

  it('moveText: cada kind', () => {
    expect(moveText({ kind: 'step', pieceId: 'b0', from: '41', to: '20' })).toBe('b1-a3')
    expect(moveText({ kind: 'step', pieceId: 'b0', from: '41', to: '20', capture: 't0' })).toBe('b1xa3')
    expect(moveText({ kind: 'reenter', pieceId: 't0', to: '42' })).toBe('@c1')
    expect(moveText({ kind: 'skip-reentry' })).toBe('—')
    expect(moveText({ kind: 'end-game' })).toBe('encerra')
    expect(moveText({ kind: 'resign' })).toBe('desiste')
  })

  it('resultText: 1-0, 0-1 e ½-½', () => {
    const r = (winner: Result['winner']): Result => ({ reason: 'resigned', winner, points: { top: 0, bottom: 0 } })
    expect(resultText(r('bottom'))).toBe('1-0')
    expect(resultText(r('top'))).toBe('0-1')
    expect(resultText(r(null))).toBe('½-½')
  })

  it('moveRows: histórico vazio', () => {
    expect(moveRows(game([]))).toEqual([])
  })

  it('moveRows: três meio-lances alternados começando por top', () => {
    const s = game([
      { side: 'top', move: { kind: 'step', pieceId: 't0', from: '00', to: '10' } },
      { side: 'bottom', move: { kind: 'step', pieceId: 'b0', from: '40', to: '30' } },
      { side: 'top', move: { kind: 'step', pieceId: 't1', from: '01', to: '11' } },
    ])
    expect(moveRows(s)).toEqual([
      { n: 1, first: ['a5-a4'], second: ['a1-a2'] },
      { n: 2, first: ['b5-b4'], second: [] },
    ])
  })

  it('moveRows: step + reenter do mesmo lado formam um meio-lance', () => {
    const s = game([
      { side: 'top', move: { kind: 'step', pieceId: 't0', from: '00', to: '10' } },
      { side: 'top', move: { kind: 'reenter', pieceId: 't4', to: '04' } },
      { side: 'bottom', move: { kind: 'resign' } },
    ])
    expect(moveRows(s)).toEqual([
      { n: 1, first: ['a5-a4', '@e5'], second: ['desiste'] },
    ])
  })
})
