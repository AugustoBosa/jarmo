import { tr } from '../i18n'
import { loadSettings, saveSettings, type Settings } from '../settings'
import { applyMove, legalMoves, newGame, type GameState } from '../engine/game'
import { PRESETS } from '../engine/rules'
import { createBoard, type Target } from './board'
import { play } from './sound'
import type { View } from '../main'

// posição de exemplo: Baixo b1-a3, Cima b5xa3 (promove), Baixo a1-b3; vez de Cima com a peça de a3 escolhida
function sample(): GameState {
  let s = newGame(PRESETS['jarmo-brainking'], 'bottom')
  for (const [from, to] of [['41', '20'], ['01', '20'], ['40', '21']]) {
    s = applyMove(s, legalMoves(s).find((m) => m.kind === 'step' && m.from === from && m.to === to)!)
  }
  return s
}

export function configView(): View {
  const s = loadSettings()
  const main = document.createElement('main')
  main.className = 'page config'
  main.innerHTML = `
    <div class="config-form">
      <header class="chest head"><h1>${tr('Configurações', 'Settings')}</h1>
      <p class="lead">${tr('Valem para este aparelho. Regras, partidas e relógio se escolhem antes de cada série.', 'Saved on this device. Rules, games and clock are chosen before each series.')}</p></header>
      <section class="chest">
        <h2>${tr('Aparência', 'Appearance')}</h2>
        <div class="field"><span>${tr('Tema', 'Theme')}</span>
          <div class="seg">${(['system', 'light', 'dark'] as const).map((v, i) => `<input type="radio" name="theme" id="t${i}" value="${v}"${s.theme === v ? ' checked' : ''}><label for="t${i}">${[tr('Do sistema', 'System'), tr('Dia', 'Day'), tr('Noite', 'Night')][i]}</label>`).join('')}</div>
          <small>${tr('Noite: a ger à luz do fogão.', 'Night: the ger by stove light.')}</small></div>
        <label class="switch"><span>${tr('Animações', 'Animations')}<br><small class="meta">${tr('Desligadas também quando o sistema pede menos movimento.', 'Also off when the system asks for reduced motion.')}</small></span><input type="checkbox" name="motion"${s.motion ? ' checked' : ''}></label>
      </section>
      <section class="chest">
        <h2>${tr('Tabuleiro', 'Board')}</h2>
        <label class="switch"><span>${tr('Mostrar destinos ao escolher uma peça', 'Show destinations when a piece is picked')}</span><input type="checkbox" name="showTargets"${s.showTargets ? ' checked' : ''}></label>
        <label class="switch"><span>${tr('Anel laranja nas peças que podem mover', 'Orange ring on pieces that can move')}</span><input type="checkbox" name="showMovable"${s.showMovable ? ' checked' : ''}></label>
        <label class="switch"><span>${tr('Girar o tabuleiro para quem está na vez', 'Turn the board toward the player to move')}<br><small class="meta">${tr('Útil com o celular deitado na mesa entre os dois.', 'Handy with the phone flat between both players.')}</small></span><input type="checkbox" name="rotate"${s.rotate ? ' checked' : ''}></label>
        <label class="switch"><span>${tr('Sons das peças ao mover e capturar', 'Piece sounds on moves and captures')}</span><input type="checkbox" name="sound"${s.sound ? ' checked' : ''}></label>
      </section>
      <section class="chest wide">
        <h2>${tr('Idioma', 'Language')}</h2>
        <div class="seg">${(['auto', 'pt', 'en'] as const).map((v, i) => `<input type="radio" name="lang" id="l${i}" value="${v}"${s.lang === v ? ' checked' : ''}><label for="l${i}"${v === 'auto' ? '' : ` lang="${v === 'pt' ? 'pt-BR' : 'en'}"`}>${[tr('Do navegador', 'Browser'), 'Português', 'English'][i]}</label>`).join('')}</div>
      </section>
    </div>
    <figure class="config-preview chest">
      <figcaption><h2>${tr('Prévia', 'Preview')}</h2><p class="meta">${tr('Vez de Cima, com a peça de a3 escolhida. Muda conforme as opções ao lado.', 'Top to move, with the piece on a3 picked. Follows the options alongside.')}</p></figcaption>
      <div class="stage"></div>
    </figure>`

  const state = sample()
  const board = createBoard(false)
  main.querySelector('.stage')!.append(board.svg)
  function preview(st: Settings) {
    const sel = state.pieces.find((p) => p.at === '20')!
    const targets: Target[] = st.showTargets
      ? legalMoves(state).flatMap((m) => (m.kind === 'step' && m.pieceId === sel.id ? [{ to: m.to, kind: m.capture ? 'capture' : 'step' } as Target] : []))
      : []
    board.update(state, { selected: sel.id, from: '20', targets, last: ['40', '21'], flip: st.rotate, movable: [...new Set(legalMoves(state).flatMap((m) => (m.kind === 'step' ? [m.pieceId] : [])))] })
  }
  preview(s)

  main.addEventListener('change', () => {
    const f = (n: string) => main.querySelector<HTMLInputElement>(`[name="${n}"]`)!
    const next: Settings = {
      ...loadSettings(),
      theme: (main.querySelector<HTMLInputElement>('[name="theme"]:checked')!.value) as Settings['theme'],
      motion: f('motion').checked,
      showTargets: f('showTargets').checked,
      showMovable: f('showMovable').checked,
      rotate: f('rotate').checked,
      sound: f('sound').checked,
      lang: (main.querySelector<HTMLInputElement>('[name="lang"]:checked')!.value) as Settings['lang'],
    }
    // os textos são montados ao carregar: trocar o idioma recarrega a página
    if (next.lang !== s.lang) { saveSettings(next); location.reload(); return }
    if (next.sound && !s.sound) play('move') // amostra ao ligar
    s.sound = next.sound
    saveSettings(next)
    preview(next)
  })
  return { main }
}
