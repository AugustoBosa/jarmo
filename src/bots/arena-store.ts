// Registro da Arena no navegador (IndexedDB nativo, banco separado da tabela de posições).
// batches = lotes; games = resumo de cada partida (lista rápida); logs = lances e decisões (pesado, lido um por vez).
import type { PresetId } from '../engine/rules'
import type { Side } from '../engine/board'
import type { Result } from '../engine/game'
import type { Decision, Tally } from './bot'

export interface BatchSpec { preset: PresetId; a: string; b: string; games: number; seed: number; sims?: number; tourId?: string }
export interface Batch extends BatchSpec { id: string; at: number; tally: Tally; status: 'running' | 'done' | 'stopped' }
export interface GameSummary { id: string; batchId: string; g: number; preset: PresetId; first: Side; top: string; bottom: string; result: Result | null; plies: number; capped: boolean }
export interface GameLogRow { id: string; moves: string[]; decisions: Decision[] }

let dbp: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((ok, fail) => {
    const req = indexedDB.open('jarmo-arena', 1)
    req.onupgradeneeded = () => {
      const d = req.result
      d.createObjectStore('batches', { keyPath: 'id' })
      d.createObjectStore('games', { keyPath: 'id' }).createIndex('batchId', 'batchId')
      d.createObjectStore('logs', { keyPath: 'id' })
    }
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  return dbp
}

const done = (tx: IDBTransaction) => new Promise<void>((ok, fail) => { tx.oncomplete = () => ok(); tx.onerror = () => fail(tx.error); tx.onabort = () => fail(tx.error) })

async function read<T>(store: string, get: (os: IDBObjectStore) => IDBRequest): Promise<T> {
  const tx = (await db()).transaction(store)
  const req = get(tx.objectStore(store))
  await done(tx)
  return req.result as T
}

export const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')

export async function putBatch(b: Batch): Promise<void> {
  const tx = (await db()).transaction('batches', 'readwrite')
  tx.objectStore('batches').put(b)
  await done(tx)
}

// Grava várias partidas de uma vez (resumo + lances)
export async function putGames(rows: { summary: GameSummary; log: GameLogRow }[]): Promise<void> {
  if (!rows.length) return
  const tx = (await db()).transaction(['games', 'logs'], 'readwrite')
  for (const r of rows) { tx.objectStore('games').put(r.summary); tx.objectStore('logs').put(r.log) }
  await done(tx)
}

export const batches = async (): Promise<Batch[]> => (await read<Batch[]>('batches', (os) => os.getAll())).sort((x, y) => y.at - x.at)
export const games = async (batchId: string): Promise<GameSummary[]> =>
  (await read<GameSummary[]>('games', (os) => os.index('batchId').getAll(batchId))).sort((x, y) => x.g - y.g)
export const gameSummary = (id: string) => read<GameSummary | undefined>('games', (os) => os.get(id))
export const gameLog = (id: string) => read<GameLogRow | undefined>('logs', (os) => os.get(id))

export async function deleteBatch(id: string): Promise<void> {
  const ids = (await games(id)).map((g) => g.id)
  const tx = (await db()).transaction(['batches', 'games', 'logs'], 'readwrite')
  tx.objectStore('batches').delete(id)
  for (const g of ids) { tx.objectStore('games').delete(g); tx.objectStore('logs').delete(g) }
  await done(tx)
}
