import { opponent, type NodeId, type Side } from './engine/board'
import { applyMove, campCount, legalMoves, newGame, score, type GameState, type Move, type PieceStatus } from './engine/game'
import { rng } from './engine/rng'
import { PRESETS, type PresetId, type RuleConfig } from './engine/rules'
import { newSeries, nextGame, recordGame, totals, type Series } from './engine/series'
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
const CUSTOM = tr('Personalizado', 'Custom')
const REASON: Record<string, string> = {
  'all-in-camp': tr('todas as peças no campo inimigo', 'all pieces in enemy camp'),
  'no-moves': tr('jogador sem lance', 'player without moves'),
  repetition: tr('repetição', 'repetition'),
  'loser-ended': tr('encerrado por quem perdia', 'ended by the losing side'),
}
const FLAG: Record<keyof RuleConfig, string> = {
  movement: tr('Movimento', 'Movement'),
  jasirEdge: tr('Aresta do Jazir 21—22', 'Jazir edge 21—22'),
  promotion: tr('Promoção', 'Promotion'),
  capturedCommon: tr('Capturada comum', 'Captured (common)'),
  capturedPromoted: tr('Capturada promovida', 'Captured (promoted)'),
  reentry: tr('Reposição', 'Re-entry'),
  reentryOptional: tr('Reposição opcional', 'Optional re-entry'),
  campCapturable: tr('Campo inimigo capturável', 'Enemy camp capturable'),
  homeRowProtected: tr('Fileira inicial protegida', 'Home row protected'),
  repetition: tr('Repetição', 'Repetition'),
  loserMayEnd: tr('Perdedor pode encerrar', 'Loser may end'),
  scoring: tr('Pontuação', 'Scoring'),
  winnerBy: tr('Vencedor por', 'Winner by'),
  tiebreak: tr('Desempate', 'Tiebreak'),
  seriesGames: tr('Partidas na série', 'Games in series'),
}
// escolhas dos selects do formulario personalizado (valores = identificadores do motor)
const CHOICES: Partial<Record<keyof RuleConfig, string[]>> = {
  movement: ['any', 'forward-or-side', 'forward-or-side-unless-promoted'],
  promotion: ['on-capture', 'on-capture-outside-camp'],
  capturedCommon: ['off', 'dead'],
  capturedPromoted: ['off', 'dead'],
  reentry: ['promoted-in-camp', 'turn-cost', 'none'],
  scoring: ['2-1', 'living-winner', 'none'],
  winnerBy: ['points', 'camp-count', 'ender'],
  tiebreak: ['draw', 'more-in-camp'],
  seriesGames: ['2', '4', '6'],
}
const BOOLS: (keyof RuleConfig)[] = ['jasirEdge', 'reentryOptional', 'campCapturable', 'homeRowProtected', 'loserMayEnd']

const sideShort = (s: Side) => (s === 'top' ? tr('Cima', 'Top') : tr('Baixo', 'Bottom'))
const sideName = (s: Side) =>
  s === 'top' ? `${sideShort(s)} (${tr('azul', 'blue')})` : `${sideShort(s)} (${tr('âmbar', 'amber')})`

function fmt(v: unknown): string {
  if (typeof v === 'boolean') return v ? tr('sim', 'yes') : tr('não', 'no')
  if (typeof v === 'object' && v !== null) {
    const r = v as { kind: string; moves?: number }
    return r.moves ? `${r.kind} (${r.moves})` : r.kind
  }
  return String(v)
}

function describe(side: Side, m: Move): string {
  const who = sideShort(side)
  switch (m.kind) {
    case 'step': return `${who}: ${m.from}${m.capture ? '×' : '→'}${m.to}`
    case 'reenter': return `${who}: ${tr('repõe em', 're-enters at')} ${m.to}`
    case 'skip-reentry': return `${who}: ${tr('pula a reposição', 'skips re-entry')}`
    case 'end-game': return `${who}: ${tr('encerra a partida', 'ends the game')}`
  }
}

function select(values: string[], label: (v: string) => string): HTMLSelectElement {
  const sel = document.createElement('select')
  for (const v of values) sel.add(new Option(label(v), v))
  return sel
}

function labelled(text: string, control: HTMLElement): HTMLLabelElement {
  const l = document.createElement('label')
  l.append(text, ' ', control)
  return l
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement('button')
  b.textContent = label
  b.addEventListener('click', onClick)
  return b
}

function details(title: string, body: HTMLElement, open: boolean): HTMLDetailsElement {
  const d = document.createElement('details')
  d.open = open
  const s = document.createElement('summary')
  s.textContent = title
  d.append(s, body)
  return d
}

const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
svg.id = 'board'
const panel = document.createElement('div')
panel.id = 'panel'
document.querySelector<HTMLDivElement>('#app')!.append(svg, panel)

const presetSel = select([...Object.keys(PRESETS), 'custom'], (v) => (v === 'custom' ? CUSTOM : LABEL[v as PresetId]))
const flipCb = document.createElement('input')
flipCb.type = 'checkbox'
flipCb.addEventListener('change', () => render())
const customBox = document.createElement('div')
const customDetails = details(CUSTOM, customBox, true)
customDetails.hidden = true
const newBtn = button(tr('Novo jogo', 'New game'), () => newSeriesAndGame())
const statusEl = document.createElement('div')
const undoBtn = button(tr('Desfazer', 'Undo'), () => undo())
const skipBtn = button(tr('Pular reposição', 'Skip re-entry'), () => playKind('skip-reentry'))
const endBtn = button(tr('Encerrar partida', 'End game'), () => playKind('end-game'))
const nextBtn = button(tr('Próxima partida', 'Next game'), () => startNext())
const historyEl = document.createElement('ol')
const rulesList = document.createElement('ul')
panel.append(
  labelled(tr('Regras', 'Rules'), presetSel),
  customDetails,
  labelled(tr('Girar tabuleiro a cada turno', 'Rotate board every turn'), flipCb),
  newBtn,
  statusEl,
  undoBtn,
  skipBtn,
  endBtn,
  nextBtn,
  historyEl,
  details(tr('Regras ativas', 'Active rules'), rulesList, false),
)

interface Screen {
  rules: RuleConfig // regras da série em andamento
  custom: RuleConfig // formulario personalizado (vale no proximo Novo jogo)
  presetBefore: PresetId // preset escolhido antes de ir para 'personalizado'
  series: Series
  aSide: Side // lado do jogador A no jogo atual
  state: GameState
  undo: GameState[]
  selected: string | null
}
const scr: Screen = {
  rules: structuredClone(PRESETS['jarmo-oca']),
  custom: structuredClone(PRESETS['jarmo-oca']),
  presetBefore: 'jarmo-oca',
  series: newSeries(2, () => 0.5),
  aSide: 'bottom',
  state: newGame(PRESETS['jarmo-oca'], 'bottom'),
  undo: [],
  selected: null,
}

function setFlag(key: keyof RuleConfig, value: unknown): void {
  Object.assign(scr.custom, { [key]: value })
}

function choiceRow(key: keyof RuleConfig, choices: string[], current: string): HTMLLabelElement {
  const sel = select(choices, (v) => v)
  sel.value = current
  sel.addEventListener('change', () => setFlag(key, key === 'seriesGames' ? Number(sel.value) : sel.value))
  return labelled(FLAG[key], sel)
}

function boolRow(key: keyof RuleConfig, current: boolean): HTMLLabelElement {
  const cb = document.createElement('input')
  cb.type = 'checkbox'
  cb.checked = current
  cb.addEventListener('change', () => setFlag(key, cb.checked))
  return labelled(FLAG[key], cb)
}

function repetitionRow(): HTMLDivElement {
  const c = scr.custom
  const kind = select(['none', 'block', 'ends-game'], (v) => v)
  kind.value = c.repetition.kind
  const moves = document.createElement('input')
  moves.type = 'number'
  moves.min = '1'
  moves.value = String(c.repetition.kind === 'none' ? 4 : c.repetition.moves)
  const update = () =>
    setFlag(
      'repetition',
      kind.value === 'none'
        ? { kind: 'none' }
        : { kind: kind.value as 'block' | 'ends-game', moves: Math.max(1, Number(moves.value) || 1) },
    )
  kind.addEventListener('change', update)
  moves.addEventListener('change', update)
  const wrap = document.createElement('div')
  wrap.append(`${FLAG.repetition} `, kind, ' ', moves)
  return wrap
}

function buildCustomForm(): void {
  const c = scr.custom
  const rows: HTMLElement[] = []
  for (const key of Object.keys(FLAG) as (keyof RuleConfig)[]) {
    const choices = CHOICES[key]
    if (key === 'repetition') rows.push(repetitionRow())
    else if (choices) rows.push(choiceRow(key, choices, String(c[key])))
    else if (BOOLS.includes(key)) rows.push(boolRow(key, c[key] as boolean))
  }
  customBox.replaceChildren(...rows)
}

presetSel.addEventListener('change', () => {
  if (presetSel.value === 'custom') {
    scr.custom = structuredClone(PRESETS[scr.presetBefore])
    buildCustomForm()
    customDetails.hidden = false
  } else {
    scr.presetBefore = presetSel.value as PresetId
    customDetails.hidden = true
  }
})

// Novo jogo: abre uma série nova com as regras escolhidas agora
function newSeriesAndGame() {
  scr.rules = structuredClone(presetSel.value === 'custom' ? scr.custom : PRESETS[presetSel.value as PresetId])
  scr.series = newSeries(scr.rules.seriesGames, rng(Date.now()))
  startNext()
}

// Comeca o proximo jogo da serie (o chamador garante que ainda ha jogo)
function startNext() {
  const ng = nextGame(scr.series)
  if (!ng) return
  scr.aSide = ng.aSide
  scr.state = newGame(scr.rules, ng.first)
  scr.undo = []
  scr.selected = null
  render()
}

function play(m: Move) {
  scr.undo.push(scr.state)
  scr.state = applyMove(scr.state, m)
  scr.selected = null
  // so ha um resultado por jogo: o desfazer fica desligado depois do fim
  if (scr.state.result) {
    scr.series = recordGame(scr.series, scr.aSide, scr.state.result)
    if (scr.state.result.reason === 'no-moves') console.warn('[jarmo] no-moves', JSON.stringify(scr.state))
  }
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

function seriesText(): string {
  const s = scr.series
  const t = totals(s)
  const i = Math.min(s.played.length + 1, s.games)
  return tr(
    'Série: jogo {i} de {n} · A: {ap} pts ({av} vitórias) · B: {bp} pts ({bv} vitórias)',
    'Series: game {i} of {n} · A: {ap} pts ({av} wins) · B: {bp} pts ({bv} wins)',
    { i, n: s.games, ap: t.A.points, av: t.A.wins, bp: t.B.points, bv: t.B.wins },
  )
}

function statusLines(s: GameState): string[] {
  const count = (side: Side, st: PieceStatus) => s.pieces.filter((p) => p.owner === side && p.status === st).length
  const lines: string[] = []
  if (s.result) {
    const r = s.result
    lines.push(`<strong>${tr('Fim da partida', 'Game over')}</strong>`)
    lines.push(`${tr('Motivo', 'Reason')}: ${REASON[r.reason] ?? r.reason}`)
    lines.push(r.winner ? tr('Vencedor: {w}', 'Winner: {w}', { w: sideName(r.winner) }) : tr('Empate', 'Draw'))
    lines.push(`${tr('Pontos da partida', 'Game points')}: ${sideShort('top')} ${r.points.top} · ${sideShort('bottom')} ${r.points.bottom}`)
  } else {
    lines.push(tr('Vez de: {w}', 'Turn of: {w}', { w: sideName(s.turn) }))
    if (s.phase !== 'move') {
      lines.push(tr('Escolha uma casa da sua fileira inicial para repor uma peça', 'Choose a square on your home row to re-enter a piece'))
    }
  }
  const sc = score(s)
  lines.push(`${tr('Pontos agora', 'Points now')}: ${sideShort('top')} ${sc.top} · ${sideShort('bottom')} ${sc.bottom}`)
  lines.push(
    `${tr('no campo', 'in camp')}: ${sideShort('top')} ${campCount(s, 'top')} · ${sideShort('bottom')} ${campCount(s, 'bottom')}`,
  )
  for (const side of ['top', 'bottom'] as Side[]) {
    lines.push(
      `${sideName(side)}: ${tr('fora: {n} (podem voltar)', 'off: {n} (can return)', { n: count(side, 'off') })} · ` +
        tr('mortas: {n}', 'dead: {n}', { n: count(side, 'dead') }),
    )
  }
  lines.push(seriesText())
  lines.push(tr('Jogador A joga de {s}', 'Player A plays from {s}', { s: sideName(scr.aSide) }))
  lines.push(tr('Jogador B joga de {s}', 'Player B plays from {s}', { s: sideName(opponent(scr.aSide)) }))
  if (s.result && nextGame(scr.series) === null) lines.push(`<strong>${tr('Série encerrada', 'Series over')}</strong>`)
  return lines
}

function render() {
  const s = scr.state
  const moves = legalMoves(s)
  const targets: NodeId[] = []
  for (const m of moves) {
    if (m.kind === 'reenter' || (m.kind === 'step' && m.pieceId === scr.selected)) targets.push(m.to)
  }
  renderBoard(svg, s, scr.selected, targets, onNode, flipCb.checked && s.turn === 'top')

  statusEl.innerHTML = statusLines(s).map((l) => `<p>${l}</p>`).join('')
  undoBtn.disabled = s.result !== null || scr.undo.length === 0
  skipBtn.hidden = !moves.some((m) => m.kind === 'skip-reentry')
  endBtn.hidden = !moves.some((m) => m.kind === 'end-game')
  nextBtn.hidden = !(s.result && nextGame(scr.series) !== null)
  historyEl.replaceChildren(
    ...s.history.map(({ side, move }) => {
      const li = document.createElement('li')
      li.textContent = describe(side, move)
      return li
    }),
  )
  rulesList.replaceChildren(
    ...(Object.keys(FLAG) as (keyof RuleConfig)[]).map((k) => {
      const li = document.createElement('li')
      li.textContent = `${FLAG[k]}: ${fmt(scr.rules[k])}`
      return li
    }),
  )
}

newSeriesAndGame()
