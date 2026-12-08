// Tabela de posições no navegador (IndexedDB nativo). Um object store por preset; save junta com o que já existe.
import { PRESETS, type PresetId } from '../engine/rules'
import { mergeRecord, type PositionRecord, type Store } from './position-table'

const DB = 'jarmo-positions'
let dbp: Promise<IDBDatabase> | null = null

function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((ok, fail) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => { for (const id of Object.keys(PRESETS)) req.result.createObjectStore(id, { keyPath: 'key' }) }
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  return dbp
}

const done = (tx: IDBTransaction) => new Promise<void>((ok, fail) => { tx.oncomplete = () => ok(); tx.onerror = () => fail(tx.error); tx.onabort = () => fail(tx.error) })

export function idbStore(preset: PresetId): Store {
  return {
    async load() {
      const tx = (await db()).transaction(preset)
      const req = tx.objectStore(preset).getAll()
      await done(tx)
      return req.result as PositionRecord[]
    },
    async save(records) {
      const tx = (await db()).transaction(preset, 'readwrite')
      const os = tx.objectStore(preset)
      for (const r of records) {
        const get = os.get(r.key)
        get.onsuccess = () => os.put(get.result ? mergeRecord(get.result as PositionRecord, r) : r)
      }
      await done(tx)
    },
    async clear() {
      const tx = (await db()).transaction(preset, 'readwrite')
      tx.objectStore(preset).clear()
      await done(tx)
    },
  }
}
