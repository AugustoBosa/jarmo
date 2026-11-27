import { describe, it, expect } from 'vitest'
import { NODES, EDGES, rowOf, colOf, neighbors, forwardDelta, type NodeId } from './board'

const key = (a: NodeId, b: NodeId) => [a, b].sort().join('-')
const edgeSet = new Set(EDGES.map(([a, b]) => key(a, b)))

// Aplica uma transformacao aos nos de cada aresta
const mapEdges = (f: (r: number, c: number) => [number, number]) =>
  EDGES.filter(([a, b]) => {
    const [ra, ca] = [rowOf(a), colOf(a)]
    const [rb, cb] = [rowOf(b), colOf(b)]
    const [ia, ja] = f(ra, ca)
    const [ib, jb] = f(rb, cb)
    return edgeSet.has(key(`${ia}${ja}`, `${ib}${jb}`))
  }).length

describe('board', () => {
  it('tem 25 nos, 37 arestas, sem repeticao nem laco', () => {
    expect(NODES).toHaveLength(25)
    expect(EDGES).toHaveLength(37)
    expect(edgeSet.size).toBe(37)
    expect(EDGES.every(([a, b]) => a !== b)).toBe(true)
  })

  it('graus e vizinhos', () => {
    expect(neighbors('41', false)).toEqual(['20'])
    expect(neighbors('21', false)).toHaveLength(6)
    expect(neighbors('23', false)).toHaveLength(6)
    expect(neighbors('21', false)).not.toContain('22')
    expect(neighbors('21', true)).toContain('22')
    expect(neighbors('22', true)).toContain('21')
  })

  it('simetria falsa: 180 graus mantem 30 arestas, espelho mantem 26', () => {
    expect(mapEdges((r, c) => [4 - r, 4 - c])).toBe(30)
    expect(mapEdges((r, c) => [r, 4 - c])).toBe(26)
  })

  it('fileiras 0 e 4 nao se ligam entre si nem internamente', () => {
    for (const [a, b] of EDGES) {
      const ra = rowOf(a)
      const rb = rowOf(b)
      expect(ra === rb && (ra === 0 || ra === 4)).toBe(false)
      expect([ra, rb].sort().join()).not.toBe('0,4')
    }
  })

  it('forwardDelta', () => {
    expect(forwardDelta('bottom', '41', '20')).toBe(2)
    expect(forwardDelta('top', '20', '41')).toBe(2)
    expect(forwardDelta('top', '41', '20')).toBe(-2)
    expect(forwardDelta('top', '21', '23')).toBe(0)
  })
})
