// Bots: escolhem um lance a partir do estado, da tabela de posições e de um sorteio com semente.
import { applyInPlace, applyMove, newGame, playableMoves, type GameState, type Move, type Result } from '../engine/game'
import type { Side } from '../engine/board'
import type { RuleConfig } from '../engine/rules'
import { codeMove, moveCode, type PositionTable } from './position-table'
import { evalB1 } from './eval'

// O que o bot pensou num lance: cada candidato com a nota do ponto de vista de quem joga o lance.
// n = simulações (B2): a nota é a soma de pontos, e a média é score/n. children = respostas seguintes (só na aba Pensamento).
export interface ThoughtNode { move: string; score: number; n?: number; children?: ThoughtNode[] }
export interface Decision { chosen: string; candidates: ThoughtNode[] }

export interface Bot {
  id: string
  // out: se vier, o bot preenche o que pensou. treeDepth: níveis da árvore contando o candidato (B2; 1 = só candidatos)
  pick(s: GameState, table: PositionTable, rand: () => number, out?: Decision, treeDepth?: number): Move
}

// B0: sorteia entre os lances legais (desistir não entra)
export const randomBot: Bot = {
  id: 'b0',
  pick(s, table, rand, out) {
    const moves = table.moves(s)
    const m = moves[Math.floor(rand() * moves.length)]
    if (out) { out.chosen = moveCode(m); out.candidates = moves.map((x) => ({ move: moveCode(x), score: 1, n: moves.length })) }
    return m
  },
}

// B1: olha 1 lance à frente. Aplica cada lance, dá a nota b1 à posição nova (guardada na tabela) e joga a maior.
// Empate de nota: sorteia com a semente.
export const opportunistBot: Bot = {
  id: 'b1',
  pick(s, table, rand, out) {
    const me = s.turn
    let best = -Infinity
    let picks: Move[] = []
    const cands: ThoughtNode[] = []
    for (const m of table.moves(s)) {
      const child = applyMove(s, m)
      let ev = table.getEval(child, 'b1')
      if (!ev) {
        const v = evalB1(child)
        ev = { top: v, bottom: -v, depth: 0 }
        table.putEval(child, 'b1', ev)
      }
      if (out) cands.push({ move: moveCode(m), score: ev[me] })
      if (ev[me] > best) { best = ev[me]; picks = [m] } else if (ev[me] === best) picks.push(m)
    }
    const m = picks[Math.floor(rand() * picks.length)]
    if (out) { out.chosen = moveCode(m); out.candidates = cands.sort((a, b) => b.score - a.score) }
    return m
  },
}

// Árvore das simulações, montada pelos primeiros lances de cada uma (aba Pensamento do B2).
// top = soma dos pontos de Cima nas simulações que passaram por este nó; side = quem jogou o lance do nó.
export interface Branch { move: string; side: Side; top: number; n: number; kids: Map<string, Branch> }
export const newBranch = (move: string, side: Side): Branch => ({ move, side, top: 0, n: 0, kids: new Map() })
export function branchNode(b: Branch): ThoughtNode {
  const kids = [...b.kids.values()].sort((x, y) => y.n - x.n).map(branchNode)
  return { move: b.move, score: b.side === 'top' ? b.top : b.n - b.top, n: b.n, ...(kids.length ? { children: kids } : {}) }
}

// Uma simulação: lances sorteados até o fim. Usa o motor direto, sem a tabela: posições de sorteio não são guardadas.
// Devolve os pontos de Cima: 1 vitória, ½ empate (ou partida que não acaba), 0 derrota.
// tree: anota os primeiros `depth` lances da simulação abaixo desse ramo (não muda os sorteios).
export function rollout(start: GameState, rand: () => number, maxPlies = 2000, tree?: { at: Branch; depth: number }): number {
  const s = structuredClone(start) // uma cópia; os lances mudam ela direto
  const path: [string, Side][] = []
  for (let plies = 0; !s.result && plies < maxPlies; plies++) {
    const ms = playableMoves(s)
    const m = ms[Math.floor(rand() * ms.length)]
    if (tree && plies < tree.depth) path.push([moveCode(m), s.turn])
    applyInPlace(s, m)
  }
  const w = s.result?.winner
  const pts = w === 'top' ? 1 : w === 'bottom' ? 0 : 0.5
  if (tree) {
    let b = tree.at
    for (const [code, side] of path) {
      let k = b.kids.get(code)
      if (!k) b.kids.set(code, (k = newBranch(code, side)))
      k.top += pts
      k.n++
      b = k
    }
  }
  return pts
}

export const B2_SIMS = 30

// B2: para cada lance, a posição seguinte ganha `sims` simulações; joga a de maior média para quem está na vez.
// A nota 'b2' guarda as somas (top, bottom) e o total n. Simulações antigas da tabela contam: só completa o que falta.
export function monteCarloBot(sims = B2_SIMS): Bot {
  return {
    id: 'b2',
    pick(s, table, rand, out, treeDepth = 1) {
      const me = s.turn
      let best = -1
      let picks: Move[] = []
      const cands: ThoughtNode[] = []
      for (const m of table.moves(s)) {
        const child = applyMove(s, m)
        const code = moveCode(m)
        const br = out && treeDepth > 1 ? newBranch(code, me) : undefined
        let ev = table.getEval(child, 'b2')
        if (!ev || (ev.n ?? 0) < sims) {
          let n = ev?.n ?? 0, top = ev?.top ?? 0
          for (; n < sims; n++) top += rollout(child, rand, 2000, br && { at: br, depth: treeDepth - 1 })
          ev = { top, bottom: n - top, depth: 0, n }
          table.putEval(child, 'b2', ev)
        }
        if (out) {
          const kids = br ? branchNode(br).children : undefined
          cands.push({ move: code, score: ev[me], n: ev.n, ...(kids ? { children: kids } : {}) })
        }
        const avg = ev[me] / ev.n!
        if (avg > best) { best = avg; picks = [m] } else if (avg === best) picks.push(m)
      }
      const m = picks[Math.floor(rand() * picks.length)]
      if (out) { out.chosen = moveCode(m); out.candidates = cands.sort((a, b) => b.score / b.n! - a.score / a.n!) }
      return m
    },
  }
}

export const BOTS: Record<string, Bot> = { b0: randomBot, b1: opportunistBot, b2: monteCarloBot() }

// Confronto A × B em pares com troca de lado: a cada 2 partidas A joga uma de cada lado,
// e quem começa alterna a cada par (em 4 partidas saem todas as combinações).
export function matchSlot(g: number): { aSide: Side; first: Side } {
  return { aSide: g % 2 ? 'top' : 'bottom', first: Math.floor(g / 2) % 2 ? 'top' : 'bottom' }
}

export interface GameRecord { result: Result | null; plies: number; first: Side; capped: boolean }

// Registro de uma partida para a Arena: lances (moveCode) e o que o bot da vez pensou em cada um (só 1º nível)
export interface GameLog { moves: string[]; decisions: Decision[] }

// Uma partida bot × bot. Teto de lances só para detectar partida que não acaba (vira 'capped').
export function playGame(rules: RuleConfig, first: Side, bots: Record<Side, Bot>, table: PositionTable, rand: () => number, log?: GameLog, maxPlies = 2000): GameRecord {
  let s = newGame(rules, first)
  let plies = 0
  while (!s.result && plies < maxPlies) {
    const d: Decision | undefined = log && { chosen: '', candidates: [] }
    const m = bots[s.turn].pick(s, table, rand, d)
    if (log) { log.moves.push(moveCode(m)); log.decisions.push(d!) }
    s = applyMove(s, m)
    plies++
  }
  if (s.result) table.entry(s) // posição final também entra
  return { result: s.result, plies, first, capped: !s.result }
}

// Placar de um lote. Lados (top/bottom/quem começou) e, no confronto, o ponto de vista do bot A
// (vitórias, empates, derrotas, por lado) e os pares: pairs[k] = pares em que A fez k meios-pontos (0..4).
export interface Tally {
  games: number; top: number; bottom: number; draws: number
  firstWins: number; secondWins: number; plies: number; capped: number
  reasons: Record<string, number>
  a: { win: number; draw: number; loss: number; winTop: number; winBottom: number }
  pairs: number[]
  pairHalf: number // meios-pontos de A no par em andamento
}

export const newTally = (): Tally => ({
  games: 0, top: 0, bottom: 0, draws: 0, firstWins: 0, secondWins: 0, plies: 0, capped: 0, reasons: {},
  a: { win: 0, draw: 0, loss: 0, winTop: 0, winBottom: 0 }, pairs: [0, 0, 0, 0, 0], pairHalf: 0,
})

// Soma a partida g do confronto (A jogou de aSide). Partida cortada conta como empate no par.
export function addGame(t: Tally, g: number, aSide: Side, r: GameRecord): void {
  t.games++
  t.plies += r.plies
  const w = r.result?.winner ?? null
  if (r.capped) t.capped++
  else {
    if (w) { t[w]++; t[w === r.first ? 'firstWins' : 'secondWins']++ } else t.draws++
    t.reasons[r.result!.reason] = (t.reasons[r.result!.reason] ?? 0) + 1
  }
  if (!w) { t.a.draw++; t.pairHalf += 1 } else if (w === aSide) { t.a.win++; t.a[aSide === 'top' ? 'winTop' : 'winBottom']++; t.pairHalf += 2 } else t.a.loss++
  if (g % 2 === 1) { t.pairs[t.pairHalf]++; t.pairHalf = 0 }
}

// Torneio todos × todos: um confronto por par, sem repetir (A = o de menor índice)
export const tourPairs = (ids: string[]): [string, string][] => ids.flatMap((a, i) => ids.slice(i + 1).map((b): [string, string] => [a, b]))

// Refaz a partida a partir dos lances gravados; devolve o estado depois de `plies` lances (padrão: todos)
export function replay(rules: RuleConfig, first: Side, moves: string[], plies = moves.length): GameState {
  let s = newGame(rules, first)
  for (const c of moves.slice(0, plies)) s = applyMove(s, codeMove(s, c))
  return s
}

// Confronto inteiro, síncrono (Node e testes). O Worker usa as mesmas peças com pausas.
export function runMatch(rules: RuleConfig, a: Bot, b: Bot, games: number, table: PositionTable, rand: () => number): Tally {
  const t = newTally()
  for (let g = 0; g < games; g++) {
    const { aSide, first } = matchSlot(g)
    const bots = aSide === 'top' ? { top: a, bottom: b } : { top: b, bottom: a }
    addGame(t, g, aSide, playGame(rules, first, bots, table, rand))
  }
  return t
}
