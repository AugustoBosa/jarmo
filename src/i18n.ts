// Tradução mínima no modelo do dog_chair: pt e en inline no ponto de uso, tr('pt', 'en').
// Valores entram por marcadores: tr('{n} pontos', '{n} points', { n }).
// Idioma: escolhido em Configurações; "auto" segue o navegador (pt* = português, resto = inglês).
// ponytail: só pt e en; outros idiomas entram com catálogos depois da validação (ver docs/11-regras-do-projeto.md).
import { loadSettings, type Settings } from './settings'

export type Idioma = 'pt' | 'en'

export function pickLang(lang: Settings['lang'], nav: string): Idioma {
  if (lang !== 'auto') return lang
  return nav.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

// fora do navegador (testes, bots em Node) fica em português
export const idioma: Idioma = typeof localStorage === 'undefined' ? 'pt' : pickLang(loadSettings().lang, navigator.language ?? 'pt')

export function tr(pt: string, en: string, vars?: Record<string, string | number>): string {
  const s = idioma === 'pt' ? pt : en
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s
}
