// Laboratório fora da thread da tela: lotes de partidas, tabela de posições (IndexedDB) e perft.
// Só dados entram e saem; os textos ficam na página (src/ui/bots.ts).
import { newGame } from '../engine/game'
import { PRESETS, type PresetId } from '../engine/rules'
import { rng } from '../engine/rng'
import type { Side } from '../engine/board'
import { BOTS, playGame } from './bot'
import { divide } from './perft'
import { PositionTable, parseJSONL, type PositionRecord } from './position-table'
import { idbStore } from './store-idb'

export type LabRequest =
  | { op: 'run'; preset: PresetId; games: number; seed: number; bots: Record<Side, string> }
  | { op: 'stop' }
  | { op: 'stats'; preset: PresetId }
  | { op: 'lookup'; preset: PresetId; key: string }
  | { op: 'sample'; preset: PresetId; seed: number }
  | { op: 'export'; preset: PresetId }
  | { op: 'import'; preset: PresetId; text: string }
  | { op: 'clear'; preset: PresetId }
  | { op: 'perft'; preset: PresetId; depth: number }

export interface Tally {
  games: number; top: number; bottom: number; draws: number
  firstWins: number; secondWins: number; plies: number; capped: number
  reasons: Record<string, number>
}
export type TableStats = { records: number; entries: number; evals: number }
export type LabResponse =
  | { id: number; progress: Tally; table: TableStats }
  | { id: number; done: true; data: unknown }
  | { id: number; error: string }

const tables = new Map<PresetId, PositionTable>()
async function table(preset: PresetId): Promise<PositionTable> {
  let t = tables.get(preset)
  if (!t) {
    t = new PositionTable()
    t.merge(await idbStore(preset).load())
    tables.set(preset, t)
  }
  return t
}

let stop = false
const post = (r: LabResponse) => postMessage(r)
const pause = () => new Promise((r) => setTimeout(r, 0))

async function run(id: number, q: Extract<LabRequest, { op: 'run' }>): Promise<Tally> {
  const t = await table(q.preset)
  const store = idbStore(q.preset)
  const rand = rng(q.seed)
  const bots = { top: BOTS[q.bots.top], bottom: BOTS[q.bots.bottom] }
  const tally: Tally = { games: 0, top: 0, bottom: 0, draws: 0, firstWins: 0, secondWins: 0, plies: 0, capped: 0, reasons: {} }
  stop = false
  let last = performance.now()
  for (let g = 0; g < q.games && !stop; g++) {
    const first: Side = g % 2 ? 'top' : 'bottom' // pares com troca de quem começa
    const r = playGame(PRESETS[q.preset], first, bots, t, rand)
    tally.games++
    tally.plies += r.plies
    if (r.capped) tally.capped++
    else {
      const w = r.result!.winner
      if (w) { tally[w]++; tally[w === first ? 'firstWins' : 'secondWins']++ } else tally.draws++
      tally.reasons[r.result!.reason] = (tally.reasons[r.result!.reason] ?? 0) + 1
    }
    if (g % 100 === 99) await t.flush(store)
    if (performance.now() - last > 150) {
      post({ id, progress: tally, table: t.stats() })
      await pause() // deixa chegar o 'stop'
      last = performance.now()
    }
  }
  await t.flush(store)
  post({ id, progress: tally, table: t.stats() })
  return tally
}

async function handle(id: number, q: LabRequest): Promise<unknown> {
  switch (q.op) {
    case 'stop': stop = true; return null
    case 'run': return run(id, q)
    case 'stats': return (await table(q.preset)).stats()
    case 'lookup': return (await table(q.preset)).map.get(q.key) ?? null
    case 'sample': {
      const recs = [...(await table(q.preset)).map.values()]
      return recs.length ? recs[Math.floor(rng(q.seed)() * recs.length)] : null
    }
    case 'export': return (await table(q.preset)).toJSONL()
    case 'import': {
      const recs: PositionRecord[] = parseJSONL(q.text)
      const t = await table(q.preset)
      t.merge(recs)
      await idbStore(q.preset).save(recs)
      return { imported: recs.length, ...t.stats() }
    }
    case 'clear':
      await idbStore(q.preset).clear()
      tables.set(q.preset, new PositionTable())
      return null
    case 'perft': {
      const s = newGame(PRESETS[q.preset], 'bottom')
      const div = divide(s, q.depth)
      return { total: Object.values(div).reduce((a, b) => a + b, 0), divide: div }
    }
  }
}

onmessage = (e: MessageEvent<{ id: number; q: LabRequest }>) => {
  const { id, q } = e.data
  handle(id, q).then((data) => post({ id, done: true, data }), (err) => post({ id, error: String(err) }))
}
