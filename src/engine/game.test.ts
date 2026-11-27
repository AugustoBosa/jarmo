import { describe, it, expect } from 'vitest'
import { PRESETS } from './rules'
import type { RuleConfig } from './rules'
import { type NodeId, type Side, neighbors, rowOf } from './board'
import { type GameState, type Move, newGame, pieceAt, legalMoves, applyMove } from './game'

// Posiciona peças a partir do início; null = fora do tabuleiro ('off')
function setup(rules: RuleConfig, placements: Record<string, NodeId | null>, turn: Side): GameState {
  const s = newGame(rules, turn)
  for (const [id, at] of Object.entries(placements)) {
    const p = s.pieces.find((x) => x.id === id)!
    p.at = at
    p.status = at === null ? 'off' : 'board'
  }
  return s
}

const movesOf = (s: GameState, pieceId: string) =>
  legalMoves(s).filter((m) => 'pieceId' in m && m.pieceId === pieceId)

const has = (s: GameState, m: Move) =>
  legalMoves(s).some((x) => JSON.stringify(x) === JSON.stringify(m))

const piece = (s: GameState, id: string) => s.pieces.find((p) => p.id === id)!

describe('game', () => {
  it('newGame: 10 peças nas fileiras 0 e 4, JSON puro', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    expect(s.pieces).toHaveLength(10)
    expect(s.pieces.filter((p) => p.owner === 'top').every((p) => rowOf(p.at!) === 0)).toBe(true)
    expect(s.pieces.filter((p) => p.owner === 'bottom').every((p) => rowOf(p.at!) === 4)).toBe(true)
    expect(s.turn).toBe('bottom')
    expect(s.phase).toBe('move')
    expect(s.history).toEqual([])
    expect(s.result).toBeNull()
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  })

  it('jogo inicial: só steps de peças próprias, sem casa aliada; 41 só vai para 20', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    const moves = legalMoves(s)
    expect(moves.length).toBeGreaterThan(0)
    for (const m of moves) {
      expect(m.kind).toBe('step')
      if (m.kind !== 'step') continue
      expect(piece(s, m.pieceId).owner).toBe('bottom')
      expect(pieceAt(s, m.to)).toBeUndefined()
    }
    expect(movesOf(s, 'b1').map((m) => (m.kind === 'step' ? m.to : ''))).toEqual(['20'])
  })

  it('captura: bottom em 20 captura top em 01; vítima off, captor promovido, vez passa', () => {
    const s = setup(PRESETS['jarmo-brainking'], { b0: '20' }, 'bottom')
    expect(neighbors('20', false)).toContain('01')
    const cap: Move = { kind: 'step', pieceId: 'b0', from: '20', to: '01', capture: 't1' }
    expect(has(s, cap)).toBe(true)
    const n = applyMove(s, cap)
    expect(piece(n, 't1').status).toBe('off')
    expect(piece(n, 't1').at).toBeNull()
    expect(piece(n, 'b0').promoted).toBe(true)
    expect(piece(n, 'b0').at).toBe('01')
    expect(n.turn).toBe('top')
    expect(n.history).toEqual([{ side: 'bottom', move: cap }])
  })

  it('peça presa no campo inimigo não gera lances', () => {
    // t0 sai de 00 para o b0 caber lá; campo do bottom = fileira 0
    const s = setup(PRESETS['jarmo-brainking'], { b0: '00', t0: null }, 'bottom')
    expect(movesOf(s, 'b0')).toHaveLength(0)
  })

  it('campCapturable: peça presa só é capturada se a flag permitir', () => {
    // b0 presa em 02; t0 em 10 é vizinha de 02 e captura indo para a fileira 0
    const s = setup(PRESETS['jarmo-brainking'], { b0: '02', t0: '10', t2: null }, 'top')
    expect(neighbors('02', false)).toContain('10')
    const cap: Move = { kind: 'step', pieceId: 't0', from: '10', to: '02', capture: 'b0' }
    expect(has(s, cap)).toBe(true)
    // Isola a flag: com jasyr-ludos o lance da top seria ilegal por movement (recua), então o teste
    // não provaria nada. Troca-se só campCapturable sobre jarmo-brainking.
    expect(has(setup({ ...PRESETS['jarmo-brainking'], campCapturable: false }, { b0: '02', t0: '10', t2: null }, 'top'), cap)).toBe(false)
  })

  it('forward-or-side (jasir-oca): peça em 22 não vai para fileira 3 ou 4; aresta 21—22 só com jasirEdge', () => {
    // b3 sai do caminho: 43 é casa ocupada por aliada e não provaria nada
    const s = setup(PRESETS['jasir-oca'], { b0: '22', b3: null }, 'bottom')
    const tos = movesOf(s, 'b0').map((m) => (m.kind === 'step' ? m.to : ''))
    expect(tos).toContain('21')
    expect(tos).toContain('10')
    expect(tos.every((t) => rowOf(t) <= 2)).toBe(true)
    expect(tos).not.toContain('30')
    expect(tos).not.toContain('43')

    expect(neighbors('22', false)).not.toContain('21')
    expect(neighbors('22', true)).toContain('21')
    const noJasir = setup({ ...PRESETS['jasir-oca'], jasirEdge: false }, { b0: '22', b3: null }, 'bottom')
    expect(movesOf(noJasir, 'b0').map((m) => (m.kind === 'step' ? m.to : ''))).not.toContain('21')
  })

  it('forward-or-side-unless-promoted (jasir-hidden): promovida pode recuar', () => {
    const s = setup(PRESETS['jasir-hidden'], { b0: '22', b3: null }, 'bottom')
    expect(movesOf(s, 'b0').map((m) => (m.kind === 'step' ? m.to : ''))).not.toContain('43')
    piece(s, 'b0').promoted = true
    const tos = movesOf(s, 'b0').map((m) => (m.kind === 'step' ? m.to : ''))
    expect(tos).toContain('30')
    expect(tos).toContain('43')
  })

  it('homeRowProtected (jasir-oca): captura na fileira inicial só se não houver outro lance', () => {
    // t1 em 01 (fileira 0 = inicial da top); b0 em 20 pode capturá-la
    const cap: Move = { kind: 'step', pieceId: 'b0', from: '20', to: '01', capture: 't1' }

    const withOthers = setup(PRESETS['jasir-oca'], { b0: '20', t1: '01' }, 'bottom')
    expect(has(withOthers, cap)).toBe(false)

    // Só b0 tem lance: b1 em 41 fica sem casa (20 ocupada por aliada); b2..b4 fora
    const alone = setup(PRESETS['jasir-oca'], { b0: '20', t1: '01', b2: null, b3: null, b4: null }, 'bottom')
    expect(legalMoves(alone)).toEqual([cap])
    expect(has(alone, cap)).toBe(true)
  })

  it('capturedCommon dead / capturedPromoted off (jasir-oca)', () => {
    const cap: Move = { kind: 'step', pieceId: 'b0', from: '21', to: '11', capture: 't1' }

    const common = setup(PRESETS['jasir-oca'], { b0: '21', t1: '11' }, 'bottom')
    expect(has(common, cap)).toBe(true)
    const n1 = applyMove(common, cap)
    expect(piece(n1, 't1').status).toBe('dead')
    expect(piece(n1, 't1').at).toBeNull()

    const promo = setup(PRESETS['jasir-oca'], { b0: '21', t1: '11' }, 'bottom')
    piece(promo, 't1').promoted = true
    const n2 = applyMove(promo, cap)
    expect(piece(n2, 't1').status).toBe('off')
    expect(piece(n2, 't1').promoted).toBe(false)
  })

  it('on-capture-outside-camp (jarmo-ludos): captura dentro do campo inimigo não promove', () => {
    // b0 em 20 captura t1 em 01 (fileira 0 = campo do bottom)
    const inCamp = setup(PRESETS['jarmo-ludos'], { b0: '20', t1: '01' }, 'bottom')
    const n1 = applyMove(inCamp, { kind: 'step', pieceId: 'b0', from: '20', to: '01', capture: 't1' })
    expect(piece(n1, 'b0').promoted).toBe(false)

    // b0 em 21 captura t1 em 11 (fora do campo): promove
    const outside = setup(PRESETS['jarmo-ludos'], { b0: '21', t1: '11' }, 'bottom')
    const n2 = applyMove(outside, { kind: 'step', pieceId: 'b0', from: '21', to: '11', capture: 't1' })
    expect(piece(n2, 'b0').promoted).toBe(true)
  })

  it('applyMove: lance ilegal lança erro e não altera o estado', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    const before = JSON.stringify(s)
    // peça do top na vez do bottom
    expect(() => applyMove(s, { kind: 'step', pieceId: 't0', from: '00', to: '10' })).toThrow()
    // casa ocupada por aliada
    expect(() => applyMove(s, { kind: 'step', pieceId: 'b1', from: '41', to: '40' })).toThrow()
    expect(JSON.stringify(s)).toBe(before)
  })
})
