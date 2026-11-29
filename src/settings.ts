// Preferências do aparelho (localStorage). Sem storage, vale o padrão até recarregar.
import type { ClockConfig } from './clock'

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  motion: boolean // animações
  showTargets: boolean // mostrar destinos legais
  showMovable: boolean // anel laranja nas peças que podem mover
  rotate: boolean // girar o tabuleiro para quem está na vez
  sound: boolean // som ao mover e capturar
  lang: 'auto' | 'pt' | 'en' // idioma; auto = do navegador
  lastClock: ClockConfig | null
}

const KEY = 'jarmo.settings'
const DEFAULTS: Settings = { theme: 'system', motion: true, showTargets: true, showMovable: true, rotate: false, sound: true, lang: 'auto', lastClock: null }

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* sem storage: só nesta visita */
  }
  applySettings(s)
}

export function applySettings(s: Settings): void {
  const root = document.documentElement
  if (s.theme === 'system') delete root.dataset.theme
  else root.dataset.theme = s.theme
  // ligado = segue o sistema (prefers-reduced-motion); desligado = sem animação
  if (s.motion) delete root.dataset.motion
  else root.dataset.motion = 'off'
}
