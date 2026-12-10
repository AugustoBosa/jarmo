// Peças comuns ao Laboratório (#/bots) e à Arena (#/arena): Worker, navegação por bot, rótulos e placar.
import { tr } from '../i18n'
import { codeMove } from '../bots/position-table'
import { moveText } from '../engine/notation'
import type { GameState } from '../engine/game'
import type { LabRequest, LabResponse, TableStats, Tally } from '../bots/lab.worker'
import { CATALOG, statusLabel } from './bot-catalog'

export type Progress = { tally: Tally; table: TableStats; batch: number; batchId: string }

// Um Worker por página; ask devolve a resposta e repassa o progresso (lotes)
export function labWorker() {
  const worker = new Worker(new URL('../bots/lab.worker.ts', import.meta.url), { type: 'module' })
  let nextId = 1
  const pending = new Map<number, { ok: (v: unknown) => void; fail: (e: Error) => void; onProgress?: (p: Progress) => void }>()
  worker.onmessage = (e: MessageEvent<LabResponse>) => {
    const r = e.data
    const p = pending.get(r.id)
    if (!p) return
    if ('progress' in r) return p.onProgress?.({ tally: r.progress, table: r.table, batch: r.batch, batchId: r.batchId })
    pending.delete(r.id)
    if ('error' in r) p.fail(new Error(r.error))
    else p.ok(r.data)
  }
  return {
    ask<T>(q: LabRequest, onProgress?: (p: Progress) => void): Promise<T> {
      const id = nextId++
      return new Promise<T>((ok, fail) => {
        pending.set(id, { ok: ok as (v: unknown) => void, fail, onProgress })
        worker.postMessage({ id, q })
      })
    },
    terminate: () => worker.terminate(),
  }
}

// Lista de bots à esquerda + a Arena. current = id do bot ou 'arena'
export function botNav(current: string): string {
  return `<nav class="chest bot-nav" aria-label="${tr('Bots', 'Bots')}">
    <h2>${tr('Bots', 'Bots')}</h2>
    <a class="arena-link" href="#/arena"${current === 'arena' ? ' aria-current="page"' : ''}>${tr('Arena', 'Arena')}<span>${tr('lotes e partidas', 'batches and games')}</span></a>
    <ol>${CATALOG.map((b) => `<li><button type="button" data-bot="${b.id}" class="${b.status}"${b.id === current ? ' aria-current="true"' : ''}><b>${b.code}</b><span>${b.name()}</span><i>${statusLabel(b.status)}</i></button></li>`).join('')}</ol>
    <small>${tr('Do mais simples ao mais forte. Cada bot é uma etapa, testada antes da próxima.', 'From simplest to strongest. Each bot is one stage, tested before the next.')}</small>
  </nav>`
}

export const botLabel = (id: string) => { const b = CATALOG.find((x) => x.id === id); return b ? `${b.code} ${b.name()}` : id }
export const botCode = (id: string) => CATALOG.find((x) => x.id === id)?.code ?? id
export const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : '—')
export const points = (t: Tally) => (t.games ? (t.a.win + t.a.draw / 2) / t.games : NaN)
export const gameName = (preset: string) => (preset.startsWith('jarmo') ? 'Jarmo' : 'Jazir')

export const reasonLabel = (r: string): string => ({
  'all-in-camp': tr('todas no campo', 'all in camp'),
  'no-moves': tr('sem lance', 'no moves'),
  repetition: tr('repetição', 'repetition'),
  'loser-ended': tr('perdedor encerrou', 'loser ended'),
  resigned: tr('desistência', 'resigned'),
  timeout: tr('tempo', 'timeout'),
}[r] ?? r)

// Lance gravado (código da tabela) em notação de casas; precisa da posição para saber se é captura
export function codeText(s: GameState, code: string): string {
  try { return moveText(codeMove(s, code)) } catch { return code }
}

// Casas tocadas pelo lance, para marcar no tabuleiro
export const codeNodes = (code: string): string[] => (code[0] === '+' ? [code.slice(1)] : code.includes('-') ? code.split('-') : [])

// Placar de um lote (A × B em pares com troca de lado)
export function tallyHtml(t: Tally, a: string, b: string): string {
  const done = t.games - t.capped
  const reasons = Object.entries(t.reasons).map(([r, n]) => `${reasonLabel(r)} ${pct(n, done)}`).join(' · ')
  const match = a !== b ? `
    <tr><th colspan="3">${tr('Resultado do {a} em {n} partidas', '{a} result in {n} games', { a: botLabel(a), n: t.games })}</th></tr>
    <tr><td>${tr('Vitórias · empates · derrotas', 'Wins · draws · losses')}</td><td>${t.a.win} · ${t.a.draw} · ${t.a.loss}</td><td>${tr('{p}% dos pontos', '{p}% score', { p: (100 * points(t)).toFixed(1) })}</td></tr>
    <tr><td>${tr('Vitórias de Cima · de Baixo', 'Wins as Top · as Bottom')}</td><td>${t.a.winTop} · ${t.a.winBottom}</td><td></td></tr>
    <tr><td>${tr('Pares com 0 · ½ · 1 · 1½ · 2 pontos', 'Pairs with 0 · ½ · 1 · 1½ · 2 points')}</td><td>${t.pairs.join(' · ')}</td><td>${tr('{n} pares', '{n} pairs', { n: Math.floor(t.games / 2) })}</td></tr>`
    : `<tr><th colspan="3">${tr('{n} partidas', '{n} games', { n: t.games })}</th></tr>`
  return `${match}
    <tr><td>${tr('Lados: Cima · Baixo · empate', 'Sides: Top · Bottom · draw')}</td><td>${pct(t.top, done)} · ${pct(t.bottom, done)}</td><td>${pct(t.draws, done)}</td></tr>
    <tr><td>${tr('Quem começou venceu', 'Starter won')}</td><td>${t.firstWins}</td><td>${pct(t.firstWins, done)}</td></tr>
    <tr><td>${tr('Lances por partida · sem fim', 'Moves per game · endless')}</td><td>${t.games ? (t.plies / t.games).toFixed(1) : '—'}</td><td>${t.capped}</td></tr>
    <tr><td colspan="3" class="meta">${tr('Fim:', 'End:')} ${reasons}</td></tr>`
}
