import type { NodeId, Side } from './engine/board'
import { applyMove, legalMoves, newGame, type GameState, type Move, type PieceStatus } from './engine/game'
import { PRESETS, type PresetId } from './engine/rules'
import { renderBoard } from './ui/boardView'
import { tr } from './i18n'

const LABEL: Record<PresetId, string> = {
  'jarmo-oca': tr('Jarmo (ocastudios)', 'Jarmo (ocastudios)'),
  'jarmo-brainking': tr('Jarmo (BrainKing)', 'Jarmo (BrainKing)'),
  'jarmo-hidden': tr('Jarmo (Hidden History)', 'Jarmo (Hidden History)'),
  'jarmo-bead': tr('Jarmo (BEAD)', 'Jarmo (BEAD)'),
  'jarmo-ludos': tr('Jarmo (LUDOS)', 'Jarmo (LUDOS)'),
  'jasir-oca': tr('Jazir (ocastudios)', 'Jazir (ocastudios)'),
  'jasir-hidden': tr('Jazir (Hidden History)', 'Jazir (Hidden History)'),
  'jasyr-ludos': tr('Jazir (LUDOS "Jasyr")', 'Jazir (LUDOS "Jasyr")'),
}
const REASON: Record<string, string> = {
  'all-in-camp': tr('todas as peças no campo inimigo', 'all pieces in enemy camp'),
  'no-moves': tr('jogador sem lance', 'player without moves'),
  repetition: tr('repetição', 'repetition'),
  'loser-ended': tr('encerrado por quem perdia', 'ended by the losing side'),
}

const sideShort = (s: Side) => (s === 'top' ? tr('Cima', 'Top') : tr('Baixo', 'Bottom'))
const sideName = (s: Side) =>
  s === 'top' ? `${sideShort(s)} (${tr('azul', 'blue')})` : `${sideShort(s)} (${tr('âmbar', 'amber')})`

function describe(side: Side, m: Move): string {
  const who = sideShort(side)
  switch (m.kind) {
    case 'step': return `${who}: ${m.from}${m.capture ? '×' : '→'}${m.to}`
    case 'reenter': return `${who}: ${tr('repõe em', 're-enters at')} ${m.to}`
    case 'skip-reentry': return `${who}: ${tr('pula a reposição', 'skips re-entry')}`
    case 'end-game': return `${who}: ${tr('encerra a partida', 'ends the game')}`
  }
}

function select<T extends string>(values: T[], label: (v: T) => string, aria: string): HTMLSelectElement {
  const sel = document.createElement('select')
  sel.setAttribute('aria-label', aria)
  for (const v of values) sel.add(new Option(label(v), v))
  return sel
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button')
  b.textContent = label
  b.addEventListener('click', onClick)
  return b
}

const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
svg.id = 'board'
const panel = document.createElement('div')
panel.id = 'panel'
document.querySelector<HTMLDivElement>('#app')!.append(svg, panel)

const presetSel = select(Object.keys(PRESETS) as PresetId[], (id) => LABEL[id], tr('Regras', 'Rules'))
const firstSel = select<Side>(['bottom', 'top'], sideName, tr('Quem começa', 'Who starts'))
const newBtn = button(tr('Novo jogo', 'New game'), () => startGame())
const statusEl = document.createElement('div')
const undoBtn = button(tr('Desfazer', 'Undo'), () => undo())
const skipBtn = button(tr('Pular reposição', 'Skip re-entry'), () => playKind('skip-reentry'))
const endBtn = button(tr('Encerrar partida', 'End game'), () => playKind('end-game'))
const historyEl = document.createElement('ol')
panel.append(presetSel, firstSel, newBtn, statusEl, undoBtn, skipBtn, endBtn, historyEl)

interface Screen { state: GameState; undo: GameState[]; selected: string | null }
const scr: Screen = { state: newGame(PRESETS[presetSel.value as PresetId], firstSel.value as Side), undo: [], selected: null }

function startGame() {
  scr.state = newGame(PRESETS[presetSel.value as PresetId], firstSel.value as Side)
  scr.undo = []
  scr.selected = null
  render()
}

function play(m: Move) {
  scr.undo.push(scr.state)
  scr.state = applyMove(scr.state, m)
  scr.selected = null
  if (scr.state.result?.reason === 'no-moves') console.warn('[jarmo] no-moves', JSON.stringify(scr.state))
  render()
}

function playKind(kind: 'skip-reentry' | 'end-game') {
  const m = legalMoves(scr.state).find((x) => x.kind === kind)
  if (m) play(m)
}

function undo() {
  const prev = scr.undo.pop()
  if (!prev) return
  scr.state = prev
  scr.selected = null
  render()
}

function onNode(n: NodeId) {
  const s = scr.state
  const moves = legalMoves(s)
  const reenter = moves.find((m) => m.kind === 'reenter' && m.to === n)
  if (reenter) return play(reenter)
  const step = moves.find((m) => m.kind === 'step' && m.pieceId === scr.selected && m.to === n)
  if (step) return play(step)
  const own = s.pieces.find((p) => p.status === 'board' && p.at === n && p.owner === s.turn)
  scr.selected = own && moves.some((m) => m.kind === 'step' && m.pieceId === own.id) ? own.id : null
  render()
}

function statusLines(s: GameState): string[] {
  const count = (side: Side, st: PieceStatus) => s.pieces.filter((p) => p.owner === side && p.status === st).length
  const lines: string[] = []
  if (s.result) {
    const r = s.result
    lines.push(`<strong>${tr('Fim de partida', 'Game over')}</strong>`)
    lines.push(`${tr('Motivo', 'Reason')}: ${REASON[r.reason] ?? r.reason}`)
    lines.push(r.winner ? tr('Vencedor: {w}', 'Winner: {w}', { w: sideName(r.winner) }) : tr('Empate', 'Draw'))
    lines.push(`${tr('Pontos', 'Points')}: ${sideShort('top')} ${r.points.top} · ${sideShort('bottom')} ${r.points.bottom}`)
  } else {
    lines.push(tr('Vez de: {w}', 'Turn of: {w}', { w: sideName(s.turn) }))
    if (s.phase !== 'move') {
      lines.push(tr('Escolha uma casa da sua fileira inicial para repor uma peça', 'Choose a square on your home row to re-enter a piece'))
    }
  }
  for (const side of ['top', 'bottom'] as Side[]) {
    lines.push(`${sideName(side)}: ${count(side, 'off')} ${tr('fora', 'off')}, ${count(side, 'dead')} ${tr('mortas', 'dead')}`)
  }
  return lines
}

function render() {
  const s = scr.state
  const moves = legalMoves(s)
  const targets: NodeId[] = []
  for (const m of moves) {
    if (m.kind === 'reenter' || (m.kind === 'step' && m.pieceId === scr.selected)) targets.push(m.to)
  }
  renderBoard(svg, s, scr.selected, targets, onNode)

  statusEl.innerHTML = statusLines(s).map((l) => `<p>${l}</p>`).join('')
  undoBtn.disabled = scr.undo.length === 0
  skipBtn.hidden = !moves.some((m) => m.kind === 'skip-reentry')
  endBtn.hidden = !moves.some((m) => m.kind === 'end-game')
  historyEl.replaceChildren(
    ...s.history.map(({ side, move }) => {
      const li = document.createElement('li')
      li.textContent = describe(side, move)
      return li
    }),
  )
}

render()
