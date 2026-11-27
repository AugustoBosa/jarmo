// Tradução mínima no modelo do dog_chair: pt e en inline no ponto de uso, tr('pt', 'en').
// Fase 1: só PT-BR é exibido. O inglês já fica escrito para não caçar strings depois.
// Valores entram por marcadores: tr('{n} pontos', '{n} points', { n }).
// ponytail: idioma fixo em 'pt'; detecção, catálogos e seletor entram com o 2º idioma (ver docs/12).
export type Idioma = 'pt' | 'en'
export const idioma: Idioma = 'pt'

export function tr(pt: string, en: string, vars?: Record<string, string | number>): string {
  const s = idioma === 'pt' ? pt : en
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s
}
