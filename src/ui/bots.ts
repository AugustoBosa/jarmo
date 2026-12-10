// Laboratório de bots (#/bots?bot=b0&tab=thought&game=jarmo): navegação por bot e, em cada bot, abas
// Visão geral (características), Pensamento (árvore de decisão), Tabela de posições, Perft (B0).
// As partidas entre bots ficam na Arena (src/ui/arena.ts). O trabalho pesado roda no Worker (src/bots/lab.worker.ts).
import { tr } from '../i18n'
import { DEFAULT_PRESETS, PRESETS, type PresetId } from '../engine/rules'
import { applyMove, newGame, type GameState } from '../engine/game'
import type { Side } from '../engine/board'
import { encode, stateOf } from '../bots/position-key'
import { codeMove, type EntryKey, type PositionRecord } from '../bots/position-table'
import type { TableStats } from '../bots/lab.worker'
import { B2_SIMS, replay, type Decision, type ThoughtNode } from '../bots/bot'
import * as arena from '../bots/arena-store'
import { CATALOG, statusLabel, type BotInfo } from './bot-catalog'
import { createBoard } from './board'
import { botCode, botNav, codeNodes, codeText, gameName, labWorker, pct, points } from './lab-common'
import type { View } from '../main'

// Só as regras adotadas no jogo entre pessoas (decisão 2026-12-07): uma tabela para o Jarmo, outra para o Jazir
type Game = keyof typeof DEFAULT_PRESETS
type Tab = 'overview' | 'thought' | 'table' | 'perft'

const entryLabel = (k: EntryKey): string => ({
  top: tr('Cima na vez', 'Top to move'),
  bottom: tr('Baixo na vez', 'Bottom to move'),
  'top-reenter': tr('Cima na vez, repondo', 'Top to move, re-entering'),
  'bottom-reenter': tr('Baixo na vez, repondo', 'Bottom to move, re-entering'),
}[k])

const tabLabel = (t: Tab) => ({ overview: tr('Visão geral', 'Overview'), thought: tr('Pensamento', 'Thinking'), table: tr('Tabela de posições', 'Position table'), perft: tr('Perft', 'Perft') })[t]
const sideLabel = (s: Side) => (s === 'top' ? tr('Cima', 'Top') : tr('Baixo', 'Bottom'))

export function botsView(): View {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '')
  let info: BotInfo = CATALOG.find((b) => b.id === q.get('bot')) ?? CATALOG[0]
  let tab: Tab = (['overview', 'thought', 'table', 'perft'] as Tab[]).find((t) => t === q.get('tab')) ?? 'overview'
  let game: Game = q.get('game') === 'jazir' ? 'jazir' : 'jarmo'
  const preset = (): PresetId => DEFAULT_PRESETS[game]

  const main = document.createElement('main')
  main.className = 'page lab'
  main.innerHTML = `
    ${botNav(info.id)}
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

      <section class="panel" data-panel="thought" role="tabpanel">
        <div class="chest">
          <div class="row spread"><h2>${tr('Pensamento', 'Thinking')}</h2><p class="meta" data-think-src></p></div>
          <div class="row">
            <button class="btn" data-t-start>${tr('Posição inicial', 'Start position')}</button>
            <button class="btn" data-t-sample>${tr('Sortear posição', 'Random position')}</button>
            <input type="text" name="t-key" placeholder="${tr('chave, ex.: 1a2b.3c4d', 'key, e.g. 1a2b.3c4d')}" spellcheck="false">
            <div class="seg" role="radiogroup"><input type="radio" id="t-turn-0" name="t-turn" value="bottom" checked><label for="t-turn-0">${tr('Baixo na vez', 'Bottom to move')}</label><input type="radio" id="t-turn-1" name="t-turn" value="top"><label for="t-turn-1">${tr('Cima na vez', 'Top to move')}</label></div>
            <button class="btn" data-t-key>${tr('Usar chave', 'Use key')}</button>
          </div>
          <div class="row">
            <label data-b2>${tr('Simulações por lance', 'Simulations per move')} <input type="number" name="t-sims" min="1" max="10000" value="${B2_SIMS}"></label>
            <label data-b2>${tr('Níveis da árvore', 'Tree levels')} <input type="number" name="t-depth" min="1" max="6" value="3"></label>
            <label>${tr('Semente', 'Seed')} <input type="number" name="t-seed" value="1"></label>
            <button class="btn primary" data-think>${tr('Pensar', 'Think')}</button>
          </div>
          <div class="explore"><div class="mini" data-t-board></div><div class="tree" data-tree></div></div>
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
  const lab = labWorker()
  const ask = lab.ask

  // ---- navegação: bot, aba e jogo ficam no endereço (sem recarregar a página)
  const tabsOf = (b: BotInfo): Tab[] => (!b.details ? ['overview'] : b.id === 'b0' ? ['overview', 'thought', 'table', 'perft'] : ['overview', 'thought', 'table'])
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
    if (tab === 'thought') thoughtTab()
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
    thinkState = null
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
          <h2>${tr('Último lote na Arena', 'Last Arena batch')}</h2>
          <div data-last></div>
        </div>
      </div>`
    lastBatch()
  }
  async function lastBatch() {
    const id = info.id, g = game
    const last = (await arena.batches()).find((b) => (b.a === id || b.b === id) && b.preset === DEFAULT_PRESETS[g])
    if (id !== info.id || g !== game || tab !== 'overview') return
    const box = $('[data-last]')
    if (!last) { box.innerHTML = `<p class="meta">${tr('Nenhum lote deste bot no {g} ainda.', 'No batch of this bot in {g} yet.', { g: gameName(DEFAULT_PRESETS[g]) })} <a href="#/arena">${tr('Abrir a Arena', 'Open the Arena')}</a></p>`; return }
    const t = last.tally, mine = last.a === id ? points(t) : 1 - points(t)
    box.innerHTML = `<p class="stats">${tr('{a} × {b}: {n} partidas · {p}% dos pontos para o {me}', '{a} × {b}: {n} games · {p}% score for {me}', { a: botCode(last.a), b: botCode(last.b), n: t.games, p: (100 * mine).toFixed(1), me: botCode(id) })}</p>
      <p><a class="btn" href="#/arena?tab=batches&batch=${last.id}">${tr('Ver na Arena', 'See in the Arena')}</a></p>`
  }

  // ---- pensamento: a árvore do que o bot pensa numa posição (Worker, tabela descartável)
  let thinkState: GameState | null = null
  let thinkSrc = ''
  const tBoardBox = $('[data-t-board]')
  let tEdge = PRESETS[preset()].jasirEdge
  let tBoard = createBoard(tEdge)
  tBoardBox.append(tBoard.svg)
  const showOn = (s: GameState, last: string[]) => {
    if (s.rules.jasirEdge !== tEdge) { tBoard.svg.remove(); tEdge = s.rules.jasirEdge; tBoard = createBoard(tEdge); tBoardBox.append(tBoard.svg) }
    tBoard.update(s, { selected: null, from: null, targets: [], last, flip: false, movable: [] })
  }
  function setThink(s: GameState, src: string) {
    thinkState = s
    thinkSrc = src
    $('[data-think-src]').textContent = `${src} · ${sideLabel(s.turn)} ${tr('na vez', 'to move')}`
    $('[data-tree]').innerHTML = `<p class="meta">${tr('Clique em Pensar para ver o que o {b} pensa nesta posição.', 'Click Think to see what {b} thinks in this position.', { b: botCode(info.id) })}</p>`
    showOn(s, [])
  }
  // Partida da Arena (g + ply no endereço): só na primeira visita à aba
  async function thoughtTab() {
    for (const el of main.querySelectorAll<HTMLElement>('[data-b2]')) el.hidden = info.id !== 'b2'
    const gid = q.get('g')
    if (gid) {
      q.delete('g')
      const [sum, log] = await Promise.all([arena.gameSummary(gid), arena.gameLog(gid)])
      if (sum && log) {
        const ply = Number(q.get('ply') ?? 0)
        const g: Game = sum.preset === DEFAULT_PRESETS.jazir ? 'jazir' : 'jarmo'
        if (g !== game) { game = g; (main.querySelector(`[name=game][value=${g}]`) as HTMLInputElement).checked = true; history.replaceState(null, '', `#/bots?bot=${info.id}&tab=${tab}&game=${game}`) }
        setThink(replay(PRESETS[sum.preset], sum.first, log.moves, ply), tr('Partida da Arena, antes do lance {i}', 'Arena game, before move {i}', { i: ply + 1 }))
        think()
        return
      }
    }
    if (!thinkState || thinkState.rules !== PRESETS[preset()]) setThink(newGame(PRESETS[preset()], 'bottom'), tr('Posição inicial', 'Start position'))
    else setThink(thinkState, thinkSrc)
  }
  $('[data-t-start]').addEventListener('click', () => setThink(newGame(PRESETS[preset()], 'bottom'), tr('Posição inicial', 'Start position')))
  $('[data-t-sample]').addEventListener('click', async () => {
    const r = await ask<PositionRecord | null>({ op: 'sample', preset: preset(), seed: Date.now() })
    if (!r) return
    const k = Object.keys(r.turns)[0] as EntryKey
    const [turn, reenter] = k.split('-') as [Side, string?]
    setThink(stateOf(r.key, PRESETS[preset()], turn, reenter ? 'reenter-after' : 'move'), tr('Posição sorteada da tabela', 'Random table position'))
  })
  $('[data-t-key]').addEventListener('click', () => {
    const key = $<HTMLInputElement>('[name=t-key]').value.trim()
    const turn = (main.querySelector('[name=t-turn]:checked') as HTMLInputElement).value as Side
    try { setThink(stateOf(key, PRESETS[preset()], turn), tr('Chave {k}', 'Key {k}', { k: key })) } catch { $('[data-think-src]').textContent = tr('Chave inválida.', 'Invalid key.') }
  })

  // Um nó da árvore: lance, nota e, se houver, as respostas seguintes (details nativo para expandir)
  function nodeHtml(n: ThoughtNode, s: GameState, path: string[], chosen: boolean): string {
    const p = [...path, n.move]
    const label = `<span class="mv">${sideLabel(s.turn)} ${codeText(s, n.move)}</span>` +
      (info.id === 'b2' && n.n
        ? `<span class="sc">${+n.score.toFixed(1)}/${n.n} · ${pct(n.score, n.n)}</span><span class="bar" style="--w:${((100 * n.score) / n.n).toFixed(1)}%"></span>`
        : info.id === 'b0' ? `<span class="sc">${pct(1, n.n ?? 1)}</span>` : `<span class="sc">${n.score}</span>`)
    const cls = chosen ? ' class="chosen"' : ''
    if (!n.children?.length) return `<div class="leaf"${cls} data-path="${p.join(' ')}" tabindex="0">${label}</div>`
    const next = applyMove(s, codeMove(s, n.move))
    return `<details${cls}><summary data-path="${p.join(' ')}">${label}</summary>${n.children.map((c) => nodeHtml(c, next, p, false)).join('')}</details>`
  }
  async function think() {
    if (!thinkState) return
    if (thinkState.result) { $('[data-tree]').innerHTML = `<p class="meta">${tr('Partida encerrada nesta posição: nada a pensar.', 'Game over in this position: nothing to think.')}</p>`; return }
    const s = thinkState
    const btn = $<HTMLButtonElement>('[data-think]')
    btn.disabled = true
    $('[data-tree]').innerHTML = `<p class="meta">${tr('Pensando…', 'Thinking…')}</p>`
    try {
      const sims = Math.max(1, Number($<HTMLInputElement>('[name=t-sims]').value) || B2_SIMS)
      const depth = Math.max(1, Math.min(6, Number($<HTMLInputElement>('[name=t-depth]').value) || 3))
      const seed = Number($<HTMLInputElement>('[name=t-seed]').value) || 1
      const d = await ask<Decision>({ op: 'think', state: s, bot: info.id, sims, depth, seed })
      if (s !== thinkState) return
      const how = info.id === 'b2'
        ? tr('Cada lance com pontos/simulações de quem joga o lance. Abra um lance para ver as respostas que mais saíram nas simulações e como cada ramo terminou.', 'Each move with points/simulations for the side that plays it. Open a move to see the replies that came up most in the simulations and how each branch ended.')
        : info.id === 'b1' ? tr('Cada lance com a nota b1 da posição seguinte, do ponto de vista de quem joga.', 'Each move with the b1 score of the next position, from the mover’s view.')
          : tr('Todos os lances têm a mesma chance.', 'Every move has the same chance.')
      $('[data-tree]').innerHTML = `<p class="stats">${tr('{b} escolheu {m}', '{b} chose {m}', { b: botCode(info.id), m: codeText(s, d.chosen) })}</p><p class="meta">${how}</p>` +
        d.candidates.map((c) => nodeHtml(c, s, [], c.move === d.chosen)).join('')
    } finally { btn.disabled = false }
  }
  $('[data-think]').addEventListener('click', think)
  // clicar num nó mostra no tabuleiro a posição depois daquela linha de lances
  $('[data-tree]').addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-path]')
    if (!el || !thinkState) return
    let s = thinkState
    const codes = el.dataset.path!.split(' ')
    for (const c of codes) s = applyMove(s, codeMove(s, c))
    for (const x of main.querySelectorAll('[data-path].here')) x.classList.remove('here')
    el.classList.add('here')
    showOn(s, codeNodes(codes.at(-1)!))
  })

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
  return { main, dispose() { lab.terminate() } }
}
