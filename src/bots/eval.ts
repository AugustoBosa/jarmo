// Nota da posição (função de avaliação), sempre do ponto de vista de Cima (top); Baixo = o mesmo com sinal trocado.
// B1: nota = 10 × diferença de pontos − (distância total de Cima ao campo − distância total de Baixo).
// Jazir (vence quem leva todas as suas peças ao campo, 'ender'): pontos não decidem; vale só a corrida
// (capturar encurta a corrida do adversário, porque a peça comum capturada sai do jogo).
// Pesos chutados; o B7 ajusta. Fim de partida: ±WIN + diferença de pontos finais.
import { NODES, campRow, forwardDelta, neighbors, rowOf, type NodeId, type Side } from '../engine/board'
import { moveParts, score, type GameState } from '../engine/game'
import type { RuleConfig } from '../engine/rules'

export const WIN = 1000
export const W_POINTS = 10
export const W_DIST = 1
export const W_STUCK = 6 // Jazir: lado com poucos lances corre o risco de ficar sem lance e perder

// Passos de cada casa até o campo inimigo, para uma peça comum de `side` (busca em largura, ignora peças).
const cache = new Map<string, Map<NodeId, number>>()
export function campDistances(rules: RuleConfig, side: Side): Map<NodeId, number> {
  const forwardOnly = rules.movement !== 'any'
  const k = `${side}${forwardOnly}${rules.jasirEdge}`
  let dist = cache.get(k)
  if (dist) return dist
  dist = new Map()
  const queue = NODES.filter((n) => rowOf(n) === campRow(side))
  for (const n of queue) dist.set(n, 0)
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i]
    for (const u of neighbors(v, rules.jasirEdge)) {
      if (dist.has(u) || (forwardOnly && forwardDelta(side, u, v) < 0)) continue
      dist.set(u, dist.get(v)! + 1)
      queue.push(u)
    }
  }
  cache.set(k, dist)
  return dist
}

// Soma dos passos das peças de `side`. Peça fora do tabuleiro (pode voltar) = da fileira inicial + 1; peça morta não conta.
export function totalDistance(s: GameState, side: Side): number {
  const d = campDistances(s.rules, side)
  const fromHome = Math.max(...d.values()) + 1
  let sum = 0
  for (const p of s.pieces) {
    if (p.owner !== side) continue
    if (p.status === 'board') sum += d.get(p.at!) ?? fromHome
    else if (p.status === 'off') sum += fromHome
  }
  return sum
}

export function evalB1(s: GameState): number {
  if (s.result) {
    const { winner, points } = s.result
    const margin = points.top - points.bottom
    return winner === 'top' ? WIN + margin : winner === 'bottom' ? -WIN + margin : 0
  }
  const race = -W_DIST * (totalDistance(s, 'top') - totalDistance(s, 'bottom'))
  if (s.rules.winnerBy === 'ender') return race - W_STUCK * (lowMobility(s, 'top') - lowMobility(s, 'bottom'))
  const sc = score(s)
  return W_POINTS * (sc.top - sc.bottom) + race
}

// 1 se o lado tem no máximo 1 lance possível (perto de ficar sem lance), senão 0
function lowMobility(s: GameState, side: Side): number {
  const p = moveParts({ ...s, turn: side, phase: 'move', history: [] })
  return p.free.length + p.protectedCaps.length <= 1 ? 1 : 0
}
