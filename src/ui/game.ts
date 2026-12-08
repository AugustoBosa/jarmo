import { tr } from '../i18n'
import { applyMove, campCount, legalMoves, score, timeout, type GameState, type Move, type Result } from '../engine/game'
import { opponent, type NodeId, type Side } from '../engine/board'
import { seriesWinner, totals, type Player } from '../engine/series'
import { elapsed, pause, press, start, tick } from '../clock'
import { isBotTurn, match, playerOf, presetOf, recordResult, startGame } from '../match'
import { BOTS } from '../bots/bot'
import { idbStore } from '../bots/store-idb'
import { loadSettings } from '../settings'
import { createBoard, type Target } from './board'
import { play, type SoundName } from './sound'
import { moveRows, resultText } from '../engine/notation'
import type { View } from '../main'

const sideLabel = (s: Side) => (s === 'top' ? tr('Cima', 'Top') : tr('Baixo', 'Bottom'))
const half = (n: number) => (n % 1 ? `${Math.floor(n) || ''}½` : String(n))
const fmt = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return ms < 10000 ? (ms / 1000).toFixed(1) : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
function reasonText(r: Result): string {
  const who = r.stuck ? `${match!.config.names[playerOf(r.stuck)]}` : ''
  switch (r.reason) {
    case 'all-in-camp': return tr('Todas as peças chegaram ao campo inimigo.', 'All pieces reached the enemy camp.')
    case 'no-moves': return tr('{who} ficou sem lance.', '{who} had no legal move.', { who })
    case 'repetition': return tr('Repetição: os dois repetiram o vai-e-volta.', 'Repetition by both players.')
    case 'loser-ended': return tr('Quem estava atrás encerrou a partida.', 'The trailing player ended the game.')
    case 'resigned': return tr('{who} desistiu.', '{who} resigned.', { who })
    case 'timeout': return tr('O tempo de {who} acabou.', '{who} ran out of time.', { who })
  }
}

export function gameView(): View {
  const main = document.createElement('main')
  if (!match) {
    main.className = 'page'
    main.innerHTML = `<div class="chest" style="max-width:560px"><h2>${tr('Nenhuma partida em andamento', 'No game in progress')}</h2><p class="lead">${tr('Prepare uma série para começar.', 'Set up a series to start.')}</p><p style="margin-top:16px"><a class="btn primary" href="#/novo">${tr('Nova série', 'New series')}</a></p></div>`
    return { main }
  }
  const m = match
  const settings = loadSettings()
  main.className = 'game'
  main.innerHTML = `
    <aside class="chest history"><h3>${tr('Lances', 'Moves')}</h3><div class="scroll"><table class="moves-table"></table></div></aside>
    <div class="board-area"></div>
    <div class="players">
      <section class="chest player top" data-side="top"></section>
      <section class="chest player bottom" data-side="bottom"></section>
    </div>
    <div class="actbar" aria-live="polite"></div>
    <dialog><h3>${tr('Desistir desta partida?', 'Resign this game?')}</h3><p class="meta"></p>
      <form method="dialog" class="actions"><button class="btn" value="no">${tr('Continuar jogando', 'Keep playing')}</button><button class="btn primary" value="yes">${tr('Desistir', 'Resign')}</button></form></dialog>`
  const slot = document.createElement('div')
  slot.className = 'slot'
  const area = main.querySelector<HTMLElement>('.board-area')!
  const dialog = main.querySelector('dialog')!
  let board = createBoard(m.rules.jasirEdge, onNode)
  area.append(board.svg)
  let selected: string | null = null
  let raf = 0
  let lastTick = 0

  const panels = { top: main.querySelector<HTMLElement>('.player.top')!, bottom: main.querySelector<HTMLElement>('.player.bottom')! }

  function act(mv: Move) {
    const before = m.state
    m.table.entry(before) // toda posição jogada entra na tabela de posições
    m.undo.push(before)
    m.state = applyMove(before, mv)
    selected = null
    if (m.clock) {
      if (m.state.result) m.clock = pause(m.clock, performance.now())
      else if (m.state.turn !== before.turn) m.clock = press(m.clock, performance.now())
    }
    render()
    const names: SoundName[] = []
    if (mv.kind === 'step') names.push(mv.capture ? 'capture' : 'move')
    if (mv.kind === 'reenter') names.push('reenter')
    if (mv.kind === 'skip-reentry') names.push('skip')
    if (mv.kind === 'step' && !before.pieces.find((p) => p.id === mv.pieceId)!.promoted && m.state.pieces.find((p) => p.id === mv.pieceId)!.promoted) names.push('promote')
    sfx(...names, ...endSounds())
  }

  const sfx = (...names: SoundName[]) => { if (settings.sound) play(...names) }
  // fim da partida (chamar depois do render, que registra o resultado na série)
  const endSounds = (): SoundName[] => !m.state.result ? [] : m.series.played.length >= m.series.games ? ['series'] : [m.state.result.winner ? 'end' : 'draw']

  function onNode(n: NodeId) {
    const s = m.state
    if (s.result || isBotTurn()) return
    const moves = legalMoves(s)
    const re = moves.find((x) => x.kind === 'reenter' && x.to === n)
    if (re) return act(re)
    const step = moves.find((x) => x.kind === 'step' && x.pieceId === selected && x.to === n)
    if (step) return act(step)
    const own = s.pieces.find((p) => p.status === 'board' && p.at === n && p.owner === s.turn)
    selected = own && moves.some((x) => x.kind === 'step' && x.pieceId === own.id) ? (selected === own.id ? null : own.id) : null
    if (selected) sfx('select')
    render()
  }

  function resign() {
    dialog.querySelector('.meta')!.textContent = tr('{name} perde esta partida; a série continua.', '{name} loses this game; the series goes on.', { name: m.config.names[playerOf(m.state.turn)] })
    dialog.returnValue = ''
    dialog.showModal()
  }
  dialog.addEventListener('close', () => { if (dialog.returnValue === 'yes') act({ kind: 'resign' }) })

  function panel(side: Side, s: GameState) {
    const el = panels[side]
    const active = !s.result && s.turn === side
    const p: Player = playerOf(side)
    const moves = active ? legalMoves(s) : []
    const off = s.pieces.filter((x) => x.owner === side && x.status === 'off').length
    const dead = s.pieces.filter((x) => x.owner === side && x.status === 'dead').length
    const first = s.history.length ? s.history[0].side === side : s.turn === side
    el.classList.toggle('active', active)
    const hint = !active ? '' : s.phase === 'reenter-after'
      ? tr('Toque numa casa marcada da sua fileira inicial para repor uma peça, ou não reponha e mantenha a promovida.', 'Tap a marked square on your home row to re-enter a piece, or skip and keep the promoted one.')
      : moves.some((x) => x.kind === 'reenter')
        ? tr('Mova uma peça ou reponha uma peça fora (gasta a vez).', 'Move a piece or re-enter one (costs the turn).')
        : selected ? tr('Toque um destino marcado.', 'Tap a marked destination.') : tr('Toque uma peça sua.', 'Tap one of your pieces.')
    el.innerHTML = `
      <div class="head"><div class="name"><i></i>${m.config.names[p]}</div>${m.clock ? `<div class="clock" data-clock="${side}">--:--</div>` : ''}</div>
      <p class="meta">${sideLabel(side)}${first ? ' · ' + tr('começou', 'started') : ''}${active ? ` · <b>${tr('sua vez', 'your turn')}</b>` : ''}</p>
      <div class="orn"></div>
      <p class="stats"><span>${tr('no campo inimigo: {n}', 'in enemy camp: {n}', { n: campCount(s, side) })}</span><span>${tr('pontos: {n}', 'points: {n}', { n: score(s)[side] })}</span></p>
      <div class="off">${'<i></i>'.repeat(off)}${'<i class="dead"></i>'.repeat(dead)}<span>${off ? tr('{n} fora do tabuleiro', '{n} off the board', { n: off }) : ''}${dead ? (off ? ' · ' : '') + tr('{n} fora do jogo', '{n} out of the game', { n: dead }) : ''}</span></div>
      <p class="hint">${hint}</p>
      <div class="actions"></div>`
    if (active && isBotTurn()) {
      const thinking = tr('O bot está pensando…', 'The bot is thinking…')
      el.querySelector('.hint')!.textContent = thinking
      main.querySelector('.actbar')!.innerHTML = `<span>${thinking}</span>`
    }
    if (!active || isBotTurn()) return
    const bar = main.querySelector('.actbar')!
    bar.innerHTML = `<span>${hint}</span><div class="actions"></div>`
    const targets = [el.querySelector('.actions')!, bar.querySelector('.actions')!]
    const btn = (label: string, cls: string, fn: () => void, disabled = false) => {
      for (const actions of targets) { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.disabled = disabled; b.addEventListener('click', fn); actions.append(b) }
    }
    if (moves.some((x) => x.kind === 'skip-reentry')) btn(tr('Não repor', 'Skip re-entry'), 'lacquer', () => act({ kind: 'skip-reentry' }))
    // contra bot, desfaz até voltar à vez da pessoa
    if (!m.clock) btn(tr('Desfazer', 'Undo'), '', () => { do m.state = m.undo.pop()!; while (m.config.bot && m.undo.length && playerOf(m.state.turn) === 'B'); selected = null; render(); sfx('undo') }, !m.undo.length)
    if (moves.some((x) => x.kind === 'end-game')) btn(tr('Encerrar partida', 'End game'), '', () => act({ kind: 'end-game' }))
    btn(tr('Desistir', 'Resign'), 'lacquer', resign)
  }

  function history(s: GameState) {
    const rows = moveRows(s)
    const firstSide: Side = s.history[0]?.side ?? s.turn
    const head = (side: Side) => `<th><span class="dotc ${side}"></span>${m.config.names[playerOf(side)]}</th>`
    const cell = (texts: string[], last: boolean) => `<td${last ? ' class="now"' : ''}>${texts.join(' ')}</td>`
    const lastRow = rows.length - 1
    const lastInSecond = rows.length > 0 && rows[lastRow].second.length > 0
    const body = rows.map((r, i) => `<tr><td class="n">${r.n}.</td>${cell(r.first, i === lastRow && !lastInSecond)}${cell(r.second, i === lastRow && lastInSecond)}</tr>`).join('')
    const res = s.result ? `<tr><td></td><td colspan="2" class="res">${resultText(s.result)}</td></tr>` : ''
    const table = main.querySelector('.moves-table')!
    table.innerHTML = `<thead><tr><th></th>${head(firstSide)}${head(opponent(firstSide))}</tr></thead><tbody>${body || `<tr><td></td><td colspan="2" class="empty">${tr('Nenhum lance ainda.', 'No moves yet.')}</td></tr>`}${res}</tbody>`
    const sc = main.querySelector('.history .scroll')!
    sc.scrollTop = sc.scrollHeight
  }

  function seriesSlot() {
    const t = totals(m.series)
    const n = m.series.games
    const done = m.series.played.length
    const cur = Math.min(done + (m.recorded ? 0 : 1), n)
    const r = 19, c = 22
    const sectors = Array.from({ length: n }, (_, i) => {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2
      const large = a1 - a0 > Math.PI ? 1 : 0
      const d = n === 1 ? `M${c} ${c - r}A${r} ${r} 0 1 1 ${c - 0.01} ${c - r}Z` : `M${c} ${c}L${c + r * Math.cos(a0)} ${c + r * Math.sin(a0)}A${r} ${r} 0 ${large} 1 ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)}Z`
      const fill = i < done ? 'var(--on-lacquer)' : i === done && !m.recorded ? 'var(--yellow)' : 'transparent'
      return `<path class="sector" d="${d}" fill="${fill}" opacity="${i < done ? 0.55 : 1}"/>`
    }).join('')
    const spokes = n > 1 ? Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return `<path d="M${c} ${c}L${c + r * Math.cos(a)} ${c + r * Math.sin(a)}" stroke="var(--on-lacquer)" stroke-width="2"/>` }).join('') : ''
    slot.innerHTML = `<svg class="toono" viewBox="0 0 44 44" aria-hidden="true">${sectors}${spokes}<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--on-lacquer)" stroke-width="3"/></svg>
      <span>${tr('Partida {i} de {n}', 'Game {i} of {n}', { i: cur, n })}</span>
      <span><span class="names">${m.config.names.A} </span><span class="ini">A </span><b class="score-a">${half(t.A.score)}</b> · <b class="score-b">${half(t.B.score)}</b><span class="names"> ${m.config.names.B}</span><span class="ini"> B</span></span>
      <small>${tr('pontos {a} · {b}', 'points {a} · {b}', { a: t.A.points, b: t.B.points })}</small>`
  }

  function overlay(s: GameState) {
    area.querySelector('.over')?.remove()
    if (s.result) main.querySelector('.actbar')!.replaceChildren()
    if (!s.result) return
    recordResult()
    m.table.entry(s)
    m.table.flush(idbStore(presetOf(m.config))).catch((e) => console.warn('[jarmo] tabela de posições', e))
    const r = s.result
    if (r.reason === 'no-moves') console.warn('[jarmo] no-moves', JSON.stringify(s))
    const winner = r.winner ? m.config.names[playerOf(r.winner)] : null
    const more = m.series.played.length < m.series.games
    const t = totals(m.series)
    const sw = seriesWinner(m.series)
    const over = document.createElement('div')
    over.className = 'over'
    over.innerHTML = `
      <h2>${winner ? tr('{w} venceu', '{w} wins', { w: winner }) : tr('Empate', 'Draw')}</h2>
      <p class="lead">${reasonText(r)}</p>
      <p>${tr('Pontos da partida: {a} {pa} · {b} {pb}', 'Game points: {a} {pa} · {b} {pb}', { a: m.config.names.A, pa: r.points[m.aSide], b: m.config.names.B, pb: r.points[opponent(m.aSide)] })}</p>
      ${more ? '' : `<h3>${sw ? tr('{w} vence a série', '{w} wins the series', { w: m.config.names[sw] }) : tr('Série empatada', 'Series tied')}</h3>
        <p>${m.config.names.A} ${half(t.A.score)} (${t.A.points} ${tr('pts', 'pts')}) · ${m.config.names.B} ${half(t.B.score)} (${t.B.points} ${tr('pts', 'pts')})</p>`}
      <div class="actions"></div>`
    const actions = over.querySelector('.actions')!
    if (more) {
      const b = document.createElement('button'); b.className = 'btn primary big'; b.textContent = tr('Próxima partida', 'Next game')
      b.addEventListener('click', () => { startGame(); board.svg.remove(); board = createBoard(m.rules.jasirEdge, onNode); area.append(board.svg); startClock(); render(); sfx('start') })
      actions.append(b)
    } else {
      actions.insertAdjacentHTML('beforeend', `<a class="btn primary big" href="#/novo">${tr('Nova série', 'New series')}</a><a class="btn big" href="#/">${tr('Início', 'Home')}</a>`)
    }
    area.append(over)
  }

  function render() {
    const s = m.state
    if (s.result) recordResult() // antes do placar, para a série já contar esta partida
    const moves = s.result ? [] : legalMoves(s)
    const targets: Target[] = []
    if (settings.showTargets || s.phase === 'reenter-after') {
      for (const x of moves) {
        if (x.kind === 'reenter') targets.push({ to: x.to, kind: 'reenter' })
        if (x.kind === 'step' && x.pieceId === selected) targets.push({ to: x.to, kind: x.capture ? 'capture' : 'step' })
      }
    } else for (const x of moves) if (x.kind === 'reenter') targets.push({ to: x.to, kind: 'reenter' })
    const lastMove = [...s.history].reverse().find((h) => h.move.kind === 'step')?.move
    const movable = [...new Set(moves.flatMap((x) => (x.kind === 'step' ? [x.pieceId] : [])))]
    const flip = settings.rotate && s.turn === 'top' && !s.result
    main.classList.toggle('flipped', flip)
    board.update(s, {
      selected,
      from: s.pieces.find((p) => p.id === selected)?.at ?? null,
      targets,
      last: lastMove && lastMove.kind === 'step' ? [lastMove.from, lastMove.to] : [],
      flip,
      movable,
    })
    panel('top', s)
    panel('bottom', s)
    history(s)
    seriesSlot()
    overlay(s)
    if (isBotTurn() && !botTimer) botTimer = window.setTimeout(botMove, 450)
  }

  // lance do bot com uma pausa curta, para a pessoa ver o tabuleiro mudar
  let botTimer = 0
  function botMove() {
    botTimer = 0
    if (isBotTurn()) act(BOTS[m.config.bot!].pick(m.state, m.table, m.rand))
  }

  function startClock() {
    if (m.clock && !m.state.result && !m.clock.running) m.clock = start(m.clock, m.state.turn, performance.now())
  }
  function loop() {
    if (m.clock) {
      const now = performance.now()
      if (m.clock.running && !m.state.result) {
        m.clock = tick(m.clock, now)
        if (m.clock.flagged) { m.state = timeout(m.state, m.clock.flagged); render(); sfx(...endSounds()) }
      }
      const t = elapsed(m.clock, now)
      // tique a cada segundo nos últimos 10 s de quem está jogando
      const run = m.clock.running
      const sec = run && !m.state.result ? Math.ceil(t[run] / 1000) : 0
      if (sec > 0 && sec <= 10 && sec !== lastTick) sfx(sec <= 5 ? 'tickFinal' : 'tick')
      lastTick = sec
      for (const side of ['top', 'bottom'] as Side[]) {
        const e = main.querySelector<HTMLElement>(`[data-clock="${side}"]`)
        if (e) { e.textContent = fmt(t[side]); e.classList.toggle('low', t[side] < 20000) }
      }
    }
    raf = requestAnimationFrame(loop)
  }
  // aba escondida pausa o relógio
  const onVis = () => {
    if (!m.clock || m.state.result) return
    if (document.hidden) m.clock = pause(m.clock, performance.now())
    else startClock()
  }
  document.addEventListener('visibilitychange', onVis)

  startClock()
  render()
  if (!m.state.history.length && !m.state.result) sfx('start')
  raf = requestAnimationFrame(loop)
  return {
    main, slot,
    dispose() { cancelAnimationFrame(raf); clearTimeout(botTimer); document.removeEventListener('visibilitychange', onVis); if (m.clock && !m.state.result) m.clock = pause(m.clock, performance.now()) },
  }
}
