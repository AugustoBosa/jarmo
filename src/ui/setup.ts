import { tr } from '../i18n'
import { CLOCK_PRESETS, type ClockConfig } from '../clock'
import { nextGame, recordGame, type Player, type Series } from '../engine/series'
import { startMatch, type MatchConfig } from '../match'
import { loadSettings, saveSettings } from '../settings'
import type { View } from '../main'
import { PLAYABLE } from './bot-catalog'

const seg = (name: string, opts: [string, string][], checked: string) =>
  `<div class="seg" role="radiogroup">${opts.map(([v, l], i) => `<input type="radio" id="${name}-${i}" name="${name}" value="${v}"${v === checked ? ' checked' : ''}><label for="${name}-${i}">${l}</label>`).join('')}</div>`

// bots jogáveis; nome mostrado como Jogador B
// bots já feitos, na ordem da trilha; o nome vira o do Jogador B
const botNames = (): [string, string][] => PLAYABLE.map((b) => [b.id, `${b.code} ${b.name()}`])

const sideName = (side: string) => (side === 'bottom' ? tr('Baixo', 'Bottom') : tr('Cima', 'Top'))

export function setupView(): View {
  const settings = loadSettings()
  const last = settings.lastClock
  const lastKey = last ? (CLOCK_PRESETS.some((c) => c.minutes === last.minutes && c.increment === last.increment) ? `${last.minutes}+${last.increment}` : 'custom') : 'none'
  const main = document.createElement('main')
  main.className = 'page setup'
  main.innerHTML = `
    <form id="setup-form">
      <h1>${tr('Nova série', 'New series')}</h1>
      <label class="field"><span>${tr('Jogo', 'Game')}</span>
        ${seg('game', [['jarmo', 'Jarmo'], ['jazir', 'Jazir']], 'jarmo')}
        <small data-game-note></small></label>
      <div class="field"><span>${tr('Adversário', 'Opponent')}</span>
        <div class="seg" role="radiogroup">
          <input type="radio" id="opponent-0" name="opponent" value="human" checked><label for="opponent-0">${tr('Outra pessoa', 'Another person')}</label>
          <input type="radio" id="opponent-1" name="opponent" value="bot"><label for="opponent-1">${tr('Bot', 'Bot')}</label>
        </div>
        <div class="bot-pick" hidden>${seg('bot', botNames(), PLAYABLE.at(-1)!.id)}<small data-bot-note></small></div>
        <div class="names">
          <label>${tr('Jogador A', 'Player A')}<input type="text" name="nameA" maxlength="24" placeholder="${tr('Jogador A', 'Player A')}"></label>
          <label>${tr('Jogador B', 'Player B')}<input type="text" name="nameB" maxlength="24" placeholder="${tr('Jogador B', 'Player B')}"></label>
        </div></div>
      <div class="field"><span>${tr('Partidas', 'Games')}</span>
        ${seg('games', [['1', '1'], ['2', '2'], ['4', '4'], ['8', '8']], '4')}
        <small>${tr('Com 4 ou 8, cada jogador joga dos dois lados, começando e sendo o segundo. Vitória vale 1, empate ½; empate no placar desempata pelos pontos das partidas.', 'With 4 or 8, each player plays both sides, first and second. Win = 1, draw = ½; ties break on game points.')}</small></div>
      <div class="field"><span>${tr('Quem começa a 1ª partida', 'Who starts game 1')}</span>
        ${seg('starter', [['random', tr('Sorteio', 'Random')], ['A', tr('Jogador A', 'Player A')], ['B', tr('Jogador B', 'Player B')]], 'random')}</div>
      <div class="field wide"><span>${tr('Relógio', 'Clock')}</span>
        ${seg('clock', [['none', tr('Sem relógio', 'No clock')], ...CLOCK_PRESETS.map((c): [string, string] => [`${c.minutes}+${c.increment}`, `${c.minutes}+${c.increment}`]), ['custom', tr('Personalizado', 'Custom')]], lastKey)}
        <div class="custom-clock" hidden>
          <label>${tr('Minutos', 'Minutes')} <input type="number" name="cmin" min="1" max="180" value="${last?.minutes ?? 10}"></label>
          <label>${tr('Incremento (s)', 'Increment (s)')} <input type="number" name="cinc" min="0" max="120" value="${last?.increment ?? 0}"></label>
        </div>
        <small>${tr('Minutos por jogador + segundos ganhos a cada lance. Quem zera o tempo perde a partida.', 'Minutes per player + seconds added per move. Running out loses the game.')}</small></div>
      <div class="form-end"><button class="btn primary big" type="submit">${tr('Começar', 'Start')}</button></div>
    </form>
    <aside class="chest">
      <h2>${tr('Ordem das partidas', 'Game order')}</h2>
      <table class="schedule"><thead><tr><th>#</th><th>${tr('Jogador A', 'Player A')}</th><th>${tr('Começa', 'Starts')}</th></tr></thead><tbody></tbody></table>
      <p class="note" data-starter-note></p>
      <button class="btn primary big" type="submit" form="setup-form">${tr('Começar', 'Start')}</button>
    </aside>`
  const form = main.querySelector('form')!
  const val = (n: string) => (form.elements.namedItem(n) as RadioNodeList).value
  const botName = () => botNames().find(([id]) => id === val('bot'))![1]

  function refresh() {
    const games = Number(val('games'))
    const starter = val('starter') as 'random' | Player
    const nameA = (form.elements.namedItem('nameA') as HTMLInputElement).value.trim() || tr('Jogador A', 'Player A')
    const vsBot = val('opponent') === 'bot'
    const inputB = form.elements.namedItem('nameB') as HTMLInputElement
    inputB.disabled = vsBot
    inputB.placeholder = vsBot ? botName() : tr('Jogador B', 'Player B')
    ;(main.querySelector('.bot-pick') as HTMLElement).hidden = !vsBot
    main.querySelector('[data-bot-note]')!.textContent = PLAYABLE.find((b) => b.id === val('bot'))!.summary()
    const nameB = vsBot ? botName() : inputB.value.trim() || tr('Jogador B', 'Player B')
    // prévia com o 1º a começar = A (no sorteio, A ou B troca de lugar com a mesma estrutura)
    let s: Series = { games, firstStarter: starter === 'B' ? 'B' : 'A', played: [] }
    const rows: string[] = []
    for (let i = 0, g = nextGame(s); g; i++, g = nextGame(s)) {
      const startsA = g.first === g.aSide
      rows.push(`<tr><td>${i + 1}</td><td><span class="dotc ${g.aSide}"></span>${sideName(g.aSide)}</td><td>${startsA ? nameA : nameB}</td></tr>`)
      s = recordGame(s, g.aSide, { reason: 'resigned', winner: null, points: { top: 0, bottom: 0 } })
    }
    main.querySelector('tbody')!.innerHTML = rows.join('')
    main.querySelector('[data-starter-note]')!.textContent = starter === 'random'
      ? tr('Quem começa a 1ª partida será sorteado; depois alterna.', 'Who starts game 1 is drawn; then it alternates.')
      : tr('Depois da 1ª partida, quem começa alterna.', 'After game 1, the starter alternates.')
    main.querySelector('[data-game-note]')!.textContent = val('game') === 'jazir'
      ? tr('Jazir: as peças só andam para frente ou para o lado; capturada comum sai do jogo; repor gasta a vez.', 'Jazir: pieces only move forward or sideways; captured commons leave; re-entering costs the turn.')
      : tr('Jarmo: as peças andam em qualquer direção pelas linhas.', 'Jarmo: pieces move in any direction along the lines.')
    ;(main.querySelector('.custom-clock') as HTMLElement).hidden = val('clock') !== 'custom'
  }
  form.addEventListener('input', refresh)
  refresh()

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const c = val('clock')
    let clock: ClockConfig | null = null
    if (c === 'custom') {
      const minutes = Math.min(180, Math.max(1, Number((form.elements.namedItem('cmin') as HTMLInputElement).value) || 10))
      const increment = Math.min(120, Math.max(0, Number((form.elements.namedItem('cinc') as HTMLInputElement).value) || 0))
      clock = { minutes, increment }
    } else if (c !== 'none') {
      const [minutes, increment] = c.split('+').map(Number)
      clock = { minutes, increment }
    }
    const config: MatchConfig = {
      game: val('game') as 'jarmo' | 'jazir',
      games: Number(val('games')) as MatchConfig['games'],
      starter: val('starter') as MatchConfig['starter'],
      clock,
      names: {
        A: (form.elements.namedItem('nameA') as HTMLInputElement).value.trim() || tr('Jogador A', 'Player A'),
        B: val('opponent') === 'bot' ? botName() : (form.elements.namedItem('nameB') as HTMLInputElement).value.trim() || tr('Jogador B', 'Player B'),
      },
      bot: val('opponent') === 'bot' ? val('bot') : null,
    }
    saveSettings({ ...loadSettings(), lastClock: clock })
    startMatch(config)
    location.hash = '#/jogo'
  })
  return { main }
}
