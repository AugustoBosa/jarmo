import type { RuleConfig } from './rules'
import { type Side, type NodeId, NODES, neighbors, rowOf, campRow, homeRow, opponent, forwardDelta } from './board'

export type PieceStatus = 'board' | 'off' | 'dead' // 'off' = capturada, pode voltar; 'dead' = nunca volta
export interface Piece { id: string; owner: Side; at: NodeId | null; status: PieceStatus; promoted: boolean }
export type Phase = 'move' | 'reenter-before' | 'reenter-after'
export type Move =
  | { kind: 'step'; pieceId: string; from: NodeId; to: NodeId; capture?: string } // capture = id da peça capturada
  | { kind: 'reenter'; pieceId: string; to: NodeId }
  | { kind: 'skip-reentry' }
  | { kind: 'end-game' }
export interface Result { reason: 'all-in-camp' | 'no-moves' | 'repetition' | 'loser-ended'; winner: Side | null; points: Record<Side, number>; ender?: Side; stuck?: Side }
export interface GameState { rules: RuleConfig; pieces: Piece[]; turn: Side; phase: Phase; history: { side: Side; move: Move }[]; result: Result | null }

export function newGame(rules: RuleConfig, first: Side): GameState {
  const pieces: Piece[] = []
  for (let c = 0; c < 5; c++) {
    pieces.push({ id: `t${c}`, owner: 'top', at: `0${c}`, status: 'board', promoted: false })
    pieces.push({ id: `b${c}`, owner: 'bottom', at: `4${c}`, status: 'board', promoted: false })
  }
  return { rules, pieces, turn: first, phase: 'move', history: [], result: null }
}

export function pieceAt(s: GameState, n: NodeId): Piece | undefined {
  return s.pieces.find((p) => p.status === 'board' && p.at === n)
}

export function isStuck(p: Piece): boolean {
  return p.status === 'board' && p.at !== null && rowOf(p.at) === campRow(p.owner)
}

// Casas livres da fileira inicial de `side`
function freeHome(s: GameState, side: Side): NodeId[] {
  return NODES.filter((n) => rowOf(n) === homeRow(side) && !pieceAt(s, n))
}

// Jarmo: promovida parada no campo + peça 'off' + casa livre na fileira inicial
export function canReenter(s: GameState, side: Side): boolean {
  if (s.rules.reentry !== 'promoted-in-camp') return false
  const hasRight = s.pieces.some((p) => p.owner === side && p.promoted && isStuck(p))
  const hasOff = s.pieces.some((p) => p.owner === side && p.status === 'off')
  return hasRight && hasOff && freeHome(s, side).length > 0
}

// Reposições do jogador da vez; skip só nas fases de reposição e se a regra permitir
function reentryMoves(s: GameState): Move[] {
  const off = s.pieces.find((p) => p.owner === s.turn && p.status === 'off')
  if (!off) return []
  const moves: Move[] = freeHome(s, s.turn).map((to): Move => ({ kind: 'reenter', pieceId: off.id, to }))
  if (s.phase !== 'move' && s.rules.reentryOptional) moves.push({ kind: 'skip-reentry' })
  return moves
}

export function legalMoves(s: GameState): Move[] {
  if (s.result !== null) return []
  if (s.phase !== 'move') return reentryMoves(s)
  const free: Move[] = []
  const protectedCaps: Move[] = [] // só valem se não houver nenhum lance livre
  for (const p of s.pieces) {
    if (p.owner !== s.turn || p.status !== 'board' || p.at === null || isStuck(p)) continue
    const at = p.at
    const forwardOnly =
      s.rules.movement === 'forward-or-side' ||
      (s.rules.movement === 'forward-or-side-unless-promoted' && !p.promoted)
    for (const n of neighbors(at, s.rules.jasirEdge)) {
      if (forwardOnly && forwardDelta(p.owner, at, n) < 0) continue
      const other = pieceAt(s, n)
      if (!other) {
        free.push({ kind: 'step', pieceId: p.id, from: at, to: n })
        continue
      }
      if (other.owner === p.owner) continue
      if (isStuck(other) && !s.rules.campCapturable) continue
      const move: Move = { kind: 'step', pieceId: p.id, from: at, to: n, capture: other.id }
      if (s.rules.homeRowProtected && rowOf(n) === homeRow(other.owner)) protectedCaps.push(move)
      else free.push(move)
    }
  }
  // Jazir: repor é o lance do turno, então conta como lance livre
  if (s.rules.reentry === 'turn-cost') free.push(...reentryMoves(s))
  return free.length > 0 ? free : protectedCaps
}

// Passa a vez; o novo jogador começa repondo se tiver direito
function endTurn(s: GameState): void {
  s.turn = opponent(s.turn)
  s.phase = canReenter(s, s.turn) ? 'reenter-before' : 'move'
}

export function applyMove(s: GameState, m: Move): GameState {
  const key = JSON.stringify(m)
  if (!legalMoves(s).some((x) => JSON.stringify(x) === key)) throw new Error(`Lance ilegal: ${key}`)

  const side = s.turn
  const next: GameState = structuredClone(s)
  next.history.push({ side, move: m })

  if (m.kind === 'step') {
    const piece = next.pieces.find((p) => p.id === m.pieceId)!
    if (m.capture) {
      const victim = next.pieces.find((p) => p.id === m.capture)!
      victim.status = victim.promoted ? s.rules.capturedPromoted : s.rules.capturedCommon
      victim.at = null
      victim.promoted = false
    }
    piece.at = m.to
    if (m.capture) {
      const outsideCamp = rowOf(m.to) !== campRow(piece.owner)
      if (s.rules.promotion === 'on-capture' || outsideCamp) piece.promoted = true
    }
    // Quem acabou de andar pode ter ganho o direito de repor: a vez continua com ele
    if (canReenter(next, side)) next.phase = 'reenter-after'
    else endTurn(next)
  } else if (m.kind === 'reenter') {
    const piece = next.pieces.find((p) => p.id === m.pieceId)!
    piece.status = 'board'
    piece.at = m.to
    piece.promoted = false
    if (s.rules.reentry === 'promoted-in-camp') {
      // gasta o direito: primeira promovida parada na ordem do array
      const spent = next.pieces.find((p) => p.owner === side && p.promoted && isStuck(p))!
      spent.promoted = false
      if (!canReenter(next, side)) {
        if (s.phase === 'reenter-after') endTurn(next)
        else next.phase = 'move'
      }
    } else {
      endTurn(next)
    }
  } else {
    // skip-reentry
    if (s.phase === 'reenter-after') endTurn(next)
    else next.phase = 'move'
  }
  return next
}
