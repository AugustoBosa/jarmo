// Tabuleiro no estilo do Jarmo da Mitra (MDF, linhas finas, casas em círculo, nós ulzii nas pontas).
// As peças são nós persistentes movidos por transform: a mudança de casa vira deslize via CSS.
import { NODES, EDGES, JASIR_EDGES, rowOf, colOf, type NodeId } from '../engine/board'
import type { GameState } from '../engine/game'
import { square } from '../engine/notation'
import { tr } from '../i18n'
import { loadSettings } from '../settings'
import { play } from './sound'

const NS = 'http://www.w3.org/2000/svg'
function el(tag: string, attrs: Record<string, string | number>, parent?: Element): SVGElement {
  const e = document.createElementNS(NS, tag) as SVGElement
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  parent?.appendChild(e)
  return e
}
export const pos = (n: NodeId) => ({ x: 60 + colOf(n) * 120, y: 60 + rowOf(n) * 120 })

export interface Target { to: NodeId; kind: 'step' | 'capture' | 'reenter' }
export interface BoardUi { selected: string | null; from: NodeId | null; targets: Target[]; last: NodeId[]; flip: boolean; movable: string[] }

export interface BoardView { svg: SVGSVGElement; update(s: GameState, ui: BoardUi): void }

function ulzii(x: number, y: number, g: Element) {
  el('rect', { x: x - 9, y: y - 9, width: 18, height: 18, transform: `rotate(45 ${x} ${y})`, class: 'orn-svg' }, g)
  el('rect', { x: x - 4, y: y - 4, width: 8, height: 8, transform: `rotate(45 ${x} ${y})`, class: 'orn-svg' }, g)
  el('path', { d: `M${x - 13} ${y}h-6M${x + 13} ${y}h6`, class: 'orn-svg' }, g)
}

// rótulo lido pelo leitor de tela: casa, peça e se é destino
function nodeLabel(n: NodeId, s: GameState, ui: BoardUi): string {
  const p = s.pieces.find((x) => x.at === n && x.status === 'board')
  const parts = [square(n)]
  if (p) parts.push((p.owner === 'top' ? tr('peça de Cima', 'Top piece') : tr('peça de Baixo', 'Bottom piece')) + (p.promoted ? tr(', promovida', ', promoted') : ''))
  if (ui.selected && p?.id === ui.selected) parts.push(tr('escolhida', 'picked'))
  const t = ui.targets.find((x) => x.to === n)
  if (t) parts.push(t.kind === 'capture' ? tr('destino: captura', 'target: capture') : t.kind === 'reenter' ? tr('destino: repor', 'target: re-entry') : tr('destino', 'target'))
  return parts.join(', ')
}

export function createBoard(jasirEdge: boolean, onNode?: (n: NodeId) => void): BoardView {
  const svg = el('svg', { viewBox: '-50 -72 700 744', role: onNode ? 'group' : 'img', 'aria-label': tr('Tabuleiro de Jarmo', 'Jarmo board') }) as SVGSVGElement
  el('rect', { x: -30, y: -66, width: 660, height: 732, rx: 18, class: 'plate' }, svg)
  el('rect', { x: -26, y: -62, width: 652, height: 724, rx: 15, class: 'plate-edge' }, svg)
  el('rect', { x: 18, y: 18, width: 564, height: 564, class: 'frame' }, svg)
  for (const y of [-34, 634]) for (let i = 0; i < 12; i++) ulzii(42 + i * 46, y, svg)
  // coordenadas estilo xadrez: colunas a–e, fileiras 1–5 de baixo para cima
  for (let i = 0; i < 5; i++) {
    const f = el('text', { x: 60 + i * 120, y: 604, class: 'coord' }, svg); f.textContent = 'abcde'[i]
    const r = el('text', { x: 1, y: 60 + i * 120, class: 'coord' }, svg); r.textContent = String(5 - i)
  }

  const edges = el('g', {}, svg)
  for (const [a, b] of [...EDGES, ...(jasirEdge ? JASIR_EDGES : [])]) {
    const p = pos(a), q = pos(b)
    const jasir = JASIR_EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
    el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'edge' + (jasir ? ' jasir' : '') }, edges)
  }
  const routes = el('g', {}, svg)
  const nodeEls = new Map<NodeId, SVGElement>()
  const nodes = el('g', {}, svg)
  for (const n of NODES) {
    const { x, y } = pos(n)
    const g = el('g', { class: 'node' }, nodes)
    el('circle', { cx: x, cy: y, r: 30, class: 'hole' }, g)
    el('circle', { cx: x, cy: y, r: 30, class: 'rim' }, g)
    nodeEls.set(n, g)
  }
  const targets = el('g', {}, svg)
  const piecesG = el('g', {}, svg)
  const pieceEls = new Map<string, SVGElement>()
  const hits = el('g', {}, svg)
  const hitEls = new Map<NodeId, SVGElement>()
  if (onNode) for (const n of NODES) {
    const { x, y } = pos(n)
    hitEls.set(n, el('circle', { cx: x, cy: y, r: 52, class: 'hit', 'data-n': n, role: 'button', tabindex: -1 }, hits))
  }
  // último estado desenhado, para o arrasto saber o que há em cada casa
  let shown: { s: GameState; ui: BoardUi } | null = null
  // casa com o foco do teclado: só ela entra no Tab; as setas andam entre as casas
  let focusN: NodeId | null = null
  if (onNode) { dragAndTap(onNode); keyboard(onNode) }

  function pieceEl(id: string): SVGElement {
    let g = pieceEls.get(id)
    if (g) return g
    g = el('g', { class: 'piece' }, piecesG)
    el('ellipse', { cx: 2, cy: 12, rx: 27, ry: 25, class: 'shadow' }, g)
    el('circle', { cx: 0, cy: 4, r: 33, class: 'halo' }, g)
    const lift = el('g', { class: 'lift' }, g)
    el('circle', { cx: 0, cy: 7, r: 25, class: 'side' }, lift)
    el('circle', { cx: 0, cy: 0, r: 25, class: 'body' }, lift)
    // promovida = peça virada: face com anel gravado
    el('circle', { cx: 0, cy: 0, r: 13, class: 'crown' }, lift)
    el('circle', { cx: 0, cy: 0, r: 7, class: 'crown' }, lift)
    pieceEls.set(id, g)
    return g
  }

  function update(s: GameState, ui: BoardUi) {
    shown = { s, ui }
    svg.classList.toggle('flip', ui.flip)
    svg.classList.toggle('halos', loadSettings().showMovable)
    if (hitEls.size) {
      const movableAt = (n: NodeId) => s.pieces.some((p) => p.at === n && p.status === 'board' && ui.movable.includes(p.id))
      focusN ??= NODES.find(movableAt) ?? NODES[0]
      for (const [n, h] of hitEls) {
        h.classList.toggle('grab', movableAt(n))
        h.setAttribute('tabindex', n === focusN ? '0' : '-1')
        h.setAttribute('aria-label', nodeLabel(n, s, ui))
      }
    }
    for (const p of s.pieces) {
      const g = pieceEl(p.id)
      const onBoard = p.status === 'board' && p.at !== null
      const wasGone = g.classList.contains('gone') || !g.dataset.placed
      if (onBoard) {
        const { x, y } = pos(p.at!)
        const t = `translate(${x}px, ${y}px)`
        // sem deslize ao (re)aparecer: posiciona antes de mostrar
        if (wasGone) { g.style.transition = 'none'; g.style.transform = t; g.getBoundingClientRect(); g.style.transition = '' }
        else g.style.transform = t
        g.dataset.placed = '1'
      }
      g.setAttribute('class', ['piece', p.owner, p.promoted ? 'promoted' : '', onBoard ? '' : 'gone', ui.selected === p.id ? 'selected' : '', ui.movable.includes(p.id) ? 'movable' : ''].join(' '))
      // a peça no topo da pilha quando selecionada
      if (ui.selected === p.id) piecesG.appendChild(g)
    }
    for (const [n, g] of nodeEls) g.classList.toggle('last', ui.last.includes(n))
    routes.replaceChildren()
    targets.replaceChildren()
    for (const t of ui.targets) {
      const { x, y } = pos(t.to)
      if (ui.from && t.kind !== 'reenter') {
        const f = pos(ui.from)
        const r = el('line', { x1: f.x, y1: f.y, x2: x, y2: y, class: 'edge route' }, routes)
        requestAnimationFrame(() => r.classList.add('on'))
      }
      el('circle', { cx: x, cy: y, r: t.kind === 'step' ? 13 : 40, class: 'target ' + t.kind }, targets)
    }
  }
  // teclado: setas movem o foco (invertidas com o tabuleiro girado), Enter/Espaço = tocar, Esc = soltar a peça
  function keyboard(onNode: (n: NodeId) => void) {
    const DIR: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
    svg.addEventListener('keydown', (e) => {
      if (!focusN) return
      const d = DIR[e.key]
      if (d) {
        const k = svg.classList.contains('flip') ? -1 : 1
        const next = NODES.find((n) => rowOf(n) === rowOf(focusN!) + d[0] * k && colOf(n) === colOf(focusN!) + d[1] * k)
        if (next) { hitEls.get(focusN)!.setAttribute('tabindex', '-1'); focusN = next; const h = hitEls.get(next)!; h.setAttribute('tabindex', '0'); h.focus() }
      } else if (e.key === 'Enter' || e.key === ' ') onNode(focusN)
      else if (e.key === 'Escape' && shown?.ui.from) onNode(shown.ui.from)
      else return
      e.preventDefault()
    })
    svg.addEventListener('focusin', (e) => { const n = (e.target as Element).getAttribute('data-n') as NodeId | null; if (n) focusN = n })
  }
  // toque curto = clique de sempre; arrastar uma peça que pode mover = levantar, seguir o ponteiro e soltar
  function dragAndTap(onNode: (n: NodeId) => void) {
    let start: { n: NodeId; x: number; y: number; id: number } | null = null
    let drag: { g: SVGElement; pieceId: string } | null = null
    const toBoard = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect()
      let fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height
      if (svg.classList.contains('flip')) { fx = 1 - fx; fy = 1 - fy }
      return { x: -50 + fx * 700, y: -72 + fy * 744 }
    }
    const nearest = (p: { x: number; y: number }) =>
      NODES.find((n) => { const q = pos(n); return Math.hypot(q.x - p.x, q.y - p.y) < 60 }) ?? null
    svg.addEventListener('pointerdown', (e) => {
      const n = (e.target as Element).getAttribute?.('data-n') as NodeId | null
      if (!n || e.button > 0) return
      start = { n, x: e.clientX, y: e.clientY, id: e.pointerId }
    })
    svg.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return
      if (!drag) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6 || !shown) return
        const piece = shown.s.pieces.find((p) => p.at === start!.n && p.status === 'board' && shown!.ui.movable.includes(p.id))
        if (!piece) return
        if (shown.ui.selected !== piece.id) onNode(start.n) // seleciona e mostra os destinos
        const g = pieceEls.get(piece.id)!
        piecesG.appendChild(g)
        g.classList.add('lifted')
        drag = { g, pieceId: piece.id }
        svg.setPointerCapture(e.pointerId)
      }
      const p = toBoard(e)
      drag.g.style.transform = `translate(${p.x}px, ${p.y}px)`
    })
    const end = (e: PointerEvent, cancel = false) => {
      if (!start || e.pointerId !== start.id) return
      const from = start.n
      start = null
      if (!drag) { if (!cancel) onNode(from); return }
      const { g } = drag
      drag = null
      g.classList.remove('lifted')
      const to = cancel ? null : nearest(toBoard(e))
      const ok = to && to !== from && shown?.ui.targets.some((t) => t.to === to)
      if (ok) onNode(to)
      else { const q = pos(from); g.style.transform = `translate(${q.x}px, ${q.y}px)`; if (!cancel && loadSettings().sound) play('back') }
    }
    svg.addEventListener('pointerup', (e) => end(e))
    svg.addEventListener('pointercancel', (e) => end(e, true))
  }
  return { svg, update }
}
