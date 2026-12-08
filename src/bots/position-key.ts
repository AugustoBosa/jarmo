// Chave da posição física: estado de cada casa + peças fora/mortas de cada lado. Sem vez, sem histórico.
// 25 casas × 5 estados (0 vazia, 1 top, 2 top promovida, 3 bottom, 4 bottom promovida).
// lo = casas 0..12 em base 5 (< 2^31); hi = casas 13..24 em base 5 × 1296 + contagens (6^4), < 2^53.
// Texto: `${hi em base36}.${lo em base36}`. Peças do mesmo lado são iguais: o id não entra.
import { NODES, type NodeId, type Side } from '../engine/board'
import type { GameState, Piece } from '../engine/game'
import type { RuleConfig } from '../engine/rules'

export interface Board {
  cells: number[] // 25 valores 0..4, na ordem de NODES
  off: Record<Side, number>
  dead: Record<Side, number>
}

const cellOf = (p: Piece): number => (p.owner === 'top' ? 1 : 3) + (p.promoted ? 1 : 0)

export function boardOf(s: GameState): Board {
  const cells = new Array<number>(25).fill(0)
  const off = { top: 0, bottom: 0 }
  const dead = { top: 0, bottom: 0 }
  for (const p of s.pieces) {
    if (p.status === 'board') cells[NODES.indexOf(p.at!)] = cellOf(p)
    else if (p.status === 'off') off[p.owner]++
    else dead[p.owner]++
  }
  return { cells, off, dead }
}

export function keyOf(b: Board): string {
  let lo = 0
  for (let i = 12; i >= 0; i--) lo = lo * 5 + b.cells[i]
  let hi = 0
  for (let i = 24; i >= 13; i--) hi = hi * 5 + b.cells[i]
  const counts = ((b.off.top * 6 + b.off.bottom) * 6 + b.dead.top) * 6 + b.dead.bottom
  return `${(hi * 1296 + counts).toString(36)}.${lo.toString(36)}`
}

export const encode = (s: GameState): string => keyOf(boardOf(s))

export function decode(key: string): Board {
  const [h, l] = key.split('.')
  let lo = parseInt(l, 36)
  let hi = parseInt(h, 36)
  let counts = hi % 1296
  hi = Math.floor(hi / 1296)
  const cells: number[] = []
  for (let i = 0; i < 13; i++) { cells.push(lo % 5); lo = Math.floor(lo / 5) }
  for (let i = 13; i < 25; i++) { cells.push(hi % 5); hi = Math.floor(hi / 5) }
  const deadB = counts % 6; counts = Math.floor(counts / 6)
  const deadT = counts % 6; counts = Math.floor(counts / 6)
  const offB = counts % 6
  const offT = Math.floor(counts / 6)
  return { cells, off: { top: offT, bottom: offB }, dead: { top: deadT, bottom: deadB } }
}

// Estado jogável a partir da chave (para o explorador e para estudos). Ids novos, histórico vazio.
export function stateOf(key: string, rules: RuleConfig, turn: Side, phase: GameState['phase'] = 'move'): GameState {
  const b = decode(key)
  const pieces: Piece[] = []
  const n = { top: 0, bottom: 0 }
  const add = (owner: Side, at: NodeId | null, status: Piece['status'], promoted: boolean) =>
    pieces.push({ id: `${owner[0]}${n[owner]++}`, owner, at, status, promoted })
  b.cells.forEach((c, i) => { if (c) add(c <= 2 ? 'top' : 'bottom', NODES[i], 'board', c === 2 || c === 4) })
  for (const side of ['top', 'bottom'] as Side[]) {
    for (let i = 0; i < b.off[side]; i++) add(side, null, 'off', false)
    for (let i = 0; i < b.dead[side]; i++) add(side, null, 'dead', false)
  }
  return { rules, pieces, turn, phase, history: [], result: null }
}
