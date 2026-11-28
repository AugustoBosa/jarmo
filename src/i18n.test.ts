import { expect, test } from 'vitest'
import { pickLang, tr } from './i18n'

test('tr devolve o português e troca marcadores', () => {
  expect(tr('Olá', 'Hello')).toBe('Olá')
  expect(tr('{n} pontos de {quem}', '{n} points', { n: 3, quem: 'cima' })).toBe('3 pontos de cima')
  expect(tr('{x} fica', '{x}', {})).toBe('{x} fica')
})

test('pickLang: auto segue o navegador; escolha fixa vence', () => {
  expect(pickLang('auto', 'pt-BR')).toBe('pt')
  expect(pickLang('auto', 'en-US')).toBe('en')
  expect(pickLang('auto', 'es-ES')).toBe('en')
  expect(pickLang('pt', 'en-US')).toBe('pt')
  expect(pickLang('en', 'pt-BR')).toBe('en')
})
