// Laboratório de bots (#/bots?bot=b0&tab=games&game=jarmo): navegação por bot e, em cada bot, abas
// Visão geral (características), Partidas (lote + histórico), Tabela de posições, Perft (B0).
// O trabalho pesado roda no Worker (src/bots/lab.worker.ts).
import { tr } from '../i18n'
import { DEFAULT_PRESETS, PRESETS, type PresetId } from '../engine/rules'
import { newGame } from '../engine/game'
import { encode, stateOf } from '../bots/position-key'
import type { EntryKey, PositionRecord } from '../bots/position-table'
import type { LabRequest, LabResponse, TableStats, Tally } from '../bots/lab.worker'
import { CATALOG, statusLabel, type BotInfo } from './bot-catalog'
import { createBoard } from './board'
import type { View } from '../main'

// Só as regras adotadas no jogo entre pessoas (decisão 2026-12-07): uma tabela para o Jarmo, outra para o Jazir
type Game = keyof typeof DEFAULT_PRESETS
type Tab = 'overview' | 'games' | 'table' | 'perft'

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
const tabLabel = (t: Tab) => ({ overview: tr('Visão geral', 'Overview'), games: tr('Partidas', 'Games'), table: tr('Tabela de posições', 'Position table'), perft: tr('Perft', 'Perft') })[t]

// Histórico de lotes (resumo pequeno, por aparelho). Sem storage, vale só nesta visita.
interface Run { bot: string; game: Game; at: number; seed: number; tally: Tally }
const RUNS_KEY = 'jarmo.lab.runs'
function loadRuns(): Run[] {
  try { return JSON.parse(localStorage.getItem(RUNS_KEY) ?? '[]') as Run[] } catch { return [] }
}
function saveRun(r: Run): void {
  try { localStorage.setItem(RUNS_KEY, JSON.stringify([r, ...loadRuns()].slice(0, 100))) } catch { /* sem storage */ }
}

export function botsView(): View {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '')
  let info: BotInfo = CATALOG.find((b) => b.id === q.get('bot')) ?? CATALOG[0]
  let tab: Tab = (['overview', 'games', 'table', 'perft'] as Tab[]).find((t) => t === q.get('tab')) ?? 'overview'
  let game: Game = q.get('game') === 'jazir' ? 'jazir' : 'jarmo'
  const preset = (): PresetId => DEFAULT_PRESETS[game]

  const main = document.createElement('main')
  main.className = 'page lab'
  main.innerHTML = `
    <nav class="chest bot-nav" aria-label="${tr('Bots', 'Bots')}">
      <h2>${tr('Bots', 'Bots')}</h2>
      <ol>${CATALOG.map((b) => `<li><button type="button" data-bot="${b.id}" class="${b.status}"><b>${b.code}</b><span>${b.name()}</span><i>${statusLabel(b.status)}</i></button></li>`).join('')}</ol>
      <small>${tr('Do mais simples ao mais forte. Cada bot é uma etapa, testada antes da próxima.', 'From simplest to strongest. Each bot is one stage, tested before the next.')}</small>
    </nav>
    <div class="lab-main">
      <header class="chest head">
        <div class="title"><h1 data-title></h1><span class="chip" data-status></span></div>
        <p class="lead" data-summary></p>
        <div class="seg game-pick" role="radiogroup" aria-label="${tr('Jogo', 'Game')}">
          <input type="radio" id="lab-g0" name="game" value="jarmo"${game === 'jarmo' ? ' checked' : ''}><label for="lab-g0">Jarmo</label>
          <input type="radio" id="lab-g1" name="game" value="jazir"${game === 'jazir' ? ' checked' : ''}><label for="lab-g1">Jazir</label></div>
      </header>
      <div class="tabs" role="tablist"></div>

      <section class="panel" data-panel="overview" role="tabpanel"></section>

      <section class="panel cols" data-panel="games" role="tabpanel">
        <div class="chest">
          <h2>${tr('Lote de partidas', 'Batch of games')}</h2>
          <p class="meta" data-vs></p>
          <div class="row">
            <label>${tr('Partidas', 'Games')} <input type="number" name="games" min="2" max="100000" step="2" value="1000"></label>
            <label>${tr('Semente', 'Seed')} <input type="number" name="seed" value="1"></label>
          </div>
          <div class="row"><button class="btn primary" data-run>${tr('Rodar', 'Run')}</button><button class="btn" data-stop disabled>${tr('Parar', 'Stop')}</button></div>
          <progress max="1" value="0"></progress>
          <table class="lab-table" data-tally></table>
        </div>
        <div class="chest">
          <h2>${tr('Histórico de lotes', 'Batch history')}</h2>
          <p class="meta">${tr('Lotes deste bot neste jogo, neste aparelho. Quem começa alterna a cada partida.', 'Batches of this bot in this game, on this device. The starter alternates every game.')}</p>
          <div class="scroll"><table class="lab-table" data-runs></table></div>
        </div>
      </section>

      <section class="panel" data-panel="table" role="tabpanel">
        <div class="chest">
          <div class="row spread"><h2>${tr('Tabela de posições', 'Position table')}</h2><p class="stats" data-stats>…</p></div>
          <p class="meta" data-system></p>
          <div class="row">
            <button class="btn" data-start>${tr('Posição inicial', 'Start position')}</button>
            <button class="btn" data-sample>${tr('Sortear posição', 'Random position')}</button>
            <input type="text" name="key" placeholder="${tr('chave, ex.: 1a2b.3c4d', 'key, e.g. 1a2b.3c4d')}" spellcheck="false"><button class="btn" data-lookup>${tr('Buscar', 'Look up')}</button>
          </div>
          <div class="explore"><div class="mini"></div><div class="entries" data-entries></div></div>
          <div class="row">
            <button class="btn" data-export>${tr('Exportar arquivo', 'Export file')}</button>
            <label class="btn">${tr('Importar arquivo', 'Import file')}<input type="file" accept=".jsonl,.txt" hidden data-import></label>
            <button class="btn danger" data-clear>${tr('Apagar tabela', 'Clear table')}</button>
          </div>
        </div>
      </section>

      <section class="panel" data-panel="perft" role="tabpanel">
        <div class="chest">
          <h2>${tr('Perft', 'Perft')}</h2>
          <p class="meta">${tr('Quantas posições existem depois de N lances, a partir do início (Baixo começa). Se o número mudar sem querer, o gerador de lances quebrou.', 'How many positions exist after N moves from the start (Bottom first). If the number changes unexpectedly, move generation broke.')}</p>
          <div class="row"><div class="seg" role="radiogroup">${[1, 2, 3, 4].map((d) => `<input type="radio" id="pd-${d}" name="depth" value="${d}"${d === 3 ? ' checked' : ''}><label for="pd-${d}">${d}</label>`).join('')}</div>
            <button class="btn" data-perft>${tr('Contar', 'Count')}</button><p class="stats" data-perft-total></p></div>
          <div class="scroll"><table class="lab-table" data-divide></table></div>
        </div>
      </section>
    </div>`

  const $ = <T extends Element = HTMLElement>(sel: string) => main.querySelector<T>(sel)!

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

  // ---- navegação: bot, aba e jogo ficam no endereço (sem recarregar a página)
  const tabsOf = (b: BotInfo): Tab[] => (!b.details ? ['overview'] : b.id === 'b0' ? ['overview', 'games', 'table', 'perft'] : ['overview', 'games', 'table'])
  function show() {
    if (!tabsOf(info).includes(tab)) tab = 'overview'
    history.replaceState(null, '', `#/bots?bot=${info.id}&tab=${tab}&game=${game}`)
    for (const b of main.querySelectorAll<HTMLElement>('[data-bot]')) b.toggleAttribute('aria-current', b.dataset.bot === info.id)
    $('[data-title]').textContent = `${info.code} · ${info.name()}`
    $('[data-status]').textContent = statusLabel(info.status)
    $('[data-status]').className = `chip ${info.status}`
    $('[data-summary]').textContent = info.summary()
    $('.tabs').innerHTML = tabsOf(info).map((t) => `<button type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}">${tabLabel(t)}</button>`).join('')
    for (const p of main.querySelectorAll<HTMLElement>('[data-panel]')) p.hidden = p.dataset.panel !== tab
    if (tab === 'overview') overview()
    if (tab === 'games') { $('[data-vs]').textContent = tr('{b} × {b}, nas regras do {g}.', '{b} × {b}, with {g} rules.', { b: `${info.code} ${info.name()}`, g: game === 'jarmo' ? 'Jarmo' : 'Jazir' }); showRuns() }
    if (tab === 'table') { refreshStats(); lookup(startKey()); $('[data-system]').textContent = tr('Coluna de nota deste bot: {s}. As outras colunas são de outros bots.', 'This bot’s evaluation column: {s}. Other columns belong to other bots.', { s: info.system ?? '—' }) }
  }
  $('.bot-nav').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-bot]')
    if (b) { info = CATALOG.find((x) => x.id === b.dataset.bot)!; show() }
  })
  $('.tabs').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-tab]')
    if (b) { tab = b.dataset.tab as Tab; show() }
  })
  $('.game-pick').addEventListener('change', () => {
    game = (main.querySelector('[name=game]:checked') as HTMLInputElement).value as Game
    $('[data-divide]').innerHTML = ''
    $('[data-perft-total]').textContent = ''
    show()
  })

  // ---- visão geral
  function overview() {
    const d = info.details
    const panel = $('[data-panel=overview]')
    if (!d) {
      panel.innerHTML = `<div class="chest"><p class="lead">${tr('Este bot ainda não foi feito. Ele entra numa etapa futura da trilha, depois que o anterior for aprovado.', 'This bot is not built yet. It comes in a later stage of the track, after the previous one is approved.')}</p></div>`
      return
    }
    panel.innerHTML = `
      <div class="cols">
        <div class="chest">
          <h2>${tr('Como decide', 'How it decides')}</h2>
          <ol class="steps">${d.how().map((s) => `<li>${s}</li>`).join('')}</ol>
          <h2>${tr('Pronto quando', 'Done when')}</h2>
          <ul class="checks">${d.ready().map((s) => `<li>${s}</li>`).join('')}</ul>
          <p class="meta"><b>${tr('Fica de fora:', 'Left out:')}</b> ${d.left()} <b>${tr('Nível no site:', 'Site level:')}</b> ${d.level()}</p>
        </div>
        <div class="chest">
          <h2>${tr('Conceitos novos', 'New concepts')}</h2>
          <table class="lab-table concepts">${d.concepts().map(([c, e]) => `<tr><th>${c}</th><td>${e}</td></tr>`).join('')}</table>
          <h2>${tr('Último lote', 'Last batch')}</h2>
          <div data-last></div>
        </div>
      </div>`
    const last = loadRuns().find((r) => r.bot === info.id && r.game === game)
    $('[data-last]').innerHTML = last ? runSummary(last) : `<p class="meta">${tr('Nenhum lote ainda neste jogo. Abra a aba Partidas.', 'No batch yet in this game. Open the Games tab.')}</p>`
  }
  const runSummary = (r: Run) => {
    const t = r.tally, done = t.games - t.capped
    return `<p class="stats">${tr('{n} partidas · Cima {t} · Baixo {b} · empates {d} · quem começou venceu {f} · {p} lances por partida', '{n} games · Top {t} · Bottom {b} · draws {d} · starter won {f} · {p} moves per game', { n: t.games, t: pct(t.top, done), b: pct(t.bottom, done), d: pct(t.draws, done), f: pct(t.firstWins, done), p: (t.plies / t.games).toFixed(1) })}</p>`
  }

  // ---- partidas
  function showTally(t: Tally) {
    const done = t.games - t.capped
    const reasons = Object.entries(t.reasons).map(([r, n]) => `<tr><td>${tr('Fim: {r}', 'End: {r}', { r: reasonLabel(r) })}</td><td>${n}</td><td>${pct(n, done)}</td></tr>`).join('')
    $('[data-tally]').innerHTML = `
      <tr><th>${tr('Partidas', 'Games')}</th><td>${t.games}</td><td></td></tr>
      <tr><td>${tr('Cima venceu', 'Top won')}</td><td>${t.top}</td><td>${pct(t.top, done)}</td></tr>
      <tr><td>${tr('Baixo venceu', 'Bottom won')}</td><td>${t.bottom}</td><td>${pct(t.bottom, done)}</td></tr>
      <tr><td>${tr('Empates', 'Draws')}</td><td>${t.draws}</td><td>${pct(t.draws, done)}</td></tr>
      <tr><td>${tr('Quem começou venceu', 'Starter won')}</td><td>${t.firstWins}</td><td>${pct(t.firstWins, done)}</td></tr>
      <tr><td>${tr('Lances por partida (média)', 'Moves per game (avg)')}</td><td>${t.games ? (t.plies / t.games).toFixed(1) : '—'}</td><td></td></tr>
      <tr><td>${tr('Partidas sem fim (cortadas em 2.000 lances)', 'Endless games (cut at 2,000 moves)')}</td><td>${t.capped}</td><td></td></tr>${reasons}`
  }
  function showRuns() {
    const runs = loadRuns().filter((r) => r.bot === info.id && r.game === game)
    $('[data-runs]').innerHTML = runs.length
      ? `<tr><th>${tr('Data', 'Date')}</th><th>${tr('Partidas', 'Games')}</th><th>${tr('Semente', 'Seed')}</th><th>${tr('Cima', 'Top')}</th><th>${tr('Baixo', 'Bottom')}</th><th>${tr('Empate', 'Draw')}</th><th>${tr('Lances', 'Moves')}</th></tr>` +
        runs.map((r) => { const t = r.tally, d = t.games - t.capped; return `<tr><td>${new Date(r.at).toLocaleString()}</td><td>${t.games}</td><td>${r.seed}</td><td>${pct(t.top, d)}</td><td>${pct(t.bottom, d)}</td><td>${pct(t.draws, d)}</td><td>${(t.plies / t.games).toFixed(1)}</td></tr>` }).join('')
      : `<tr><td class="meta">${tr('Nenhum lote ainda.', 'No batches yet.')}</td></tr>`
  }
  $('[data-run]').addEventListener('click', async () => {
    const games = Math.max(2, Number($<HTMLInputElement>('[name=games]').value) || 1000)
    const seed = Number($<HTMLInputElement>('[name=seed]').value) || 1
    const bar = $<HTMLProgressElement>('progress')
    const runBot = info.id, runGame = game
    $<HTMLButtonElement>('[data-run]').disabled = true
    $<HTMLButtonElement>('[data-stop]').disabled = false
    try {
      const t = await ask<Tally>({ op: 'run', preset: preset(), games, seed, bots: { top: runBot, bottom: runBot } }, (t) => { bar.value = t.games / games; showTally(t) })
      bar.value = t.games / games
      showTally(t)
      saveRun({ bot: runBot, game: runGame, at: Date.now(), seed, tally: t })
      if (tab === 'games') showRuns()
    } finally {
      $<HTMLButtonElement>('[data-run]').disabled = false
      $<HTMLButtonElement>('[data-stop]').disabled = true
    }
  })
  $('[data-stop]').addEventListener('click', () => ask({ op: 'stop' }))

  // ---- tabela de posições: tabuleiro da chave + entradas por lado na vez
  const showStats = (s: TableStats) => {
    $('[data-stats]').textContent = tr('{r} posições · {e} entradas (lado na vez) · {v} notas', '{r} positions · {e} entries (side to move) · {v} evaluations', { r: s.records.toLocaleString(), e: s.entries.toLocaleString(), v: s.evals.toLocaleString() })
  }
  const refreshStats = () => ask<TableStats>({ op: 'stats', preset: preset() }).then(showStats)
  let boardEdge = PRESETS[preset()].jasirEdge
  let mini = createBoard(boardEdge)
  $('.mini').append(mini.svg)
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
        ${Object.entries(e.evals).map(([sys, v]) => `<tr${sys === info.system ? ' class="mine"' : ''}><td>${sys}</td><td>${v.top}</td><td>${v.bottom}</td><td>${v.depth}</td></tr>`).join('')}</table></div>`).join('')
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
    showStats(await ask<TableStats & { imported: number }>({ op: 'import', preset: preset(), text: await file.text() }))
    input.value = ''
  })
  $('[data-clear]').addEventListener('click', async () => {
    if (!confirm(tr('Apagar a tabela de posições do {p} neste navegador? Não dá para desfazer (exporte antes, se quiser guardar).', 'Clear the {p} position table in this browser? This cannot be undone (export first to keep it).', { p: game === 'jarmo' ? 'Jarmo' : 'Jazir' }))) return
    await ask({ op: 'clear', preset: preset() })
    refreshStats()
    $('[data-entries]').innerHTML = ''
  })

  // ---- perft
  $('[data-perft]').addEventListener('click', async () => {
    const depth = Number((main.querySelector('[name=depth]:checked') as HTMLInputElement).value)
    $('[data-perft-total]').textContent = tr('Contando…', 'Counting…')
    const r = await ask<{ total: number; divide: Record<string, number> }>({ op: 'perft', preset: preset(), depth })
    $('[data-perft-total]').textContent = tr('Profundidade {d}: {n} posições', 'Depth {d}: {n} positions', { d: depth, n: r.total.toLocaleString() })
    $('[data-divide]').innerHTML = `<tr><th>${tr('Lance inicial', 'First move')}</th><th>${tr('Posições', 'Positions')}</th></tr>` +
      Object.entries(r.divide).map(([m, n]) => `<tr><td><code>${m}</code></td><td>${n.toLocaleString()}</td></tr>`).join('')
  })

  show()
  return { main, dispose() { worker.terminate() } }
}
