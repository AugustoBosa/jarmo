// Tabela de posições em arquivo (só Node): data/positions/<preset>.jsonl, uma linha por registro.
// save acrescenta linhas; load junta linhas repetidas da mesma chave. Mesmo formato do exportar/importar do Laboratório.
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { mergeRecord, parseJSONL, type PositionRecord, type Store } from './position-table'

export function fileStore(path: string): Store & { compact(records: Iterable<PositionRecord>): Promise<void> } {
  return {
    async load() {
      let text = ''
      try { text = await readFile(path, 'utf8') } catch { return [] }
      const byKey = new Map<string, PositionRecord>()
      for (const r of parseJSONL(text)) {
        const cur = byKey.get(r.key)
        byKey.set(r.key, cur ? mergeRecord(cur, r) : r)
      }
      return [...byKey.values()]
    },
    async save(records) {
      await mkdir(dirname(path), { recursive: true })
      await appendFile(path, records.map((r) => JSON.stringify(r) + '\n').join(''))
    },
    async clear() { await rm(path, { force: true }) },
    // reescreve o arquivo sem linhas repetidas
    async compact(records) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, [...records].map((r) => JSON.stringify(r) + '\n').join(''))
    },
  }
}
