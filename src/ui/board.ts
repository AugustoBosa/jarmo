// Tabuleiro no estilo do Jarmo da Mitra (MDF, linhas finas, casas em círculo, nós ulzii nas pontas).
// As peças são nós persistentes movidos por transform: a mudança de casa vira deslize via CSS.
import { NODES, EDGES, JASIR_EDGES, rowOf, colOf, type NodeId } from '../engine/board'
import type { GameState } from '../engine/game'
import { tr } from '../i18n'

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

export function createBoard(jasirEdge: boolean, onNode?: (n: NodeId) => void): BoardView {
  const svg = el('svg', { viewBox: '-50 -72 700 744', role: 'img', 'aria-label': tr('Tabuleiro de Jarmo', 'Jarmo board') }) as SVGSVGElement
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
  if (onNode) for (const n of NODES) {
    const { x, y } = pos(n)
    const h = el('circle', { cx: x, cy: y, r: 52, class: 'hit', 'data-n': n }, hits)
    h.addEventListener('click', () => onNode(n))
  }

  function pieceEl(id: string): SVGElement {
    let g = pieceEls.get(id)
    if (g) return g
    g = el('g', { class: 'piece' }, piecesG)
    el('ellipse', { cx: 2, cy: 12, rx: 27, ry: 25, fill: '#0004' }, g)
    el('circle', { cx: 0, cy: 7, r: 25, class: 'side' }, g)
    el('circle', { cx: 0, cy: 0, r: 25, class: 'body' }, g)
    // promovida = peça virada: face com anel gravado
    el('circle', { cx: 0, cy: 0, r: 13, class: 'crown' }, g)
    el('circle', { cx: 0, cy: 0, r: 7, class: 'crown' }, g)
    pieceEls.set(id, g)
    return g
  }

  function update(s: GameState, ui: BoardUi) {
    svg.classList.toggle('flip', ui.flip)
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
  return { svg, update }
}
