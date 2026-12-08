// Laboratório de bots (#/bots?bot=b0&tab=games&game=jarmo): navegação por bot e, em cada bot, abas
// Visão geral (características), Partidas (lote + histórico), Tabela de posições, Perft (B0).
// O trabalho pesado roda no Worker (src/bots/lab.worker.ts).
import { tr } from '../i18n'
import { DEFAULT_PRESETS, PRESETS, type PresetId } from '../engine/rules'
import { newGame } from '../engine/game'
import { encode, stateOf } from '../bots/position-key'
import type { EntryKey, PositionRecord } from '../bots/position-table'
import type { LabRequest, LabResponse, TableStats, Tally } from '../bots/lab.worker'
import { CATALOG, PLAYABLE, statusLabel, type BotInfo } from './bot-catalog'
import { createBoard } from './board'
import { B2_SIMS } from '../bots/bot'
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
interface Run { bot: string; vs?: string; sims?: number; game: Game; at: number; seed: number; tally: Tally } // vs ausente = contra si mesmo (lotes antigos)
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
          <div class="row"><b>${tr('Adversário', 'Opponent')}</b><div class="seg" role="radiogroup" data-vs-pick></div></div>
          <p class="meta" data-vs></p>
          <div class="row">
            <label>${tr('Partidas', 'Games')} <input type="number" name="games" min="2" max="100000" step="2" value="1000"></label>
            <label>${tr('Semente', 'Seed')} <input type="number" name="seed" value="1"></label>
            <label data-sims>${tr('Simulações do B2 por lance', 'B2 simulations per move')} <input type="number" name="sims" min="1" max="10000" value="${B2_SIMS}"></label>
            <button class="btn primary" data-run>${tr('Rodar', 'Run')}</button><button class="btn" data-stop disabled>${tr('Parar', 'Stop')}</button>
          </div>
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
    // no desktop o card da aba rola por dentro, para a página caber na tela (regra do projeto)
    requestAnimationFrame(() => main.style.setProperty('--panel-top', `${$(`[data-panel=${tab}]`).getBoundingClientRect().top + scrollY}px`))
    if (tab === 'overview') overview()
    if (tab === 'games') { vsPick(); showRuns() }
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
    const t = r.tally, done = t.games - t.capped, v = r.vs ?? r.bot
    const head = v !== r.bot ? `<p class="stats">${tr('Contra {b}: {w} vitórias, {d} empates, {l} derrotas · {p}% dos pontos', 'Vs {b}: {w} wins, {d} draws, {l} losses · {p}% score', { b: label(v), w: t.a.win, d: t.a.draw, l: t.a.loss, p: (100 * points(t)).toFixed(1) })}</p>` : ''
    return head + `<p class="stats">${tr('{n} partidas · Cima {t} · Baixo {b} · empates {d} · quem começou venceu {f} · {p} lances por partida', '{n} games · Top {t} · Bottom {b} · draws {d} · starter won {f} · {p} moves per game', { n: t.games, t: pct(t.top, done), b: pct(t.bottom, done), d: pct(t.draws, done), f: pct(t.firstWins, done), p: (t.plies / t.games).toFixed(1) })}</p>`
  }

  // ---- partidas: adversário padrão = o bot anterior da trilha (a regra de avanço é vencer o anterior)
  const label = (id: string) => { const b = CATALOG.find((x) => x.id === id)!; return `${b.code} ${b.name()}` }
  const vs = () => (main.querySelector('[name=vs]:checked') as HTMLInputElement | null)?.value ?? info.id
  function vsPick() {
    const i = PLAYABLE.findIndex((b) => b.id === info.id)
    const def = PLAYABLE[Math.max(0, i - 1)].id
    $('[data-vs-pick]').innerHTML = PLAYABLE.map((b, k) => `<input type="radio" id="vs-${k}" name="vs" value="${b.id}"${b.id === def ? ' checked' : ''}><label for="vs-${k}">${b.code}</label>`).join('')
    vsNote()
  }
  const vsNote = () => {
    $('[data-sims]').hidden = !usesB2()
    $('[data-vs]').textContent = tr('{a} × {b} no {g}, em pares com troca de lado (quem começa alterna a cada par).', '{a} × {b} in {g}, in side-swapped pairs (the starter alternates every pair).', { a: label(info.id), b: label(vs()), g: game === 'jarmo' ? 'Jarmo' : 'Jazir' })
  }
  $('[data-vs-pick]').addEventListener('change', vsNote)
  const usesB2 = () => info.id === 'b2' || vs() === 'b2'
  const points = (t: Tally) => (t.a ? (t.a.win + t.a.draw / 2) / t.games : NaN)
  function showTally(t: Tally, a: string, b: string) {
    const done = t.games - t.capped
    const reasons = Object.entries(t.reasons).map(([r, n]) => `${reasonLabel(r)} ${pct(n, done)}`).join(' · ')
    const pairs = Math.floor(t.games / 2)
    const match = a !== b ? `
      <tr><th colspan="3">${tr('Resultado do {a} em {n} partidas', '{a} result in {n} games', { a: label(a), n: t.games })}</th></tr>
      <tr><td>${tr('Vitórias · empates · derrotas', 'Wins · draws · losses')}</td><td>${t.a.win} · ${t.a.draw} · ${t.a.loss}</td><td>${tr('{p}% dos pontos', '{p}% score', { p: (100 * points(t)).toFixed(1) })}</td></tr>
      <tr><td>${tr('Vitórias de Cima · de Baixo', 'Wins as Top · as Bottom')}</td><td>${t.a.winTop} · ${t.a.winBottom}</td><td></td></tr>
      <tr><td>${tr('Pares com 0 · ½ · 1 · 1½ · 2 pontos', 'Pairs with 0 · ½ · 1 · 1½ · 2 points')}</td><td>${t.pairs.join(' · ')}</td><td>${tr('{n} pares', '{n} pairs', { n: pairs })}</td></tr>
` : `<tr><th colspan="3">${tr('{n} partidas', '{n} games', { n: t.games })}</th></tr>`
    $('[data-tally]').innerHTML = `
${match}
      <tr><td>${tr('Lados: Cima · Baixo · empate', 'Sides: Top · Bottom · draw')}</td><td>${pct(t.top, done)} · ${pct(t.bottom, done)}</td><td>${pct(t.draws, done)}</td></tr>
      <tr><td>${tr('Quem começou venceu', 'Starter won')}</td><td>${t.firstWins}</td><td>${pct(t.firstWins, done)}</td></tr>
      <tr><td>${tr('Lances por partida · sem fim', 'Moves per game · endless')}</td><td>${t.games ? (t.plies / t.games).toFixed(1) : '—'}</td><td>${t.capped}</td></tr>
      <tr><td colspan="3" class="meta">${tr('Fim:', 'End:')} ${reasons}</td></tr>`
  }
  function showRuns() {
    const runs = loadRuns().filter((r) => r.bot === info.id && r.game === game)
    $('[data-runs]').innerHTML = runs.length
      ? `<tr><th>${tr('Data', 'Date')}</th><th>${tr('Contra', 'Vs')}</th><th>${tr('Partidas', 'Games')}</th><th>${tr('Semente', 'Seed')}</th><th>${tr('Pontos', 'Score')}</th><th>${tr('Cima', 'Top')}</th><th>${tr('Baixo', 'Bottom')}</th><th>${tr('Lances', 'Moves')}</th></tr>` +
        runs.map((r) => { const t = r.tally, d = t.games - t.capped, v = r.vs ?? r.bot; return `<tr><td>${new Date(r.at).toLocaleString()}</td><td>${CATALOG.find((x) => x.id === v)?.code ?? v}${r.sims ? ` · ${r.sims} sim.` : ''}</td><td>${t.games}</td><td>${r.seed}</td><td>${v !== r.bot ? `${(100 * points(t)).toFixed(1)}%` : '—'}</td><td>${pct(t.top, d)}</td><td>${pct(t.bottom, d)}</td><td>${(t.plies / t.games).toFixed(1)}</td></tr>` }).join('')
      : `<tr><td class="meta">${tr('Nenhum lote ainda.', 'No batches yet.')}</td></tr>`
  }
  $('[data-run]').addEventListener('click', async () => {
    const games = Math.max(2, Number($<HTMLInputElement>('[name=games]').value) || 1000)
    const seed = Number($<HTMLInputElement>('[name=seed]').value) || 1
    const bar = $<HTMLProgressElement>('progress')
    const runBot = info.id, runVs = vs(), runGame = game
    const sims = usesB2() ? Math.max(1, Number($<HTMLInputElement>('[name=sims]').value) || B2_SIMS) : undefined
    $<HTMLButtonElement>('[data-run]').disabled = true
    $<HTMLButtonElement>('[data-stop]').disabled = false
    try {
      const t = await ask<Tally>({ op: 'run', preset: preset(), games, seed, a: runBot, b: runVs, sims }, (t) => { bar.value = t.games / games; showTally(t, runBot, runVs) })
      bar.value = t.games / games
      showTally(t, runBot, runVs)
      saveRun({ bot: runBot, vs: runVs, sims, game: runGame, at: Date.now(), seed, tally: t })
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
        ${Object.entries(e.evals).map(([sys, v]) => `<tr${sys === info.system ? ' class="mine"' : ''}><td>${sys}</td><td>${v.n ? `${v.top}/${v.n}` : v.top}</td><td>${v.n ? `${v.bottom}/${v.n}` : v.bottom}</td><td>${v.depth}</td></tr>`).join('')}</table></div>`).join('')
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
