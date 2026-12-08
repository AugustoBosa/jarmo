// Confronto no Node, gravando a tabela de posições em data/positions/<preset>.jsonl.
// Uso: npm run lab -- --game jazir --bot b1 --vs b0 --games 1000 --seed 1   (só as regras do jogo entre pessoas)
// B2: --sims 30 = simulações por lance
// Pares com troca de lado: A joga uma partida de cada lado; quem começa alterna a cada par.
// O arquivo tem o mesmo formato do "Exportar/Importar arquivo" do Laboratório (#/bots).
import { parseArgs } from 'node:util'
import { DEFAULT_PRESETS, PRESETS } from '../src/engine/rules'
import { rng } from '../src/engine/rng'
import { B2_SIMS, BOTS, monteCarloBot, runMatch } from '../src/bots/bot'
import { PositionTable } from '../src/bots/position-table'
import { fileStore } from '../src/bots/store-node'

const { values } = parseArgs({ options: {
  game: { type: 'string', default: 'jarmo' }, bot: { type: 'string', default: 'b0' }, vs: { type: 'string' },
  games: { type: 'string', default: '1000' }, seed: { type: 'string', default: '1' }, sims: { type: 'string', default: String(B2_SIMS) },
} })
if (values.game !== 'jarmo' && values.game !== 'jazir') throw new Error('--game precisa ser jarmo ou jazir')
const a = values.bot!, b = values.vs ?? a
for (const id of [a, b]) if (!BOTS[id]) throw new Error(`Bot desconhecido: ${id}. Opções: ${Object.keys(BOTS).join(', ')}`)
const preset = DEFAULT_PRESETS[values.game]
const games = Math.max(2, Number(values.games) & ~1)
const store = fileStore(`data/positions/${preset}.jsonl`)
const table = new PositionTable()
table.merge(await store.load())
const before = table.stats().records
const t0 = performance.now()
const bot = (id: string) => (id === 'b2' ? monteCarloBot(Number(values.sims)) : BOTS[id])
const t = runMatch(PRESETS[preset], bot(a), bot(b), games, table, rng(Number(values.seed)))
await store.compact(table.map.values())
const s = table.stats()
const pct = (n: number) => `${((100 * n) / games).toFixed(1)}%`
console.log(`${preset}: ${a} × ${b}, ${games} partidas em ${((performance.now() - t0) / 1000).toFixed(1)} s`)
console.log(`  ${a}: vitórias ${t.a.win} (${pct(t.a.win)}) · empates ${t.a.draw} · derrotas ${t.a.loss} · pontos ${(t.a.win + t.a.draw / 2).toFixed(1)}/${games}`)
console.log(`  ${a} venceu de Cima ${t.a.winTop} · de Baixo ${t.a.winBottom} · pares (0 a 2 pontos de ${a}): ${t.pairs.map((n, i) => `${i / 2}:${n}`).join(' ')}`)
console.log(`  lados: Cima ${t.top} · Baixo ${t.bottom} · quem começou venceu ${t.firstWins} · sem fim ${t.capped} · lances/partida ${(t.plies / games).toFixed(1)}`)
console.log(`  tabela: ${s.records} posições (+${s.records - before}) · ${s.entries} entradas · ${s.evals} notas → data/positions/${preset}.jsonl`)
