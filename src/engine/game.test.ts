import { describe, it, expect } from 'vitest'
import { PRESETS } from './rules'
import type { PresetId, RuleConfig } from './rules'
import { type NodeId, type Side, neighbors, rowOf } from './board'
import { type GameState, type Move, newGame, pieceAt, legalMoves, applyMove, score, timeout } from './game'
import { rng } from './rng'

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
    const moves = legalMoves(s).filter((m) => m.kind !== 'resign')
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
    // b2..b4 'dead' e não 'off': peça off geraria reposição (lance livre, Jazir) e tiraria a proteção
    const alone = setup(PRESETS['jasir-oca'], { b0: '20', t1: '01', b2: null, b3: null, b4: null }, 'bottom')
    for (const id of ['b2', 'b3', 'b4']) piece(alone, id).status = 'dead'
    expect(legalMoves(alone)).toEqual([cap, { kind: 'resign' }])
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
    const s = newGame(PRESETS['jarmo-oca'], 'bottom')
    const before = JSON.stringify(s)
    // peça do top na vez do bottom
    expect(() => applyMove(s, { kind: 'step', pieceId: 't0', from: '00', to: '10' })).toThrow()
    // casa ocupada por aliada
    expect(() => applyMove(s, { kind: 'step', pieceId: 'b1', from: '41', to: '40' })).toThrow()
    expect(JSON.stringify(s)).toBe(before)
  })
})

describe('reposição', () => {
  const reenterTo = (s: GameState) =>
    legalMoves(s).filter((m) => m.kind !== 'resign').map((m) => (m.kind === 'reenter' ? `reenter:${m.pieceId}>${m.to}` : m.kind))

  it('a) promovida chega ao campo com peça off: reenter-after, reposição libera a vez', () => {
    // b0 (promovida) sai de 12 para 00 (campo do bottom); t0 fora; b1 off
    const s = setup(PRESETS['jarmo-oca'], { b0: '12', t0: null, b1: null }, 'bottom')
    piece(s, 'b0').promoted = true
    const n = applyMove(s, { kind: 'step', pieceId: 'b0', from: '12', to: '00' })
    expect(n.phase).toBe('reenter-after')
    expect(n.turn).toBe('bottom')
    // casas livres da fileira 4: 40 (b0 saiu) e 41 (b1 off)
    expect(reenterTo(n)).toEqual(['reenter:b1>40', 'reenter:b1>41'])
    const r = applyMove(n, { kind: 'reenter', pieceId: 'b1', to: '40' })
    expect(piece(r, 'b0').promoted).toBe(false)
    expect(piece(r, 'b1').status).toBe('board')
    expect(piece(r, 'b1').at).toBe('40')
    expect(r.turn).toBe('top')
    expect(r.phase).toBe('move')
    expect(r.history.at(-1)?.move).toEqual({ kind: 'reenter', pieceId: 'b1', to: '40' })
  })

  it('b) direito guardado sem peça off; reposição no fim do próximo turno do dono, depois do lance', () => {
    // sem peça off: b0 chega ao campo, turno passa normal e ela continua promovida
    const s = setup(PRESETS['jarmo-oca'], { b0: '12', t0: null, b2: '20' }, 'bottom')
    piece(s, 'b0').promoted = true
    const n1 = applyMove(s, { kind: 'step', pieceId: 'b0', from: '12', to: '00' })
    expect(n1.turn).toBe('top')
    expect(n1.phase).toBe('move')
    expect(piece(n1, 'b0').promoted).toBe(true)

    // top captura b2 (fica off): o turno do bottom começa normal, com lance
    const n2 = applyMove(n1, { kind: 'step', pieceId: 't1', from: '01', to: '20', capture: 'b2' })
    expect(n2.turn).toBe('bottom')
    expect(n2.phase).toBe('move')
    expect(legalMoves(n2).some((m) => m.kind === 'reenter')).toBe(false)

    // depois do lance do bottom, vem a reposição (fim do turno)
    const step = legalMoves(n2).find((m) => m.kind === 'step' && m.to !== '40' && m.to !== '42')!
    const n3 = applyMove(n2, step)
    expect(n3.phase).toBe('reenter-after')
    expect(n3.turn).toBe('bottom')
    const r = reenterTo(n3)[0].split('>')[1]
    const n4 = applyMove(n3, { kind: 'reenter', pieceId: 'b2', to: r })
    expect(n4.turn).toBe('top')
    expect(piece(n4, 'b0').promoted).toBe(false)
  })

  it('c) sem casa livre não repõe; abrindo casa com lance próprio, repõe logo após o lance', () => {
    // fileira 4: 40..43 top (paradas, não se movem), 44 b2; b0 promovida em 00; b1 off
    const base = {
      b0: '00', b1: null, b2: '44', b3: '31', b4: '22',
      t0: '40', t1: '41', t2: '42', t3: '43',
    }
    const s = setup(PRESETS['jarmo-oca'], base, 'bottom')
    piece(s, 'b0').promoted = true
    const n = applyMove(s, { kind: 'step', pieceId: 'b4', from: '22', to: '10' })
    expect(n.turn).toBe('top')
    expect(n.phase).toBe('move')

    // b2 sai de 44 para 32: abre casa e o direito vale na sequência do mesmo jogador
    const s2 = setup(PRESETS['jarmo-oca'], base, 'bottom')
    piece(s2, 'b0').promoted = true
    const o = applyMove(s2, { kind: 'step', pieceId: 'b2', from: '44', to: '32' })
    expect(o.phase).toBe('reenter-after')
    expect(o.turn).toBe('bottom')
    expect(reenterTo(o)).toEqual(['reenter:b1>44'])
  })

  it('d) jarmo-ludos: skip-reentry aparece e encerra a reposição sem gastar o direito', () => {
    const s = setup(PRESETS['jarmo-ludos'], { b0: '12', t0: null, b1: null }, 'bottom')
    piece(s, 'b0').promoted = true
    const n = applyMove(s, { kind: 'step', pieceId: 'b0', from: '12', to: '00' })
    expect(has(n, { kind: 'skip-reentry' })).toBe(true)
    const r = applyMove(n, { kind: 'skip-reentry' })
    expect(r.turn).toBe('top')
    expect(r.phase).toBe('move')
    expect(piece(r, 'b0').promoted).toBe(true)
    expect(piece(r, 'b1').status).toBe('off')
  })

  it('e) jasir-oca (turn-cost): promovida capturada fica off; reposição aparece junto com steps e encerra o turno', () => {
    const s = setup(PRESETS['jasir-oca'], { b2: '20' }, 'top')
    piece(s, 'b2').promoted = true
    // t1 em 01 captura b2 promovida em 20
    const n = applyMove(s, { kind: 'step', pieceId: 't1', from: '01', to: '20', capture: 'b2' })
    expect(piece(n, 'b2').status).toBe('off')
    expect(piece(n, 'b2').promoted).toBe(false)
    expect(n.turn).toBe('bottom')
    expect(n.phase).toBe('move')
    expect(has(n, { kind: 'reenter', pieceId: 'b2', to: '42' })).toBe(true)
    expect(legalMoves(n).some((m) => m.kind === 'step')).toBe(true)
    const r = applyMove(n, { kind: 'reenter', pieceId: 'b2', to: '42' })
    expect(piece(r, 'b2').status).toBe('board')
    expect(piece(r, 'b2').at).toBe('42')
    expect(r.turn).toBe('top')
  })

  it('f) jasir-oca: peça dead nunca gera reenter', () => {
    const s = setup(PRESETS['jasir-oca'], { b2: '20' }, 'top')
    const n = applyMove(s, { kind: 'step', pieceId: 't1', from: '01', to: '20', capture: 'b2' })
    expect(piece(n, 'b2').status).toBe('dead')
    expect(legalMoves(n).some((m) => m.kind === 'reenter')).toBe(false)
  })
})

describe('repetição, fim e pontos', () => {
  const mv = (pieceId: string, from: NodeId, to: NodeId): Move => ({ kind: 'step', pieceId, from, to })
  const has = (s: GameState, m: Move) =>
    legalMoves(s).some((x) => JSON.stringify(x) === JSON.stringify(m))
  const run = (s: GameState, seq: [string, NodeId, NodeId][]) =>
    seq.reduce((acc, [id, f, t]) => applyMove(acc, mv(id, f, t)), s)

  it('a) block N=4: o 5º vai-e-volta é ilegal; outro destino da mesma peça continua legal', () => {
    // b0 oscila 20↔41 (b1 fora da casa 41); t0 oscila 00↔12
    const s = run(setup(PRESETS['jarmo-brainking'], { b0: '20', b1: null }, 'bottom'), [
      ['b0', '20', '41'], ['t0', '00', '12'],
      ['b0', '41', '20'], ['t0', '12', '00'],
      ['b0', '20', '41'], ['t0', '00', '12'],
      ['b0', '41', '20'], ['t0', '12', '00'],
    ])
    expect(s.turn).toBe('bottom')
    expect(s.result).toBeNull()
    expect(has(s, mv('b0', '20', '41'))).toBe(false)
    expect(has(s, { kind: 'step', pieceId: 'b0', from: '20', to: '01', capture: 't1' })).toBe(true)
  })

  it('b) block N=1 (jarmo-bead): voltar imediatamente é ilegal', () => {
    const s = run(setup(PRESETS['jarmo-bead'], { b0: '20', b1: null }, 'bottom'), [
      ['b0', '20', '41'], ['t0', '00', '12'],
    ])
    expect(has(s, mv('b0', '41', '20'))).toBe(false)
    expect(legalMoves(s).length).toBeGreaterThan(0)
  })

  it('c) ends-game (jarmo-ludos): os dois fazem vai-e-volta 4 vezes → repetição', () => {
    const s0 = setup(PRESETS['jarmo-ludos'], { b0: '20', b1: null, t0: '10' }, 'bottom')
    const seq: [string, NodeId, NodeId][] = [
      ['b0', '20', '41'], ['t0', '10', '22'],
      ['b0', '41', '20'], ['t0', '22', '10'],
      ['b0', '20', '41'], ['t0', '10', '22'],
      ['b0', '41', '20'],
    ]
    const almost = run(s0, seq)
    expect(almost.result).toBeNull() // só o bottom tem 4; o top ainda não
    const end = applyMove(almost, mv('t0', '22', '10'))
    expect(end.result?.reason).toBe('repetition')
    expect(end.result?.winner).toBe('top') // 5 a 4 por pontos
  })

  it('d) all-in-camp (jarmo-brainking): bottom com todas as peças no campo vence por pontos (10 a 0)', () => {
    const s = setup(PRESETS['jarmo-brainking'], {
      b0: '12', b1: '01', b2: '02', b3: '03', b4: '04',
      t0: null, t1: null, t2: null, t3: null, t4: null,
    }, 'bottom')
    const n = applyMove(s, mv('b0', '12', '00'))
    expect(n.result).toEqual({ reason: 'all-in-camp', winner: 'bottom', points: { top: 0, bottom: 10 }, ender: 'bottom' })
  })

  it('d2) empate por pontos (brainking) → vencedor null', () => {
    // bottom: 2 paradas (4 pts); top: 4 no tabuleiro fora do campo (4 pts)
    const cfg = { b0: '12', b1: '01', b2: null, b3: null, b4: null, t0: '13', t1: null, t2: '02', t3: '03', t4: '04' }
    const n = applyMove(setup(PRESETS['jarmo-brainking'], cfg, 'bottom'), mv('b0', '12', '00'))
    expect(n.result).toEqual({ reason: 'all-in-camp', winner: null, points: { top: 4, bottom: 4 }, ender: 'bottom' })
  })

  it('e) jarmo-ludos: empate por pontos desempata por campCount', () => {
    const cfg = { b0: '12', b1: '01', b2: null, b3: null, b4: null, t0: '13', t1: null, t2: '02', t3: '03', t4: '04' }
    const n = applyMove(setup(PRESETS['jarmo-ludos'], cfg, 'bottom'), mv('b0', '12', '00'))
    expect(n.result?.points).toEqual({ top: 4, bottom: 4 })
    expect(n.result?.winner).toBe('bottom') // 2 paradas a 0
  })

  it('f) jarmo-hidden: vencedor por campCount, mesmo com menos pontos', () => {
    // bottom: 2 paradas = 4 pts; top: 5 no tabuleiro fora do campo = 5 pts
    const cfg = { b0: '12', b1: '04', b2: null, b3: null, b4: null, t0: '13', t1: '11', t2: '23', t3: '33', t4: '03' }
    const n = applyMove(setup(PRESETS['jarmo-hidden'], cfg, 'bottom'), mv('b0', '12', '00'))
    expect(n.result?.points).toEqual({ top: 5, bottom: 4 })
    expect(n.result?.winner).toBe('bottom')
  })

  it('g) jasir-oca: all-in-camp → winner = ender; pontos = peças board do vencedor; off não conta', () => {
    const cfg = { b0: '12', b1: '01', b2: null, b3: null, b4: null, t0: '13', t1: null, t2: '02', t3: '03', t4: '04' }
    const n = applyMove(setup(PRESETS['jasir-oca'], cfg, 'bottom'), mv('b0', '12', '00'))
    expect(n.result).toEqual({ reason: 'all-in-camp', winner: 'bottom', points: { top: 0, bottom: 2 }, ender: 'bottom' })
  })

  it('h) no-moves (jasir-oca): top sem lance (peça presa a ocupar a frente) → vence o bottom', () => {
    // top: t0 em 30 bloqueado por t1 em 42 (aliada parada no campo) e 22 é para trás;
    // t2..t4 dead (sem reposição). bottom só move b0 de 23 para 13.
    const s = setup(PRESETS['jasir-oca'], {
      b0: '23', b1: null, b2: null, b3: null, b4: null, t0: '30', t1: '42', t2: null, t3: null, t4: null,
    }, 'bottom')
    for (const id of ['t2', 't3', 't4']) s.pieces.find((p) => p.id === id)!.status = 'dead'
    const n = applyMove(s, mv('b0', '23', '13'))
    expect(n.result).toEqual({ reason: 'no-moves', winner: 'bottom', points: { top: 0, bottom: 1 }, stuck: 'top' })
  })

  it('i) loserMayEnd (jarmo-ludos): end-game só para quem tem menos pontos; aplicar encerra com loser-ended', () => {
    const sBottom = setup(PRESETS['jarmo-ludos'], { b4: null }, 'bottom') // bottom 4 x top 5
    expect(legalMoves(sBottom).slice(-2)).toEqual([{ kind: 'end-game' }, { kind: 'resign' }])
    const sTop = setup(PRESETS['jarmo-ludos'], { b4: null }, 'top')
    expect(legalMoves(sTop).some((m) => m.kind === 'end-game')).toBe(false)
    const n = applyMove(sBottom, { kind: 'end-game' })
    expect(n.result).toEqual({ reason: 'loser-ended', winner: 'top', points: { top: 5, bottom: 4 } })
  })

  it('j) 200 partidas aleatórias por preset: sem casa dupla, sem lado com mais de 5 peças; algumas terminam', () => {
    let terminadas = 0
    let violacoes = 0
    for (const id of Object.keys(PRESETS) as PresetId[]) {
      const r = rng(1234)
      for (let g = 0; g < 200; g++) {
        let s = newGame(PRESETS[id], g % 2 ? 'top' : 'bottom')
        for (let i = 0; i < 400 && s.result === null; i++) {
          const moves = legalMoves(s).filter((m) => m.kind !== 'resign')
          if (moves.length === 0) { violacoes++; break }
          s = applyMove(s, moves[Math.floor(r() * moves.length)])
          const occ = s.pieces.filter((p) => p.status === 'board').map((p) => p.at)
          if (new Set(occ).size !== occ.length) violacoes++
          if (s.pieces.filter((p) => p.owner === 'top').length > 5) violacoes++
          if (s.pieces.filter((p) => p.owner === 'bottom').length > 5) violacoes++
        }
        if (s.result !== null) terminadas++
      }
    }
    expect(violacoes).toBe(0)
    expect(terminadas).toBeGreaterThan(0)
  }, 120000)
})

describe('desistência e tempo', () => {
  it('resign fica no fim de legalMoves, nas fases move e reenter-after', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    expect(legalMoves(s).at(-1)).toEqual({ kind: 'resign' })

    const r = setup(PRESETS['jarmo-oca'], { b0: '12', t0: null, b1: null }, 'bottom')
    piece(r, 'b0').promoted = true
    const n = applyMove(r, { kind: 'step', pieceId: 'b0', from: '12', to: '00' })
    expect(n.phase).toBe('reenter-after')
    expect(legalMoves(n).at(-1)).toEqual({ kind: 'resign' })
    expect(legalMoves(n).filter((m) => m.kind === 'resign')).toHaveLength(1)
  })

  it('resign encerra com reason resigned, vencedor = oponente, pontos 2-1', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    const n = applyMove(s, { kind: 'resign' })
    expect(n.result).toEqual({ reason: 'resigned', winner: 'top', points: { top: 5, bottom: 5 }, stuck: 'bottom' })
    expect(legalMoves(n)).toEqual([])
  })

  it('timeout encerra com reason timeout, vencedor = oponente, pontos 2-1', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    const n = timeout(s, 'bottom')
    expect(n.result).toEqual({ reason: 'timeout', winner: 'top', points: { top: 5, bottom: 5 }, stuck: 'bottom' })
    expect(s.result).toBeNull()
  })

  it('timeout e resign: vencedor é sempre o oponente, em todo preset', () => {
    for (const id of Object.keys(PRESETS) as PresetId[]) {
      const s = newGame(PRESETS[id], 'bottom')
      expect(timeout(s, 'bottom').result?.winner).toBe('top')
      expect(applyMove(s, { kind: 'resign' }).result?.winner).toBe('top')
      expect(timeout(s, 'top').result?.winner).toBe('bottom')
    }
  })

  it('timeout em jogo já terminado não muda nada', () => {
    const done = applyMove(newGame(PRESETS['jarmo-brainking'], 'bottom'), { kind: 'resign' })
    expect(timeout(done, 'top')).toBe(done)
  })
})
