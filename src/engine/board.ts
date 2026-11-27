import data from './board.json'

export type Side = 'top' | 'bottom'
export type NodeId = string // `${row}${col}`, ex.: '21'

const toId = (p: number[]): NodeId => `${p[0]}${p[1]}`

export const NODES: NodeId[] = data.nodes.map((n) => n.id)
export const EDGES: [NodeId, NodeId][] = data.edges.map(([a, b]) => [toId(a), toId(b)])
export const JASIR_EDGES: [NodeId, NodeId][] = data.jasirEdges.map(([a, b]) => [toId(a), toId(b)])

export const rowOf = (n: NodeId): number => Number(n[0])
export const colOf = (n: NodeId): number => Number(n[1])

// Listas de adjacencia, montadas uma vez
const baseAdj = new Map<NodeId, NodeId[]>()
const jasirAdj = new Map<NodeId, NodeId[]>()
for (const n of NODES) {
  baseAdj.set(n, [])
  jasirAdj.set(n, [])
}
const link = (adj: Map<NodeId, NodeId[]>, [a, b]: [NodeId, NodeId]) => {
  adj.get(a)!.push(b)
  adj.get(b)!.push(a)
}
EDGES.forEach((e) => {
  link(baseAdj, e)
  link(jasirAdj, e)
})
JASIR_EDGES.forEach((e) => link(jasirAdj, e))

export function neighbors(n: NodeId, jasirEdge: boolean): NodeId[] {
  return [...(jasirEdge ? jasirAdj : baseAdj).get(n)!]
}

export const opponent = (s: Side): Side => (s === 'top' ? 'bottom' : 'top')
export const homeRow = (s: Side): number => (s === 'top' ? 0 : 4)
export const campRow = (s: Side): number => (s === 'top' ? 4 : 0)

// >0 avanca para o campo inimigo, 0 mesma fileira, <0 recua
export function forwardDelta(s: Side, from: NodeId, to: NodeId): number {
  const d = rowOf(to) - rowOf(from)
  return s === 'top' ? d : -d
}
