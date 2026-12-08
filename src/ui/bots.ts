// Laboratório de bots (#/bots): lote de partidas bot × bot, explorador da tabela de posições, perft.
// O trabalho pesado roda no Worker (src/bots/lab.worker.ts).
import { tr } from '../i18n'
import { DEFAULT_PRESETS, PRESETS, type PresetId } from '../engine/rules'
import { encode, stateOf } from '../bots/position-key'
import { newGame } from '../engine/game'
import type { EntryKey, PositionRecord } from '../bots/position-table'
import type { LabRequest, LabResponse, TableStats, Tally } from '../bots/lab.worker'
import { createBoard } from './board'
import type { View } from '../main'

// Só as regras adotadas no jogo entre pessoas (decisão 2026-12-07): uma tabela para o Jarmo, outra para o Jazir
type Game = keyof typeof DEFAULT_PRESETS

const reasonLabel = (r: string): string => ({
  'all-in-camp': tr('todas no campo', 'all in camp'),
  'no-moves': tr('sem lance', 'no moves'),
  repetition: tr('repetição', 'repetition'),
  'loser-ended': tr('perdedor encerrou', 'loser ended'),
  resigned: tr('desistência', 'resigned'),
  timeout: tr('tempo', 'timeout'),
}[r] ?? r)

const entryLabel = (k: EntryKey): string => ({
  top: tr('Cima na vez', 'Top to move'),
  bottom: tr('Baixo na vez', 'Bottom to move'),
  'top-reenter': tr('Cima na vez, repondo', 'Top to move, re-entering'),
  'bottom-reenter': tr('Baixo na vez, repondo', 'Bottom to move, re-entering'),
}[k])

const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : '—')

export function botsView(): View {
  const main = document.createElement('main')
  main.className = 'page lab'
  main.innerHTML = `
    <header class="chest head wide"><h1>${tr('Laboratório de bots', 'Bot lab')}</h1>
      <div class="seg game-pick" role="radiogroup" aria-label="${tr('Jogo', 'Game')}">
        <input type="radio" id="lab-g0" name="game" value="jarmo" checked><label for="lab-g0">Jarmo</label>
        <input type="radio" id="lab-g1" name="game" value="jazir"><label for="lab-g1">Jazir</label></div>
      <small>${tr('Mesmas regras do jogo entre pessoas. Cada jogo tem sua tabela de posições.', 'Same rules as the person-vs-person game. Each game has its own position table.')}</small></header>

    <section class="chest run">
      <h2>${tr('Lote de partidas', 'Batch of games')}</h2>
      <p class="meta">${tr('B0 Aleatório × B0 Aleatório. Quem começa alterna a cada partida.', 'B0 Random × B0 Random. The starter alternates every game.')}</p>
      <div class="row">
        <label>${tr('Partidas', 'Games')} <input type="number" name="games" min="2" max="100000" step="2" value="1000"></label>
        <label>${tr('Semente', 'Seed')} <input type="number" name="seed" value="1"></label>
      </div>
      <div class="row"><button class="btn primary" data-run>${tr('Rodar', 'Run')}</button><button class="btn" data-stop disabled>${tr('Parar', 'Stop')}</button></div>
      <progress max="1" value="0"></progress>
      <table class="lab-table" data-tally></table>
    </section>

    <section class="chest table">
      <h2>${tr('Tabela de posições', 'Position table')}</h2>
      <p class="stats" data-stats>…</p>
      <div class="row">
        <button class="btn" data-start>${tr('Posição inicial', 'Start position')}</button>
        <button class="btn" data-sample>${tr('Sortear posição', 'Random position')}</button>
      </div>
      <div class="row"><input type="text" name="key" placeholder="${tr('chave, ex.: 1a2b.3c4d', 'key, e.g. 1a2b.3c4d')}" spellcheck="false"><button class="btn" data-lookup>${tr('Buscar', 'Look up')}</button></div>
      <div class="explore"><div class="mini"></div><div class="entries" data-entries></div></div>
      <div class="row">
        <button class="btn" data-export>${tr('Exportar arquivo', 'Export file')}</button>
        <label class="btn">${tr('Importar arquivo', 'Import file')}<input type="file" accept=".jsonl,.txt" hidden data-import></label>
        <button class="btn danger" data-clear>${tr('Apagar tabela', 'Clear table')}</button>
      </div>
    </section>

    <section class="chest perft">
      <h2>${tr('Perft', 'Perft')}</h2>
      <p class="meta">${tr('Quantas posições existem depois de N lances, a partir do início (Baixo começa). Se o número mudar sem querer, o gerador de lances quebrou.', 'How many positions exist after N moves from the start (Bottom first). If the number changes unexpectedly, move generation broke.')}</p>
      <div class="row"><div class="seg" role="radiogroup">${[1, 2, 3, 4].map((d) => `<input type="radio" id="pd-${d}" name="depth" value="${d}"${d === 3 ? ' checked' : ''}><label for="pd-${d}">${d}</label>`).join('')}</div>
        <button class="btn" data-perft>${tr('Contar', 'Count')}</button></div>
      <p class="stats" data-perft-total></p>
      <div class="scroll"><table class="lab-table" data-divide></table></div>
    </section>`

  const $ = <T extends Element = HTMLElement>(sel: string) => main.querySelector<T>(sel)!
  const game = () => (main.querySelector('[name=game]:checked') as HTMLInputElement).value as Game
  const preset = (): PresetId => DEFAULT_PRESETS[game()]

  // Worker novo a cada visita: relê a tabela do navegador (inclui partidas contra o bot)
  const worker = new Worker(new URL('../bots/lab.worker.ts', import.meta.url), { type: 'module' })
  let nextId = 1
  const pending = new Map<number, { ok: (v: unknown) => void; fail: (e: Error) => void; onProgress?: (t: Tally, s: TableStats) => void }>()
  worker.onmessage = (e: MessageEvent<LabResponse>) => {
    const r = e.data
    const p = pending.get(r.id)
    if (!p) return
    if ('progress' in r) return p.onProgress?.(r.progress, r.table)
    pending.delete(r.id)
    if ('error' in r) p.fail(new Error(r.error))
    else p.ok(r.data)
  }
  function ask<T>(q: LabRequest, onProgress?: (t: Tally, s: TableStats) => void): Promise<T> {
    const id = nextId++
    return new Promise<T>((ok, fail) => {
      pending.set(id, { ok: ok as (v: unknown) => void, fail, onProgress })
      worker.postMessage({ id, q })
    })
  }

  const showStats = (s: TableStats) => {
    $('[data-stats]').textContent = tr('{r} posições · {e} entradas (lado na vez) · {v} notas', '{r} positions · {e} entries (side to move) · {v} evaluations', { r: s.records.toLocaleString(), e: s.entries.toLocaleString(), v: s.evals.toLocaleString() })
  }
  const refreshStats = () => ask<TableStats>({ op: 'stats', preset: preset() }).then(showStats)

  function showTally(t: Tally) {
    const done = t.games - t.capped
    const reasons = Object.entries(t.reasons).map(([r, n]) => `<tr><td>${reasonLabel(r)}</td><td>${n}</td><td>${pct(n, done)}</td></tr>`).join('')
    $('[data-tally]').innerHTML = `
      <tr><th>${tr('Partidas', 'Games')}</th><td>${t.games}</td><td></td></tr>
      <tr><td>${tr('Cima venceu', 'Top won')}</td><td>${t.top}</td><td>${pct(t.top, done)}</td></tr>
      <tr><td>${tr('Baixo venceu', 'Bottom won')}</td><td>${t.bottom}</td><td>${pct(t.bottom, done)}</td></tr>
      <tr><td>${tr('Empates', 'Draws')}</td><td>${t.draws}</td><td>${pct(t.draws, done)}</td></tr>
      <tr><td>${tr('Quem começou venceu', 'Starter won')}</td><td>${t.firstWins}</td><td>${pct(t.firstWins, done)}</td></tr>
      <tr><td>${tr('Lances por partida (média)', 'Moves per game (avg)')}</td><td>${t.games ? (t.plies / t.games).toFixed(1) : '—'}</td><td></td></tr>
      <tr><td>${tr('Partidas sem fim (cortadas em 2.000 lances)', 'Endless games (cut at 2,000 moves)')}</td><td>${t.capped}</td><td></td></tr>
      <tr><th colspan="3">${tr('Como acabaram', 'How they ended')}</th></tr>${reasons}`
  }

  $('[data-run]').addEventListener('click', async () => {
    const games = Math.max(2, Number($<HTMLInputElement>('[name=games]').value) || 1000)
    const seed = Number($<HTMLInputElement>('[name=seed]').value) || 1
    const bar = $<HTMLProgressElement>('progress')
    $<HTMLButtonElement>('[data-run]').disabled = true
    $<HTMLButtonElement>('[data-stop]').disabled = false
    try {
      const t = await ask<Tally>({ op: 'run', preset: preset(), games, seed, bots: { top: 'b0', bottom: 'b0' } }, (t, s) => { bar.value = t.games / games; showTally(t); showStats(s) })
      bar.value = t.games / games
      showTally(t)
    } finally {
      $<HTMLButtonElement>('[data-run]').disabled = false
      $<HTMLButtonElement>('[data-stop]').disabled = true
    }
  })
  $('[data-stop]').addEventListener('click', () => ask({ op: 'stop' }))

  // explorador: tabuleiro da chave + entradas por lado na vez
  const board = createBoard(PRESETS[preset()].jasirEdge)
  let boardEdge = PRESETS[preset()].jasirEdge
  let mini = board
  $('.mini').append(board.svg)
  function showRecord(rec: PositionRecord | null, key: string) {
    $<HTMLInputElement>('[name=key]').value = key
    const rules = PRESETS[preset()]
    if (rules.jasirEdge !== boardEdge) { mini.svg.remove(); mini = createBoard(rules.jasirEdge); boardEdge = rules.jasirEdge; $('.mini').append(mini.svg) }
    try {
      mini.update(stateOf(key, rules, 'bottom'), { selected: null, from: null, targets: [], last: [], flip: false, movable: [] })
    } catch { /* chave inválida: tabuleiro fica como estava */ }
    if (!rec) { $('[data-entries]').innerHTML = `<p class="meta">${tr('Esta posição ainda não está na tabela.', 'This position is not in the table yet.')}</p>`; return }
    $('[data-entries]').innerHTML = (Object.entries(rec.turns) as [EntryKey, NonNullable<PositionRecord['turns'][EntryKey]>][]).map(([k, e]) => `
      <div class="entry"><h3>${entryLabel(k)}</h3>
        <p class="moves">${e.moves.length ? e.moves.map((m) => `<code>${m}</code>`).join(' ') : tr('sem lances', 'no moves')}</p>
        <table class="lab-table"><tr><th>${tr('Sistema', 'System')}</th><th>${tr('Cima', 'Top')}</th><th>${tr('Baixo', 'Bottom')}</th><th>${tr('Prof.', 'Depth')}</th></tr>
        ${Object.entries(e.evals).map(([sys, v]) => `<tr><td>${sys}</td><td>${v.top}</td><td>${v.bottom}</td><td>${v.depth}</td></tr>`).join('')}</table></div>`).join('')
  }
  const lookup = (key: string) => ask<PositionRecord | null>({ op: 'lookup', preset: preset(), key }).then((r) => showRecord(r, key))
  const startKey = () => encode(newGame(PRESETS[preset()], 'bottom'))
  $('[data-start]').addEventListener('click', () => lookup(startKey()))
  $('[data-lookup]').addEventListener('click', () => lookup($<HTMLInputElement>('[name=key]').value.trim()))
  $('[data-sample]').addEventListener('click', async () => {
    const r = await ask<PositionRecord | null>({ op: 'sample', preset: preset(), seed: Date.now() })
    if (r) showRecord(r, r.key)
  })

  $('[data-export]').addEventListener('click', async () => {
    const text = await ask<string>({ op: 'export', preset: preset() })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/x-ndjson' }))
    a.download = `${preset()}.jsonl`
    a.click()
    URL.revokeObjectURL(a.href)
  })
  $<HTMLInputElement>('[data-import]').addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const r = await ask<TableStats & { imported: number }>({ op: 'import', preset: preset(), text: await file.text() })
    showStats(r)
    input.value = ''
  })
  $('[data-clear]').addEventListener('click', async () => {
    if (!confirm(tr('Apagar a tabela de posições de {p} neste navegador? Não dá para desfazer (exporte antes, se quiser guardar).', 'Clear the {p} position table in this browser? This cannot be undone (export first to keep it).', { p: game() === 'jarmo' ? 'Jarmo' : 'Jazir' }))) return
    await ask({ op: 'clear', preset: preset() })
    refreshStats()
    $('[data-entries]').innerHTML = ''
  })

  $('[data-perft]').addEventListener('click', async () => {
    const depth = Number((main.querySelector('[name=depth]:checked') as HTMLInputElement).value)
    $('[data-perft-total]').textContent = tr('Contando…', 'Counting…')
    const r = await ask<{ total: number; divide: Record<string, number> }>({ op: 'perft', preset: preset(), depth })
    $('[data-perft-total]').textContent = tr('Profundidade {d}: {n} posições', 'Depth {d}: {n} positions', { d: depth, n: r.total.toLocaleString() })
    $('[data-divide]').innerHTML = `<tr><th>${tr('Lance da raiz', 'Root move')}</th><th>${tr('Posições', 'Positions')}</th></tr>` +
      Object.entries(r.divide).map(([m, n]) => `<tr><td><code>${m}</code></td><td>${n.toLocaleString()}</td></tr>`).join('')
  })

  $('.game-pick').addEventListener('change', () => { refreshStats(); lookup(startKey()); $('[data-divide]').innerHTML = ''; $('[data-perft-total]').textContent = '' })
  refreshStats()
  lookup(startKey())

  return { main, dispose() { worker.terminate() } }
}
