import { EDGES, JASIR_EDGES, NODES, rowOf, colOf, type NodeId, type Side } from '../engine/board'
import type { GameState } from '../engine/game'

const NS = 'http://www.w3.org/2000/svg'
const FILL: Record<Side, string> = { top: '#3b6fd1', bottom: '#e0a020' }
const GREEN = '#1a9b3a'

// casa -> posicao no viewBox 500x500
const xy = (n: NodeId): [number, number] => [50 + colOf(n) * 100, 50 + rowOf(n) * 100]

function el(parent: Element, tag: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  parent.append(e)
  return e
}

export function renderBoard(
  svg: SVGSVGElement,
  s: GameState,
  selected: string | null,
  targets: NodeId[],
  onNode: (n: NodeId) => void,
  rotate: boolean,
): void {
  svg.innerHTML = ''
  svg.setAttribute('viewBox', '0 0 500 500')
  // tudo vai dentro de um grupo girado: as areas de toque giram junto
  const root: Element = rotate ? el(svg, 'g', { transform: 'rotate(180 250 250)' }) : svg

  const seg = (a: NodeId, b: NodeId, attrs: Record<string, string | number>) => {
    const [x1, y1] = xy(a)
    const [x2, y2] = xy(b)
    el(root, 'line', { x1, y1, x2, y2, ...attrs })
  }
  for (const [a, b] of EDGES) seg(a, b, { stroke: '#999', 'stroke-width': 4 })
  if (s.rules.jasirEdge) {
    for (const [a, b] of JASIR_EDGES) seg(a, b, { stroke: '#888', 'stroke-width': 4, 'stroke-dasharray': '12 8' })
  }

  for (const n of NODES) {
    const [cx, cy] = xy(n)
    el(root, 'circle', { cx, cy, r: 8, fill: '#777' })
  }

  for (const p of s.pieces) {
    if (p.status !== 'board' || p.at === null) continue
    const [cx, cy] = xy(p.at)
    const sel = p.id === selected
    el(root, 'circle', {
      cx, cy, r: 28,
      fill: FILL[p.owner],
      stroke: sel ? GREEN : '#000',
      'stroke-width': sel ? 7 : 2,
    })
    if (p.promoted) el(root, 'circle', { cx, cy, r: 12, fill: 'none', stroke: '#fff', 'stroke-width': 5 })
  }

  for (const n of targets) {
    const [cx, cy] = xy(n)
    el(root, 'circle', { cx, cy, r: 10, fill: GREEN })
  }

  // por cima de tudo: area de toque grande e invisivel, uma por casa
  for (const n of NODES) {
    const [cx, cy] = xy(n)
    const hit = el(root, 'circle', { cx, cy, r: 48, fill: 'transparent', 'pointer-events': 'all' })
    hit.addEventListener('click', () => onNode(n))
  }
}
