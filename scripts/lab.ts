// Lote de partidas no Node, gravando a tabela de posições em data/positions/<preset>.jsonl.
// Uso: npm run lab -- --game jazir --games 1000 --seed 1   (só as regras do jogo entre pessoas)
// O arquivo tem o mesmo formato do "Exportar/Importar arquivo" do Laboratório (#/bots).
import { parseArgs } from 'node:util'
import { DEFAULT_PRESETS, PRESETS } from '../src/engine/rules'
import { rng } from '../src/engine/rng'
import type { Side } from '../src/engine/board'
import { randomBot, playGame } from '../src/bots/bot'
import { PositionTable } from '../src/bots/position-table'
import { fileStore } from '../src/bots/store-node'

const { values } = parseArgs({ options: { game: { type: 'string', default: 'jarmo' }, games: { type: 'string', default: '1000' }, seed: { type: 'string', default: '1' } } })
if (values.game !== 'jarmo' && values.game !== 'jazir') throw new Error('--game precisa ser jarmo ou jazir')
const preset = DEFAULT_PRESETS[values.game]
const games = Number(values.games)
const store = fileStore(`data/positions/${preset}.jsonl`)
const table = new PositionTable()
table.merge(await store.load())
const before = table.stats().records
const rand = rng(Number(values.seed))
const t = { top: 0, bottom: 0, draws: 0, firstWins: 0, plies: 0, capped: 0 }
const t0 = performance.now()
for (let g = 0; g < games; g++) {
  const first: Side = g % 2 ? 'top' : 'bottom'
  const r = playGame(PRESETS[preset], first, { top: randomBot, bottom: randomBot }, table, rand)
  t.plies += r.plies
  if (r.capped) { t.capped++; continue }
  const w = r.result!.winner
  if (w) { t[w]++; if (w === first) t.firstWins++ } else t.draws++
}
await store.compact(table.map.values())
const s = table.stats()
console.log(`${preset}: ${games} partidas em ${((performance.now() - t0) / 1000).toFixed(1)} s`)
console.log(`  cima ${t.top} · baixo ${t.bottom} · empates ${t.draws} · quem começou venceu ${t.firstWins} · sem fim ${t.capped} · lances/partida ${(t.plies / games).toFixed(1)}`)
console.log(`  tabela: ${s.records} posições (+${s.records - before}) · ${s.entries} entradas · ${s.evals} notas → data/positions/${preset}.jsonl`)
