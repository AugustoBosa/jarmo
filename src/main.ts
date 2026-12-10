import './styles.css'
import { idioma, tr } from './i18n'
import { applySettings, loadSettings } from './settings'
import { homeView } from './ui/home'
import { setupView } from './ui/setup'
import { gameView } from './ui/game'
import { rulesView } from './ui/rules'
import { configView } from './ui/config'
import { botsView } from './ui/bots'
import { arenaView } from './ui/arena'

// Uma página, rotas por hash. Cada tela devolve seu conteúdo e, se quiser, algo para o lado direito da viga.
export interface View { main: HTMLElement; slot?: HTMLElement; dispose?: () => void }

const routes: Record<string, () => View> = {
  '': homeView,
  novo: setupView,
  jogo: gameView,
  regras: rulesView,
  config: configView,
  bots: botsView,
  arena: arenaView,
}

applySettings(loadSettings())
document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : 'en'
const app = document.querySelector<HTMLElement>('#app')!
let current: View | null = null

function nav(route: string): string {
  const items: [string, string][] = [
    ['', tr('Início', 'Home')],
    ['novo', tr('Jogar', 'Play')],
    ['regras', tr('Regras', 'Rules')],
    ['bots', tr('Bots', 'Bots')],
    ['config', tr('Configurações', 'Settings')],
  ]
  const active = route === 'jogo' ? 'novo' : route === 'arena' ? 'bots' : route
  return items.map(([r, label]) => `<a href="#/${r}"${r === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')
}

function render() {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0]
  const make = routes[route] ?? homeView
  current?.dispose?.()
  current = make()
  const beam = document.createElement('header')
  beam.className = 'beam'
  beam.innerHTML = `<a class="brand" href="#/">Jarmo</a><nav aria-label="${tr('Principal', 'Main')}">${nav(route)}</nav>`
  const slot = document.createElement('div')
  slot.className = 'slot'
  if (current.slot) slot.append(current.slot)
  beam.append(slot)
  const band = document.createElement('div')
  band.className = 'band'
  app.replaceChildren(beam, band, current.main)
  window.scrollTo(0, 0)
}

window.addEventListener('hashchange', () => {
  type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => VT }
  if (doc.startViewTransition && document.visibilityState === 'visible' && document.documentElement.dataset.motion !== 'off') {
    const t = doc.startViewTransition(render)
    // transição abortada (aba em segundo plano, por exemplo) não é erro: a tela já foi trocada
    for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch(() => {})
  } else render()
})
render()
