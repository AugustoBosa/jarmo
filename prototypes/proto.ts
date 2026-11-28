// Protótipos de direção visual: mesma posição real de Jarmo nos três, só muda o mundo visual.
import { NODES, EDGES, JASIR_EDGES, rowOf, colOf, neighbors } from '../src/engine/board'

export const pos = (n: string) => ({ x: 60 + colOf(n) * 120, y: 60 + rowOf(n) * 120 })

// posição de meio de partida: Cima moveu 02→21 (promovida), Baixo seleciona 33
export const PIECES = [
  { id: 't0', side: 'top', at: '00', promoted: false },
  { id: 't1', side: 'top', at: '21', promoted: true },
  { id: 't2', side: 'top', at: '03', promoted: false },
  { id: 't3', side: 'top', at: '13', promoted: false },
  { id: 'b0', side: 'bottom', at: '41', promoted: false },
  { id: 'b1', side: 'bottom', at: '32', promoted: false },
  { id: 'b2', side: 'bottom', at: '33', promoted: true },
  { id: 'b3', side: 'bottom', at: '10', promoted: false },
]
export const SELECTED = '33'
export const LAST = { from: '02', to: '21' }
export const TARGETS = neighbors(SELECTED, false).filter((n) => !PIECES.some((p) => p.at === n && p.side === 'bottom'))

const NS = 'http://www.w3.org/2000/svg'
export function el(tag: string, attrs: Record<string, string | number>, parent?: Element) {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  parent?.appendChild(e)
  return e
}

// Tabuleiro no estilo Mitra: MDF, linhas finas, casas em círculo, moldura, faixas ornamentais, peças cilíndricas
export const MITRA_CSS = `
  .plate { fill: var(--mdf, #cfa772) } .plate-edge { fill: none; stroke: var(--mdf-edge, #b08654); stroke-width: 10 }
  .frame { fill: none; stroke: var(--burn, #1b1410); stroke-width: 2.5 }
  .orn { fill: none; stroke: var(--burn, #1b1410); stroke-width: 1.6 }
  .edge { stroke: var(--burn, #1b1410); stroke-width: 2.6; stroke-linecap: round }
  .edge.route { stroke: var(--hl, #20a464); stroke-width: 8 }
  .hole { fill: var(--mdf, #cfa772) } .rim { fill: none; stroke: var(--burn, #1b1410); stroke-width: 2.6 }
  .node.last-from .rim { stroke: var(--hl, #20a464); stroke-width: 4 }
  .piece .body { stroke-width: 2 }
  .piece.top .side { fill: #8e1222 } .piece.bottom .side { fill: #b98d16 }
  .piece.top .body { fill: var(--red, #c81f35); stroke: #8e1222 } .piece.bottom .body { fill: var(--yellow, #f1c83a); stroke: #b98d16 }
  .piece .crown { fill: none; stroke: #0006; stroke-width: 3 }
  .piece.selected .body { stroke: var(--hl, #20a464); stroke-width: 6 }
  .target { fill: var(--hl, #20a464) } .target.capture { fill: none; stroke: var(--hl, #20a464); stroke-width: 5; stroke-dasharray: 10 7 }
`
export function drawMitra(svg: SVGSVGElement, ornament: (x: number, y: number, g: Element) => void = knot) {
  el('rect', { x: -30, y: -48, width: 660, height: 696, rx: 18, class: 'plate' }, svg)
  el('rect', { x: -26, y: -44, width: 652, height: 688, rx: 15, class: 'plate-edge' }, svg)
  el('rect', { x: 18, y: 18, width: 564, height: 564, class: 'frame' }, svg)
  for (const y0 of [-34, 600]) for (let i = 0; i < 12; i++) ornament(30 + i * 46, y0, svg)
  drawBoard(svg, {
    node(g, _n, x, y) { el('circle', { cx: x, cy: y, r: 30, class: 'hole' }, g); el('circle', { cx: x, cy: y, r: 30, class: 'rim' }, g) },
    piece(g, p, x, y) {
      el('ellipse', { cx: x + 2, cy: y + 12, rx: 27, ry: 25, fill: '#0004' }, g)
      el('circle', { cx: x, cy: y + 7, r: 25, class: 'side' }, g)
      el('circle', { cx: x, cy: y, r: 25, class: 'body' }, g)
      if (p.promoted) { el('circle', { cx: x, cy: y, r: 13, class: 'crown' }, g); el('circle', { cx: x, cy: y, r: 7, class: 'crown' }, g) }
    },
  })
  svg.setAttribute('viewBox', '-50 -50 700 700')
}
function knot(x: number, y0: number, g: Element) {
  el('path', { d: `M${x} ${y0 + 17} l12 -12 l12 12 l-12 12 z M${x + 12} ${y0 + 5} v24 M${x} ${y0 + 17} h24`, class: 'orn' }, g)
}
// nó ulzii (nó sem fim mongol) simplificado, em geometria exata
export function ulzii(x: number, y0: number, g: Element) {
  const c = { x: x + 12, y: y0 + 17 }
  el('rect', { x: c.x - 9, y: c.y - 9, width: 18, height: 18, transform: `rotate(45 ${c.x} ${c.y})`, class: 'orn' }, g)
  el('rect', { x: c.x - 4, y: c.y - 4, width: 8, height: 8, transform: `rotate(45 ${c.x} ${c.y})`, class: 'orn' }, g)
  el('path', { d: `M${c.x - 13} ${c.y} h-6 M${c.x + 13} ${c.y} h6`, class: 'orn' }, g)
}

export interface Look {
  edgeClass?: (a: string, b: string) => string
  jasir?: boolean
  piece?: (g: SVGGElement, p: (typeof PIECES)[number], x: number, y: number) => void
  node?: (g: SVGGElement, n: string, x: number, y: number) => void
}

export function drawBoard(svg: SVGSVGElement, look: Look = {}) {
  svg.setAttribute('viewBox', '0 0 600 600')
  const lines = el('g', { class: 'edges' }, svg)
  for (const [a, b] of EDGES) {
    const p = pos(a), q = pos(b)
    el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'edge ' + (look.edgeClass?.(a, b) ?? '') }, lines)
  }
  if (look.jasir) for (const [a, b] of JASIR_EDGES) {
    const p = pos(a), q = pos(b)
    el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'edge jasir' }, lines)
  }
  const sel = neighbors(SELECTED, false)
  for (const n of sel) {
    if (!TARGETS.includes(n)) continue
    const p = pos(n), q = pos(SELECTED)
    el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, class: 'edge route' }, lines)
  }
  const nodes = el('g', { class: 'nodes' }, svg) as SVGGElement
  for (const n of NODES) {
    const { x, y } = pos(n)
    const cls = ['node', `row${rowOf(n)}`, n === LAST.from ? 'last-from' : '', n === LAST.to ? 'last-to' : ''].join(' ')
    const g = el('g', { class: cls, 'data-n': n }, nodes) as SVGGElement
    if (look.node) look.node(g, n, x, y)
    else el('circle', { cx: x, cy: y, r: 9, class: 'dot' }, g)
  }
  const pieces = el('g', { class: 'pieces' }, svg) as SVGGElement
  for (const p of PIECES) {
    const { x, y } = pos(p.at)
    const g = el('g', { class: `piece ${p.side}${p.promoted ? ' promoted' : ''}${p.at === SELECTED ? ' selected' : ''}` }, pieces) as SVGGElement
    if (look.piece) look.piece(g, p, x, y)
    else el('circle', { cx: x, cy: y, r: 30 }, g)
  }
  const marks = el('g', { class: 'targets' }, svg)
  for (const n of TARGETS) {
    const { x, y } = pos(n)
    const capture = PIECES.some((p) => p.at === n)
    el('circle', { cx: x, cy: y, r: capture ? 40 : 14, class: capture ? 'target capture' : 'target' }, marks)
  }
}
