import { tr } from '../i18n'
import { newGame } from '../engine/game'
import { PRESETS } from '../engine/rules'
import { createBoard } from './board'
import type { View } from '../main'

export function homeView(): View {
  const main = document.createElement('main')
  main.className = 'page home'
  main.innerHTML = `
    <section class="intro">
      <header class="chest head"><h1>Jarmo</h1>
      <p class="lead">${tr(
        'Um jogo de estratégia mongol para duas pessoas. Cada uma tem cinco arqueiros e tenta levá-los até o acampamento inimigo, capturando pelo caminho. Inclui o Jazir, a variante em que ninguém recua.',
        'A Mongolian strategy game for two. Each player has five archers and tries to bring them to the enemy camp, capturing along the way. Includes Jazir, the variant where nobody retreats.',
      )}</p></header>
      <div class="doors">
        <a class="door main" href="#/novo"><b>${tr('Jogador × Jogador', 'Player vs Player')}</b><span>${tr('Duas pessoas no mesmo aparelho, em série de partidas', 'Two people on one device, in a series of games')}</span></a>
        <a class="door" href="#/regras"><b>${tr('Regras', 'Rules')}</b><span>${tr('Jarmo, Jazir e a história do jogo', 'Jarmo, Jazir and the game’s history')}</span></a>
        <a class="door" href="#/config"><b>${tr('Configurações', 'Settings')}</b><span>${tr('Tema, animações, tabuleiro', 'Theme, animation, board')}</span></a>
        <a class="door" aria-disabled="true"><b>${tr('Jogador × Bot', 'Player vs Bot')}</b><span class="soon">${tr('em breve', 'coming soon')}</span></a>
        <a class="door" aria-disabled="true"><b>${tr('Laboratório de bots', 'Bot lab')}</b><span class="soon">${tr('em breve', 'coming soon')}</span></a>
      </div>
    </section>
    <div class="stage"></div>`
  // tabuleiro de verdade em posição inicial, como na mesa
  const board = createBoard(false)
  board.update(newGame(PRESETS['jarmo-brainking'], 'bottom'), { selected: null, from: null, targets: [], last: [], flip: false, movable: [] })
  main.querySelector('.stage')!.append(board.svg)
  return { main }
}
