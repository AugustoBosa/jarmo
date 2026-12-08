import type { RuleConfig } from './rules'
import { type Side, type NodeId, NODES, neighbors, rowOf, campRow, homeRow, opponent, forwardDelta } from './board'

export type PieceStatus = 'board' | 'off' | 'dead' // 'off' = capturada, pode voltar; 'dead' = nunca volta
export interface Piece { id: string; owner: Side; at: NodeId | null; status: PieceStatus; promoted: boolean }
export type Phase = 'move' | 'reenter-after' // reposição só no fim do turno, depois do lance
export type Move =
  | { kind: 'step'; pieceId: string; from: NodeId; to: NodeId; capture?: string } // capture = id da peça capturada
  | { kind: 'reenter'; pieceId: string; to: NodeId }
  | { kind: 'skip-reentry' }
  | { kind: 'end-game' }
  | { kind: 'resign' }
export interface Result { reason: 'all-in-camp' | 'no-moves' | 'repetition' | 'loser-ended' | 'resigned' | 'timeout'; winner: Side | null; points: Record<Side, number>; ender?: Side; stuck?: Side }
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

// Peças 'board' do lado que chegaram ao campo inimigo
export function campCount(s: GameState, side: Side): number {
  return s.pieces.filter((p) => p.owner === side && isStuck(p)).length
}

// Pontos ao vivo: 2 por peça parada no campo, 1 por outra no tabuleiro
export function score(s: GameState): Record<Side, number> {
  const out: Record<Side, number> = { top: 0, bottom: 0 }
  for (const p of s.pieces) if (p.status === 'board') out[p.owner] += isStuck(p) ? 2 : 1
  return out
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

// Vai-e-volta seguido do lado: só os lances dele, do mais recente para trás
function backForthRun(s: GameState, side: Side): number {
  const own = s.history.filter((h) => h.side === side).map((h) => h.move)
  let run = 0
  let prev: Extract<Move, { kind: 'step' }> | null = null
  for (let i = own.length - 1; i >= 0; i--) {
    const m = own[i]
    if (m.kind !== 'step') break
    if (prev && (m.pieceId !== prev.pieceId || m.from !== prev.to || m.to !== prev.from)) break
    run++
    prev = m
  }
  return run
}

// Lance de vai-e-volta que a regra 'block' proíbe agora; null se nenhum.
// A tabela de posições guarda lances sem histórico e usa isto para filtrar.
export function blockedStep(s: GameState): { pieceId: string; from: NodeId; to: NodeId } | null {
  const rep = s.rules.repetition
  if (s.phase !== 'move' || rep.kind !== 'block' || backForthRun(s, s.turn) < rep.moves) return null
  const last = s.history.filter((h) => h.side === s.turn).at(-1)?.move
  return last?.kind === 'step' ? { pieceId: last.pieceId, from: last.to, to: last.from } : null
}

// Lances de jogo sem desistir: fim de partida ('no-moves') usa esta lista
export function playableMoves(s: GameState): Move[] {
  const { free, protectedCaps, end } = moveParts(s)
  const base = free.length > 0 ? free : protectedCaps
  // Perdedor pode encerrar: fica no fim e não conta para a proteção
  return end ? [...base, { kind: 'end-game' }] : base
}

// Partes da lista de lances: livres, capturas protegidas (só valem sem lance livre) e se pode encerrar.
// Exportada para a tabela de posições guardar as capturas protegidas também.
export function moveParts(s: GameState): { free: Move[]; protectedCaps: Move[]; end: boolean } {
  if (s.phase !== 'move') return { free: reentryMoves(s), protectedCaps: [], end: false }

  // repetição 'block': o lance que estende um vai-e-volta de N é ilegal
  const rep = s.rules.repetition
  const lastOwn = s.history.filter((h) => h.side === s.turn).at(-1)?.move
  const blockNow = rep.kind === 'block' && backForthRun(s, s.turn) >= rep.moves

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
      if (blockNow && lastOwn?.kind === 'step' && p.id === lastOwn.pieceId && at === lastOwn.to && n === lastOwn.from) continue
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
  const sc = score(s)
  return { free, protectedCaps, end: s.rules.loserMayEnd && sc[s.turn] < sc[opponent(s.turn)] }
}

// Desistir fica sempre no fim, em qualquer fase
export function legalMoves(s: GameState): Move[] {
  if (s.result !== null) return []
  return [...playableMoves(s), { kind: 'resign' }]
}

function allInCamp(s: GameState, side: Side): boolean {
  const mine = s.pieces.filter((p) => p.owner === side && p.status === 'board')
  return mine.length > 0 && mine.every(isStuck)
}

// Maior valor do lado; empate = null
function best(v: Record<Side, number>): Side | null {
  if (v.top === v.bottom) return null
  return v.top > v.bottom ? 'top' : 'bottom'
}

function winnerOf(s: GameState, reason: Result['reason'], extra: { ender?: Side; stuck?: Side }): Side | null {
  if (reason === 'resigned' || reason === 'timeout') return extra.stuck ? opponent(extra.stuck) : null
  const by = s.rules.winnerBy
  if (by === 'ender' && reason === 'all-in-camp') return extra.ender ?? null
  if (by === 'ender' && reason === 'no-moves') return extra.stuck ? opponent(extra.stuck) : null
  const camps: Record<Side, number> = { top: campCount(s, 'top'), bottom: campCount(s, 'bottom') }
  if (by === 'camp-count') return best(camps)
  // 'points' e demais motivos
  return best(score(s)) ?? (s.rules.tiebreak === 'more-in-camp' ? best(camps) : null)
}

function finish(s: GameState, reason: Result['reason'], extra: { ender?: Side; stuck?: Side } = {}): void {
  const winner = winnerOf(s, reason, extra)
  let points: Record<Side, number> = { top: 0, bottom: 0 }
  if (s.rules.scoring === '2-1') points = score(s)
  else if (s.rules.scoring === 'living-winner' && winner) {
    points = { top: 0, bottom: 0, [winner]: s.pieces.filter((p) => p.owner === winner && p.status === 'board').length }
  }
  s.result = { reason, winner, points, ...extra }
}

// Passa a vez; antes, confere fim por campo e, depois, se o novo jogador não tem lance
function endTurn(s: GameState): void {
  if (allInCamp(s, s.turn)) return finish(s, 'all-in-camp', { ender: s.turn })
  s.turn = opponent(s.turn)
  if (allInCamp(s, s.turn)) return finish(s, 'all-in-camp', { ender: s.turn })
  s.phase = 'move'
}

// Relógio estourou: quem estava parado perde; jogo já terminado não muda
export function timeout(s: GameState, side: Side): GameState {
  if (s.result !== null) return s
  const next: GameState = structuredClone(s)
  finish(next, 'timeout', { stuck: side })
  return next
}

export function applyMove(s: GameState, m: Move): GameState {
  const key = JSON.stringify(m)
  if (!legalMoves(s).some((x) => JSON.stringify(x) === key)) throw new Error(`Lance ilegal: ${key}`)
  return applyLegal(s, m)
}

// applyMove sem conferir se o lance é legal: só para quem tirou o lance de legalMoves/playableMoves
export function applyLegal(s: GameState, m: Move): GameState {
  return applyInPlace(structuredClone(s), m)
}

// Aplica o lance mudando o próprio estado (sem copiar). Para as simulações dos bots, que copiam uma vez só.
export function applyInPlace(next: GameState, m: Move): GameState {
  const s = next // regras e lado na vez lidos antes de mudar
  const side = s.turn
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
    const rep = s.rules.repetition
    if (rep.kind === 'ends-game' && backForthRun(next, side) >= rep.moves && backForthRun(next, opponent(side)) >= rep.moves) {
      finish(next, 'repetition')
    } else if (canReenter(next, side)) {
      // Quem acabou de andar pode ter ganho o direito de repor: a vez continua com ele
      next.phase = 'reenter-after'
    } else {
      endTurn(next)
    }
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
        endTurn(next)
      }
    } else {
      endTurn(next)
    }
  } else if (m.kind === 'end-game') {
    finish(next, 'loser-ended')
  } else if (m.kind === 'resign') {
    finish(next, 'resigned', { stuck: side })
  } else {
    // skip-reentry
    endTurn(next)
  }
  // Quem vai jogar (mesmo sem trocar a vez, ao sair da reposição) precisa ter lance
  if (next.result === null && playableMoves(next).length === 0) finish(next, 'no-moves', { stuck: next.turn })
  return next
}
