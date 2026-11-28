import { type NodeId, type Side, rowOf, colOf } from './board'
import type { GameState, Move, Result } from './game'

const FILES = 'abcde'

// Casa no formato xadrez: coluna a..e, fileira 1..5 de baixo para cima
export function square(n: NodeId): string {
  return `${FILES[colOf(n)]}${5 - rowOf(n)}`
}

export function moveText(m: Move): string {
  switch (m.kind) {
    case 'step':
      return `${square(m.from)}${m.capture ? 'x' : '-'}${square(m.to)}`
    case 'reenter':
      return `@${square(m.to)}`
    case 'skip-reentry':
      return '—'
    case 'end-game':
      return 'encerra'
    case 'resign':
      return 'desiste'
  }
}

// Convenção: o lado de Baixo vem primeiro
export function resultText(r: Result): string {
  if (r.winner === 'bottom') return '1-0'
  if (r.winner === 'top') return '0-1'
  return '½-½'
}

export interface Row { n: number; first: string[]; second: string[] }

// Meio-lance = entradas seguidas do mesmo lado; a lista alterna os lados
export function moveRows(s: GameState): Row[] {
  const halves: { side: Side; texts: string[] }[] = []
  for (const { side, move } of s.history) {
    const last = halves.at(-1)
    if (last && last.side === side) last.texts.push(moveText(move))
    else halves.push({ side, texts: [moveText(move)] })
  }
  const rows: Row[] = []
  for (let i = 0; i < halves.length; i += 2) {
    rows.push({ n: i / 2 + 1, first: halves[i].texts, second: halves[i + 1]?.texts ?? [] })
  }
  return rows
}
