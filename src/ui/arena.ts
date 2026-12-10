// Arena (#/arena?tab=queue|batches|game): fila de lotes entre bots, torneio todos × todos, lotes gravados e replay
// de cada partida com o que o bot pensou em cada lance. As partidas rodam no Worker (src/bots/lab.worker.ts)
// e ficam no IndexedDB (src/bots/arena-store.ts).
import { tr } from '../i18n'
import { DEFAULT_PRESETS, PRESETS } from '../engine/rules'
import { applyMove, type GameState } from '../engine/game'
import { codeMove } from '../bots/position-table'
import { B2_SIMS, replay, tourPairs, type Decision } from '../bots/bot'
import * as store from '../bots/arena-store'
import type { Batch, BatchSpec, GameLogRow, GameSummary } from '../bots/arena-store'
import { PLAYABLE } from './bot-catalog'
import { createBoard } from './board'
import { botCode, botLabel, botNav, codeNodes, codeText, gameName, labWorker, pct, points, reasonLabel, tallyHtml } from './lab-common'
import type { View } from '../main'

type Tab = 'queue' | 'batches' | 'game'
type Game = keyof typeof DEFAULT_PRESETS

const sideLabel = (s: string) => (s === 'top' ? tr('Cima', 'Top') : tr('Baixo', 'Bottom'))
const seg = (name: string, items: [string, string][], checked: string) =>
  `<div class="seg" role="radiogroup">${items.map(([v, l], i) => `<input type="radio" id="ar-${name}-${i}" name="${name}" value="${v}"${v === checked ? ' checked' : ''}><label for="ar-${name}-${i}">${l}</label>`).join('')}</div>`
const bots: [string, string][] = PLAYABLE.map((b) => [b.id, b.code])
const games: [string, string][] = [['jarmo', 'Jarmo'], ['jazir', 'Jazir']]
const specText = (s: BatchSpec) => `${botLabel(s.a)} × ${botLabel(s.b)} · ${gameName(s.preset)} · ${tr('{n} partidas', '{n} games', { n: s.games })}${s.a === 'b2' || s.b === 'b2' ? ` · ${s.sims} sim.` : ''}`

export function arenaView(): View {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '')
  let tab: Tab = (['queue', 'batches', 'game'] as Tab[]).find((t) => t === q.get('tab')) ?? 'queue'
  let batchId = q.get('batch') ?? ''
  let gameId = q.get('g') ?? ''
  let ply = Number(q.get('ply') ?? 0)

  const main = document.createElement('main')
  main.className = 'page lab arena'
  main.innerHTML = `
    ${botNav('arena')}
    <div class="lab-main">
      <header class="chest head">
        <div class="title"><h1>${tr('Arena', 'Arena')}</h1></div>
        <p class="lead">${tr('Onde os bots jogam entre si. Toda partida fica gravada, lance a lance, com o que o bot pensou em cada um.', 'Where bots play each other. Every game is recorded, move by move, with what the bot thought at each one.')}</p>
      </header>
      <div class="tabs" role="tablist"></div>

      <section class="panel cols" data-panel="queue" role="tabpanel">
        <div class="chest">
          <h2>${tr('Novo lote', 'New batch')}</h2>
          <div class="row"><b>A</b>${seg('a', bots, PLAYABLE.at(-1)!.id)}<b>B</b>${seg('b', bots, PLAYABLE.at(-2)?.id ?? PLAYABLE[0].id)}</div>
          <div class="row"><b>${tr('Jogo', 'Game')}</b>${seg('game', games, 'jazir')}</div>
          <div class="row">
            <label>${tr('Partidas', 'Games')} <input type="number" name="games" min="2" max="100000" step="2" value="100"></label>
            <label>${tr('Semente', 'Seed')} <input type="number" name="seed" value="1"></label>
            <label>${tr('Simulações do B2', 'B2 simulations')} <input type="number" name="sims" min="1" max="10000" value="${B2_SIMS}"></label>
          </div>
          <div class="row"><button class="btn" data-add>${tr('Adicionar à fila', 'Add to queue')}</button></div>
          <h2>${tr('Torneio todos × todos', 'Round-robin tournament')}</h2>
          <p class="meta">${tr('Um lote para cada par dos bots marcados, com as partidas, a semente e as simulações acima.', 'One batch for each pair of the checked bots, with the games, seed and simulations above.')}</p>
          <div class="row" data-tour-bots>${PLAYABLE.map((b) => `<label><input type="checkbox" value="${b.id}" checked> ${b.code}</label>`).join('')}</div>
          <div class="row"><button class="btn" data-add-tour>${tr('Adicionar torneio à fila', 'Add tournament to queue')}</button></div>
        </div>
        <div class="chest">
          <div class="row spread"><h2>${tr('Fila', 'Queue')}</h2>
            <div class="row"><button class="btn primary" data-run>${tr('Rodar fila', 'Run queue')}</button><button class="btn" data-stop disabled>${tr('Parar', 'Stop')}</button></div></div>
          <p class="meta">${tr('Roda um lote depois do outro. Sair desta página para a fila; o que já terminou fica gravado.', 'Runs one batch after another. Leaving this page stops the queue; what finished stays recorded.')}</p>
          <ol class="queue" data-queue></ol>
          <p class="stats" data-now></p>
          <progress max="1" value="0"></progress>
          <table class="lab-table" data-tally></table>
        </div>
      </section>

      <section class="panel cols" data-panel="batches" role="tabpanel">
        <div class="chest">
          <h2>${tr('Lotes gravados', 'Recorded batches')}</h2>
          <div class="scroll"><table class="lab-table pick" data-batches></table></div>
        </div>
        <div class="chest" data-batch></div>
      </section>

      <section class="panel cols" data-panel="game" role="tabpanel">
        <div class="chest">
          <p class="stats" data-game-head></p>
          <div class="mini"></div>
          <div class="row steps-nav">
            <button class="btn" data-ply="first" aria-label="${tr('Início', 'Start')}">⏮</button>
            <button class="btn" data-ply="prev" aria-label="${tr('Lance anterior', 'Previous move')}">◀</button>
            <span class="stats" data-ply-now></span>
            <button class="btn" data-ply="next" aria-label="${tr('Próximo lance', 'Next move')}">▶</button>
            <button class="btn" data-ply="last" aria-label="${tr('Fim', 'End')}">⏭</button>
          </div>
        </div>
        <div class="chest">
          <div data-decision></div>
          <h3>${tr('Lances', 'Moves')}</h3>
          <ol class="plies" data-plies></ol>
        </div>
      </section>
    </div>`

  const $ = <T extends Element = HTMLElement>(sel: string) => main.querySelector<T>(sel)!
  const lab = labWorker()

  // ---- navegação
  const tabLabel = (t: Tab) => ({ queue: tr('Fila e torneio', 'Queue and tournament'), batches: tr('Lotes', 'Batches'), game: tr('Partida', 'Game') })[t]
  function show() {
    if (tab === 'game' && !gameId) tab = 'batches'
    const extra = tab === 'batches' && batchId ? `&batch=${batchId}` : tab === 'game' ? `&g=${gameId}&ply=${ply}` : ''
    history.replaceState(null, '', `#/arena?tab=${tab}${extra}`)
    $('.tabs').innerHTML = (['queue', 'batches', 'game'] as Tab[]).map((t) => `<button type="button" role="tab" data-tab="${t}" aria-selected="${t === tab}"${t === 'game' && !gameId ? ' disabled' : ''}>${tabLabel(t)}</button>`).join('')
    for (const p of main.querySelectorAll<HTMLElement>('[data-panel]')) p.hidden = p.dataset.panel !== tab
    requestAnimationFrame(() => main.style.setProperty('--panel-top', `${$(`[data-panel=${tab}]`).getBoundingClientRect().top + scrollY}px`))
    if (tab === 'queue') showQueue()
    if (tab === 'batches') showBatches()
    if (tab === 'game') openGame()
  }
  $('.tabs').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-tab]')
    if (b) { tab = b.dataset.tab as Tab; show() }
  })
  $('.bot-nav').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-bot]')
    if (b) location.hash = `#/bots?bot=${b.dataset.bot}`
  })

  // ---- fila
  const queue: BatchSpec[] = []
  let running = false
  const val = (name: string) => (main.querySelector(`[name=${name}]:checked`) as HTMLInputElement).value
  const num = (name: string, def: number) => Number($<HTMLInputElement>(`[name=${name}]`).value) || def
  const common = () => ({
    preset: DEFAULT_PRESETS[val('game') as Game],
    games: Math.max(2, num('games', 100)),
    seed: num('seed', 1),
    sims: Math.max(1, num('sims', B2_SIMS)),
  })
  function showQueue() {
    $('[data-queue]').innerHTML = queue.length
      ? queue.map((s, i) => `<li><span>${specText(s)}${s.tourId ? ` · <i>${tr('torneio', 'tournament')}</i>` : ''}</span>${running ? '' : `<button class="btn" data-remove="${i}" aria-label="${tr('Tirar da fila', 'Remove from queue')}">×</button>`}</li>`).join('')
      : `<li class="meta">${tr('Fila vazia. Monte um lote ou um torneio ao lado.', 'Queue is empty. Build a batch or a tournament alongside.')}</li>`
    $<HTMLButtonElement>('[data-run]').disabled = running || !queue.length
  }
  $('[data-add]').addEventListener('click', () => { queue.push({ ...common(), a: val('a'), b: val('b') }); showQueue() })
  $('[data-add-tour]').addEventListener('click', () => {
    const ids = [...main.querySelectorAll<HTMLInputElement>('[data-tour-bots] input:checked')].map((i) => i.value)
    if (ids.length < 2) return
    const tourId = store.newId()
    for (const [a, b] of tourPairs(ids)) queue.push({ ...common(), a, b, tourId })
    showQueue()
  })
  $('[data-queue]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-remove]')
    if (b) { queue.splice(Number(b.dataset.remove), 1); showQueue() }
  })
  $('[data-run]').addEventListener('click', async () => {
    running = true
    showQueue()
    $<HTMLButtonElement>('[data-stop]').disabled = false
    const specs = [...queue]
    const bar = $<HTMLProgressElement>('progress')
    try {
      const done = await lab.ask<Batch[]>({ op: 'queue', batches: specs }, (p) => {
        const s = specs[p.batch]
        $('[data-now]').textContent = tr('Lote {k} de {n}: {s}', 'Batch {k} of {n}: {s}', { k: p.batch + 1, n: specs.length, s: specText(s) })
        bar.value = p.tally.games / s.games
        $('[data-tally]').innerHTML = tallyHtml(p.tally, s.a, s.b)
      })
      queue.splice(0, done.length)
      $('[data-now]').textContent = tr('{n} lotes gravados. Veja na aba Lotes.', '{n} batches recorded. See the Batches tab.', { n: done.length })
    } finally {
      running = false
      $<HTMLButtonElement>('[data-stop]').disabled = true
      showQueue()
    }
  })
  $('[data-stop]').addEventListener('click', () => lab.ask({ op: 'stop' }))

  // ---- lotes
  let all: Batch[] = []
  async function showBatches() {
    all = await store.batches()
    $('[data-batches]').innerHTML = all.length
      ? `<tr><th>${tr('Data', 'Date')}</th><th>A × B</th><th>${tr('Jogo', 'Game')}</th><th>${tr('Partidas', 'Games')}</th><th>${tr('Pontos de A', 'A score')}</th><th></th></tr>` +
        all.map((b) => `<tr data-batch-id="${b.id}"${b.id === batchId ? ' class="mine"' : ''} tabindex="0"><td>${new Date(b.at).toLocaleString()}</td><td>${botCode(b.a)} × ${botCode(b.b)}${b.a === 'b2' || b.b === 'b2' ? ` · ${b.sims} sim.` : ''}</td><td>${gameName(b.preset)}</td><td>${b.tally.games}${b.status === 'done' ? '' : ` (${b.status === 'running' ? tr('incompleto', 'incomplete') : tr('parado', 'stopped')})`}</td><td>${(100 * points(b.tally)).toFixed(1)}%</td><td>${b.tourId ? tr('torneio', 'tournament') : ''}</td></tr>`).join('')
      : `<tr><td class="meta">${tr('Nenhum lote gravado ainda. Rode a fila na aba Fila e torneio.', 'No batches recorded yet. Run the queue in the Queue and tournament tab.')}</td></tr>`
    showBatch()
  }
  const pickBatch = (e: Event) => {
    const r = (e.target as Element).closest<HTMLElement>('[data-batch-id]')
    if (!r || (e instanceof KeyboardEvent && e.key !== 'Enter')) return
    batchId = r.dataset.batchId!
    for (const tr_ of main.querySelectorAll<HTMLElement>('[data-batch-id]')) tr_.classList.toggle('mine', tr_ === r)
    history.replaceState(null, '', `#/arena?tab=batches&batch=${batchId}`)
    showBatch()
  }
  $('[data-batches]').addEventListener('click', pickBatch)
  $('[data-batches]').addEventListener('keydown', pickBatch)

  // Classificação do torneio: soma dos pontos de cada bot em todos os lotes do torneio
  function standings(tourId: string): string {
    const rows = new Map<string, { g: number; w: number; d: number; l: number }>()
    const add = (id: string, g: number, w: number, d: number, l: number) => {
      const r = rows.get(id) ?? { g: 0, w: 0, d: 0, l: 0 }
      r.g += g; r.w += w; r.d += d; r.l += l
      rows.set(id, r)
    }
    for (const b of all.filter((x) => x.tourId === tourId)) {
      const t = b.tally.a
      add(b.a, b.tally.games, t.win, t.draw, t.loss)
      add(b.b, b.tally.games, t.loss, t.draw, t.win)
    }
    const sc = (r: { g: number; w: number; d: number }) => (r.g ? (r.w + r.d / 2) / r.g : 0)
    return `<h3>${tr('Classificação do torneio', 'Tournament standings')}</h3><table class="lab-table">
      <tr><th>Bot</th><th>${tr('Partidas', 'Games')}</th><th>${tr('V · E · D', 'W · D · L')}</th><th>${tr('Pontos', 'Score')}</th></tr>
      ${[...rows].sort((x, y) => sc(y[1]) - sc(x[1])).map(([id, r]) => `<tr><td>${botLabel(id)}</td><td>${r.g}</td><td>${r.w} · ${r.d} · ${r.l}</td><td>${(100 * sc(r)).toFixed(1)}%</td></tr>`).join('')}</table>`
  }

  async function showBatch() {
    const b = all.find((x) => x.id === batchId)
    const box = $('[data-batch]')
    if (!b) { box.innerHTML = `<p class="meta">${tr('Escolha um lote na lista para ver o placar e as partidas.', 'Pick a batch in the list to see the score and the games.')}</p>`; return }
    const gs = await store.games(b.id)
    box.innerHTML = `
      <div class="row spread"><h2>${botCode(b.a)} × ${botCode(b.b)} · ${gameName(b.preset)}</h2><button class="btn danger" data-del>${tr('Apagar lote', 'Delete batch')}</button></div>
      <p class="meta">${tr('Semente {s}. Quem começa alterna a cada par.', 'Seed {s}. The starter alternates every pair.', { s: b.seed })}</p>
      ${b.tourId ? standings(b.tourId) : ''}
      <table class="lab-table">${tallyHtml(b.tally, b.a, b.b)}</table>
      <h3>${tr('Partidas ({n})', 'Games ({n})', { n: gs.length })}</h3>
      <div class="scroll"><table class="lab-table pick" data-games>
        <tr><th>#</th><th>${tr('Cima', 'Top')}</th><th>${tr('Baixo', 'Bottom')}</th><th>${tr('Começou', 'First')}</th><th>${tr('Venceu', 'Winner')}</th><th>${tr('Fim', 'End')}</th><th>${tr('Lances', 'Moves')}</th></tr>
        ${gs.map((g) => `<tr data-game-id="${g.id}" tabindex="0"><td>${g.g + 1}</td><td>${botCode(g.top)}</td><td>${botCode(g.bottom)}</td><td>${sideLabel(g.first)}</td><td>${g.result?.winner ? botCode(g[g.result.winner]) : tr('empate', 'draw')}</td><td>${g.result ? reasonLabel(g.result.reason) : tr('sem fim', 'endless')}</td><td>${g.plies}</td></tr>`).join('')}
      </table></div>`
    box.querySelector('[data-del]')!.addEventListener('click', async () => {
      if (!confirm(tr('Apagar este lote e as {n} partidas dele? Não dá para desfazer.', 'Delete this batch and its {n} games? This cannot be undone.', { n: gs.length }))) return
      await store.deleteBatch(b.id)
      batchId = ''
      showBatches()
    })
    const pick = (e: Event) => {
      const r = (e.target as Element).closest<HTMLElement>('[data-game-id]')
      if (!r || (e instanceof KeyboardEvent && e.key !== 'Enter')) return
      gameId = r.dataset.gameId!
      ply = 0
      tab = 'game'
      show()
    }
    box.querySelector('[data-games]')!.addEventListener('click', pick)
    box.querySelector('[data-games]')!.addEventListener('keydown', pick)
  }

  // ---- partida: replay lance a lance com a decisão do bot
  let summary: GameSummary | undefined
  let log: GameLogRow | undefined
  let states: GameState[] = []
  let board = createBoard(false)
  let boardEdge = false
  $('.mini').append(board.svg)

  async function openGame() {
    if (summary?.id !== gameId) {
      ;[summary, log] = await Promise.all([store.gameSummary(gameId), store.gameLog(gameId)])
      if (!summary || !log) { $('[data-game-head]').textContent = tr('Partida não encontrada.', 'Game not found.'); return }
      const rules = PRESETS[summary.preset]
      if (rules.jasirEdge !== boardEdge) { board.svg.remove(); board = createBoard(rules.jasirEdge); boardEdge = rules.jasirEdge; $('.mini').append(board.svg) }
      // todas as posições da partida de uma vez (são poucas centenas no máximo)
      states = [replay(rules, summary.first, [])]
      for (const c of log.moves) { const prev = states.at(-1)!; states.push(applyMove(prev, codeMove(prev, c))) }
      const s = summary
      $('[data-game-head]').textContent = `${gameName(s.preset)} · ${tr('Cima', 'Top')} ${botLabel(s.top)} · ${tr('Baixo', 'Bottom')} ${botLabel(s.bottom)} · ${tr('começou', 'first')}: ${sideLabel(s.first)} · ${s.result ? (s.result.winner ? tr('venceu {b}', '{b} won', { b: botCode(s[s.result.winner]) }) : tr('empate', 'draw')) + ` (${reasonLabel(s.result.reason)})` : tr('sem fim', 'endless')}`
      $('[data-plies]').innerHTML = log.moves.map((c, i) => `<li><button type="button" data-goto="${i + 1}" class="${states[i].turn}">${i + 1}. ${sideLabel(states[i].turn)} ${codeText(states[i], c)}</button></li>`).join('')
    }
    goTo(ply)
  }

  function decisionHtml(d: Decision, s: GameState, i: number): string {
    const who = s.turn === 'top' ? summary!.top : summary!.bottom
    const total = d.candidates.reduce((a, c) => Math.max(a, c.n ?? 0), 0)
    return `<h3>${tr('Lance {i}: {b} ({s}) jogou {m}', 'Move {i}: {b} ({s}) played {m}', { i, b: botLabel(who), s: sideLabel(s.turn), m: codeText(s, d.chosen) })}</h3>
      <table class="lab-table"><tr><th>${tr('Candidato', 'Candidate')}</th><th>${tr('Nota', 'Score')}</th><th>${total ? tr('Média', 'Average') : ''}</th></tr>
      ${d.candidates.map((c) => `<tr${c.move === d.chosen ? ' class="mine"' : ''}><td>${codeText(s, c.move)}</td><td>${c.n ? `${+c.score.toFixed(1)}/${c.n}` : c.score}</td><td>${c.n ? pct(c.score, c.n) : ''}</td></tr>`).join('')}</table>
      <p><a class="btn" href="#/bots?bot=${who}&tab=thought&g=${gameId}&ply=${i - 1}">${tr('Ver pensamento', 'See thinking')}</a></p>`
  }

  function goTo(n: number) {
    if (!log) return
    ply = Math.max(0, Math.min(log.moves.length, n))
    history.replaceState(null, '', `#/arena?tab=game&g=${gameId}&ply=${ply}`)
    const s = states[ply]
    board.update(s, { selected: null, from: null, targets: [], last: ply ? codeNodes(log.moves[ply - 1]) : [], flip: false, movable: [] })
    $('[data-ply-now]').textContent = `${ply} / ${log.moves.length}`
    $('[data-decision]').innerHTML = ply
      ? decisionHtml(log.decisions[ply - 1], states[ply - 1], ply)
      : `<p class="meta">${tr('Posição inicial. Avance com ▶ ou com as setas do teclado; clique num lance da lista para ir até ele.', 'Start position. Step with ▶ or the arrow keys; click a move in the list to jump to it.')}</p>`
    for (const b of main.querySelectorAll<HTMLElement>('[data-goto]')) b.toggleAttribute('aria-current', Number(b.dataset.goto) === ply)
    main.querySelector('[data-goto][aria-current]')?.scrollIntoView({ block: 'nearest' })
  }
  $('[data-plies]').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-goto]')
    if (b) goTo(Number(b.dataset.goto))
  })
  $('.steps-nav').addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-ply]')
    if (!b || !log) return
    goTo({ first: 0, prev: ply - 1, next: ply + 1, last: log.moves.length }[b.dataset.ply as 'first'])
  })
  const onKey = (e: KeyboardEvent) => {
    if (tab !== 'game' || (e.target as Element).closest('input')) return
    if (e.key === 'ArrowLeft') goTo(ply - 1)
    if (e.key === 'ArrowRight') goTo(ply + 1)
  }
  document.addEventListener('keydown', onKey)

  show()
  return { main, dispose() { lab.terminate(); document.removeEventListener('keydown', onKey) } }
}
