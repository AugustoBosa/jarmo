import { describe, expect, it } from 'vitest'
import { applyMove, legalMoves, newGame } from '../engine/game'
import { DEFAULT_PRESETS, PRESETS, type PresetId } from '../engine/rules'
import { rng } from '../engine/rng'
import { decode, encode, keyOf, stateOf } from './position-key'
import { PositionTable, mergeRecord, parseJSONL, codeMove, moveCode } from './position-table'
import { monteCarloBot, opportunistBot, playGame, randomBot, replay, rollout, runMatch, tourPairs, type Decision, type GameLog, type ThoughtNode } from './bot'
import { campDistances, evalB1 } from './eval'
import { perft } from './perft'

// só as regras do jogo entre pessoas (decisão 2026-12-07)
const IDS: PresetId[] = Object.values(DEFAULT_PRESETS)

describe('chave da posição', () => {
  it('ida e volta em posições de partidas aleatórias', () => {
    const rand = rng(7)
    for (const id of IDS) {
      let s = newGame(PRESETS[id], 'bottom')
      for (let i = 0; i < 200 && !s.result; i++) {
        const key = encode(s)
        expect(keyOf(decode(key))).toBe(key)
        expect(encode(stateOf(key, s.rules, s.turn))).toBe(key)
        const moves = legalMoves(s).filter((m) => m.kind !== 'resign')
        s = applyMove(s, moves[Math.floor(rand() * moves.length)])
      }
    }
  })

  it('posição inicial: lados diferentes, chaves diferentes por peça promovida', () => {
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    const t = structuredClone(s)
    t.pieces[0].promoted = true
    expect(encode(t)).not.toBe(encode(s))
  })
})

describe('tabela de posições', () => {
  it('lances da tabela = lances do motor (sem desistir), em toda posição das partidas', () => {
    const rand = rng(11)
    for (const id of IDS) {
      const table = new PositionTable()
      let s = newGame(PRESETS[id], 'top')
      for (let i = 0; i < 300 && !s.result; i++) {
        const fromTable = table.moves(s).map((m) => JSON.stringify(m)).sort()
        const fromEngine = legalMoves(s).filter((m) => m.kind !== 'resign').map((m) => JSON.stringify(m)).sort()
        expect(fromTable).toEqual(fromEngine)
        s = applyMove(s, randomBot.pick(s, table, rand))
      }
    }
  })

  it('código do lance volta ao mesmo lance', () => {
    const s = newGame(PRESETS['jasir-oca'], 'bottom')
    for (const m of legalMoves(s)) expect(codeMove(s, moveCode(m))).toEqual(m)
  })

  it('nota mais funda substitui a mais rasa; merge junta entradas', () => {
    const table = new PositionTable()
    const s = newGame(PRESETS['jarmo-brainking'], 'bottom')
    table.putEval(s, 'x', { top: 1, bottom: -1, depth: 3 })
    table.putEval(s, 'x', { top: 9, bottom: -9, depth: 1 })
    expect(table.getEval(s, 'x')?.top).toBe(1)
    expect(table.getEval(s, 'x', 4)).toBeUndefined()
    expect(table.getEval(s, 'material')).toEqual({ top: 5, bottom: 5, depth: 0 })
    const other = new PositionTable()
    other.entry({ ...s, turn: 'top' })
    const [a] = parseJSONL(table.toJSONL())
    const [b] = parseJSONL(other.toJSONL())
    expect(Object.keys(mergeRecord(a, b).turns).sort()).toEqual(['bottom', 'top'])
  })
})

describe('B0 aleatório', () => {
  it('1.000 partidas sem travar nos 2 presets padrão', () => {
    for (const id of IDS) {
      const table = new PositionTable()
      const rand = rng(1)
      for (let g = 0; g < 500; g++) {
        const r = playGame(PRESETS[id], g % 2 ? 'top' : 'bottom', { top: randomBot, bottom: randomBot }, table, rand)
        expect(r.capped).toBe(false)
      }
    }
  }, 120_000)
})

describe('perft', () => {
  it('profundidade 1 a 4 no Jarmo e no Jazir (mudou? o gerador de lances mudou)', () => {
    const out: Record<string, number[]> = {}
    for (const id of IDS) out[id] = [1, 2, 3, 4].map((d) => perft(newGame(PRESETS[id], 'bottom'), d))
    expect(out).toMatchInlineSnapshot(`
      {
        "jarmo-brainking": [
          10,
          110,
          1210,
          14189,
        ],
        "jasir-oca": [
          10,
          110,
          1034,
          10754,
        ],
      }
    `)
  }, 120_000)
})

describe('B1 Oportunista', () => {
  it('distância ao campo: 0 no campo, 2 ou mais na fileira inicial, todas as casas alcançáveis', () => {
    for (const id of IDS) {
      const d = campDistances(PRESETS[id], 'bottom')
      expect(d.size).toBe(25)
      expect(d.get('02')).toBe(0)
      for (const c of ['40', '41', '42', '43', '44']) expect(d.get(c)!).toBeGreaterThanOrEqual(2) // linhas longas: 2 a 3 passos
    }
  })

  it('nota da posição inicial é 0 (posição simétrica)', () => {
    for (const id of IDS) expect(Math.abs(evalB1(newGame(PRESETS[id], 'bottom')))).toBe(0)
  })

  it('vence o B0 em pelo menos 90% das partidas, em pares com troca de lado (critério da Etapa 1)', () => {
    for (const id of IDS) {
      const t = runMatch(PRESETS[id], opportunistBot, randomBot, 1000, new PositionTable(), rng(2))
      expect(t.a.win / t.games).toBeGreaterThanOrEqual(0.9)
    }
  }, 120_000)
})

describe('B2 Monte Carlo', () => {
  it('simulação termina e devolve 1, ½ ou 0; não muda a posição de partida', () => {
    const rand = rng(3)
    for (const id of IDS) {
      const s = newGame(PRESETS[id], 'bottom')
      const before = JSON.stringify(s)
      for (let i = 0; i < 50; i++) expect([0, 0.5, 1]).toContain(rollout(s, rand))
      expect(JSON.stringify(s)).toBe(before)
    }
  })

  it('reusa as simulações da tabela: com n suficiente, não simula de novo', () => {
    const s = newGame(PRESETS[IDS[0]], 'bottom')
    const table = new PositionTable()
    monteCarloBot(10).pick(s, table, rng(1))
    const child = applyMove(s, table.moves(s)[0])
    expect(table.getEval(child, 'b2')!.n).toBe(10)
    const saved = JSON.stringify(table.getEval(child, 'b2'))
    monteCarloBot(10).pick(s, table, rng(9)) // mesma pedida: nada muda
    expect(JSON.stringify(table.getEval(child, 'b2'))).toBe(saved)
    monteCarloBot(25).pick(s, table, rng(9)) // pedida maior: só completa até 25
    expect(table.getEval(child, 'b2')!.n).toBe(25)
  })

  it('vence o B0 com folga (≥ 90%), em pares com troca de lado (critério da Etapa 2)', () => {
    for (const id of IDS) {
      const t = runMatch(PRESETS[id], monteCarloBot(10), randomBot, 20, new PositionTable(), rng(2))
      expect(t.a.win / t.games).toBeGreaterThanOrEqual(0.9)
    }
  }, 120_000)
})

describe('Arena: registro e pensamento', () => {
  it('com out preenchido, cada bot escolhe o mesmo lance que sem out (mesma semente)', () => {
    for (const id of IDS) {
      let s = newGame(PRESETS[id], 'bottom')
      const rand = rng(5)
      for (let i = 0; i < 6 && !s.result; i++) s = applyMove(s, randomBot.pick(s, new PositionTable(), rand))
      for (const bot of [randomBot, opportunistBot, monteCarloBot(8)]) {
        const plain = bot.pick(s, new PositionTable(), rng(4))
        const d: Decision = { chosen: '', candidates: [] }
        const traced = bot.pick(s, new PositionTable(), rng(4), d, 3)
        expect(traced).toEqual(plain)
        expect(d.chosen).toBe(moveCode(plain))
        expect(d.candidates.length).toBe(new PositionTable().moves(s).length)
      }
    }
  })

  it('árvore do B2: n do candidato = simulações; filhos somam o n do pai', () => {
    const s = newGame(PRESETS['jasir-oca'], 'bottom')
    const d: Decision = { chosen: '', candidates: [] }
    monteCarloBot(12).pick(s, new PositionTable(), rng(1), d, 3)
    const check = (n: ThoughtNode) => {
      if (!n.children) return
      expect(n.children.reduce((a, c) => a + c.n!, 0)).toBe(n.n)
      n.children.forEach(check)
    }
    for (const c of d.candidates) { expect(c.n).toBe(12); expect(c.children?.length).toBeGreaterThan(0); check(c) }
  })

  it('partida gravada se refaz até o mesmo resultado', () => {
    for (const id of IDS) {
      const log: GameLog = { moves: [], decisions: [] }
      const r = playGame(PRESETS[id], 'top', { top: opportunistBot, bottom: randomBot }, new PositionTable(), rng(3), log)
      expect(log.moves.length).toBe(r.plies)
      expect(log.decisions.length).toBe(r.plies)
      expect(replay(PRESETS[id], 'top', log.moves).result).toEqual(r.result)
    }
  })

  it('torneio todos × todos: um lote por par, sem repetir', () => {
    expect(tourPairs(['b0', 'b1', 'b2'])).toEqual([['b0', 'b1'], ['b0', 'b2'], ['b1', 'b2']])
  })
})
