// Tabela de posições: tudo que os bots calculam sobre uma posição física, para não recalcular.
// Uma tabela por preset. Registro = chave física + uma entrada por (lado na vez, fase).
// Desenho: docs/bots-aplicacao/13-plano-de-etapas.md
import { blockedStep, moveParts, pieceAt, score, type GameState, type Move } from '../engine/game'
import { encode } from './position-key'

export type EntryKey = 'top' | 'bottom' | 'top-reenter' | 'bottom-reenter'
export interface Eval { top: number; bottom: number; depth: number; bound?: 'exact' | 'lower' | 'upper'; n?: number }
export interface TurnEntry { moves: string[]; evals: Record<string, Eval> }
export interface PositionRecord { key: string; turns: Partial<Record<EntryKey, TurnEntry>> }

// Grava e lê registros. save recebe só os alterados e precisa juntar com o que já existe (merge).
export interface Store {
  load(): Promise<PositionRecord[]>
  save(records: PositionRecord[]): Promise<void>
  clear(): Promise<void>
}

export const entryKey = (s: GameState): EntryKey => (s.phase === 'move' ? s.turn : `${s.turn}-reenter`)

// Lance em texto curto, sem id de peça: "21-31" (captura se houver peça no destino), "+40" repor, "skip", "end"
export function moveCode(m: Move): string {
  if (m.kind === 'step') return `${m.from}-${m.to}`
  if (m.kind === 'reenter') return `+${m.to}`
  return m.kind === 'skip-reentry' ? 'skip' : m.kind === 'end-game' ? 'end' : 'resign'
}

// Volta ao lance do motor, com os campos na mesma ordem que legalMoves gera (applyMove compara por JSON)
export function codeMove(s: GameState, c: string): Move {
  if (c === 'skip') return { kind: 'skip-reentry' }
  if (c === 'end') return { kind: 'end-game' }
  if (c === 'resign') return { kind: 'resign' }
  if (c[0] === '+') {
    const off = s.pieces.find((p) => p.owner === s.turn && p.status === 'off')!
    return { kind: 'reenter', pieceId: off.id, to: c.slice(1) }
  }
  const [from, to] = c.split('-')
  const m: Move = { kind: 'step', pieceId: pieceAt(s, from)!.id, from, to }
  const victim = pieceAt(s, to)
  if (victim) m.capture = victim.id
  return m
}

// Nota mais funda vence; mesma profundidade, a de mais simulações (n) vence; empate, a mais nova
const better = (a: Eval | undefined, b: Eval): boolean =>
  !a || b.depth > a.depth || (b.depth === a.depth && (b.n ?? 0) >= (a.n ?? 0))

export function mergeRecord(into: PositionRecord, from: PositionRecord): PositionRecord {
  for (const [k, e] of Object.entries(from.turns) as [EntryKey, TurnEntry][]) {
    const cur = into.turns[k]
    if (!cur) { into.turns[k] = { moves: e.moves, evals: { ...e.evals } }; continue }
    for (const [sys, ev] of Object.entries(e.evals)) if (better(cur.evals[sys], ev)) cur.evals[sys] = ev
  }
  return into
}

export class PositionTable {
  readonly map = new Map<string, PositionRecord>()
  private dirty = new Set<string>()

  // Entrada da posição; cria com lances (sem histórico) e nota 'material' se ainda não existe
  entry(s: GameState): TurnEntry {
    const key = encode(s)
    let rec = this.map.get(key)
    if (!rec) { rec = { key, turns: {} }; this.map.set(key, rec) }
    const k = entryKey(s)
    let e = rec.turns[k]
    if (!e) {
      // sem histórico (a repetição é filtrada em moves()); captura protegida leva '!' (só vale sem lance livre)
      const parts = moveParts({ ...s, history: [] })
      const moves = [...parts.free.map(moveCode), ...parts.protectedCaps.map((m) => moveCode(m) + '!'), ...(parts.end ? ['end'] : [])]
      const sc = score(s)
      e = rec.turns[k] = { moves, evals: { material: { top: sc.top, bottom: sc.bottom, depth: 0 } } }
      this.dirty.add(key)
    }
    return e
  }

  // Lances legais agora (sem desistir), vindos da tabela; mesma regra do motor (repetição + proteção)
  moves(s: GameState): Move[] {
    const b = blockedStep(s)
    const codes = this.entry(s).moves.filter((c) => !b || c !== `${b.from}-${b.to}`)
    const free = codes.filter((c) => c !== 'end' && !c.endsWith('!'))
    const base = free.length ? free : codes.filter((c) => c.endsWith('!')).map((c) => c.slice(0, -1))
    if (codes.includes('end')) base.push('end')
    return base.map((c) => codeMove(s, c))
  }

  getEval(s: GameState, system: string, minDepth = 0): Eval | undefined {
    const ev = this.map.get(encode(s))?.turns[entryKey(s)]?.evals[system]
    return ev && ev.depth >= minDepth ? ev : undefined
  }

  putEval(s: GameState, system: string, ev: Eval): void {
    const e = this.entry(s)
    if (better(e.evals[system], ev)) { e.evals[system] = ev; this.dirty.add(encode(s)) }
  }

  merge(records: PositionRecord[]): void {
    for (const r of records) {
      const cur = this.map.get(r.key)
      this.map.set(r.key, cur ? mergeRecord(cur, r) : r)
    }
  }

  // ponytail: tudo fica na memória; quando a tabela passar de alguns milhões (B3+), descartar o já gravado
  async flush(store: Store): Promise<number> {
    const recs = [...this.dirty].map((k) => this.map.get(k)!)
    this.dirty.clear()
    if (recs.length) await store.save(recs)
    return recs.length
  }

  stats(): { records: number; entries: number; evals: number } {
    let entries = 0, evals = 0
    for (const r of this.map.values()) for (const e of Object.values(r.turns)) { entries++; evals += Object.keys(e!.evals).length }
    return { records: this.map.size, entries, evals }
  }

  toJSONL(): string {
    return [...this.map.values()].map((r) => JSON.stringify(r)).join('\n') + (this.map.size ? '\n' : '')
  }
}

export const parseJSONL = (text: string): PositionRecord[] =>
  text.split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l) as PositionRecord)
