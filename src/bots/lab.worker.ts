// Laboratório fora da thread da tela: lotes de partidas, tabela de posições (IndexedDB) e perft.
// Só dados entram e saem; os textos ficam na página (src/ui/bots.ts).
import { newGame, type GameState } from '../engine/game'
import { PRESETS, type PresetId } from '../engine/rules'
import { rng } from '../engine/rng'
import type { Side } from '../engine/board'
import { B2_SIMS, BOTS, addGame, matchSlot, monteCarloBot, newTally, playGame, type Decision, type GameLog, type Tally } from './bot'
import { newId, putBatch, putGames, type Batch, type BatchSpec, type GameLogRow, type GameSummary } from './arena-store'
import { divide } from './perft'
import { PositionTable, parseJSONL, type PositionRecord } from './position-table'
import { idbStore } from './store-idb'

export type LabRequest =
  | { op: 'queue'; batches: BatchSpec[] } // fila de lotes A × B (pares com troca de lado), um depois do outro, tudo gravado na Arena
  | { op: 'stop' }
  | { op: 'think'; state: GameState; bot: string; sims: number; depth: number; seed: number } // o que o bot pensa nesta posição
  | { op: 'stats'; preset: PresetId }
  | { op: 'lookup'; preset: PresetId; key: string }
  | { op: 'sample'; preset: PresetId; seed: number }
  | { op: 'export'; preset: PresetId }
  | { op: 'import'; preset: PresetId; text: string }
  | { op: 'clear'; preset: PresetId }
  | { op: 'perft'; preset: PresetId; depth: number }

export type { Tally }
export type TableStats = { records: number; entries: number; evals: number }
export type LabResponse =
  | { id: number; progress: Tally; table: TableStats; batch: number; batchId: string } // batch = índice do lote na fila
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

const botOf = (id: string, sims?: number) => (id === 'b2' ? monteCarloBot(sims ?? B2_SIMS) : BOTS[id])

// Um lote: joga, grava cada partida (lances + decisões) em blocos e o placar no fim
async function runBatch(id: number, index: number, spec: BatchSpec): Promise<Batch> {
  const t = await table(spec.preset)
  const store = idbStore(spec.preset)
  const rand = rng(spec.seed)
  const a = botOf(spec.a, spec.sims), b = botOf(spec.b, spec.sims)
  const batch: Batch = { ...spec, id: newId(), at: Date.now(), tally: newTally(), status: 'running' }
  await putBatch(batch)
  let rows: { summary: GameSummary; log: GameLogRow }[] = []
  let last = performance.now()
  for (let g = 0; g < spec.games && !stop; g++) {
    const { aSide, first } = matchSlot(g)
    const bots: Record<Side, typeof a> = aSide === 'top' ? { top: a, bottom: b } : { top: b, bottom: a }
    const log: GameLog = { moves: [], decisions: [] }
    const r = playGame(PRESETS[spec.preset], first, bots, t, rand, log)
    addGame(batch.tally, g, aSide, r)
    const gid = `${batch.id}-${g}`
    rows.push({
      summary: { id: gid, batchId: batch.id, g, preset: spec.preset, first, top: bots.top.id, bottom: bots.bottom.id, result: r.result, plies: r.plies, capped: r.capped },
      log: { id: gid, ...log },
    })
    if (rows.length >= 50) { await putGames(rows); rows = []; await t.flush(store) }
    if (performance.now() - last > 150) {
      post({ id, progress: batch.tally, table: t.stats(), batch: index, batchId: batch.id })
      await pause() // deixa chegar o 'stop'
      last = performance.now()
    }
  }
  await putGames(rows)
  await t.flush(store)
  batch.status = stop ? 'stopped' : 'done'
  await putBatch(batch)
  post({ id, progress: batch.tally, table: t.stats(), batch: index, batchId: batch.id })
  return batch
}

async function runQueue(id: number, specs: BatchSpec[]): Promise<Batch[]> {
  stop = false
  const out: Batch[] = []
  for (let i = 0; i < specs.length && !stop; i++) out.push(await runBatch(id, i, specs[i]))
  return out
}

// Pensamento: tabela vazia e descartável, para o B2 simular tudo e montar a árvore (e nada ir para a tabela de verdade)
function think(q: Extract<LabRequest, { op: 'think' }>): Decision {
  const d: Decision = { chosen: '', candidates: [] }
  botOf(q.bot, q.sims).pick(q.state, new PositionTable(), rng(q.seed), d, q.depth)
  return d
}

async function handle(id: number, q: LabRequest): Promise<unknown> {
  switch (q.op) {
    case 'stop': stop = true; return null
    case 'queue': return runQueue(id, q.batches)
    case 'think': return think(q)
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
