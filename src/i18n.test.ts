import { expect, test } from 'vitest'
import { tr } from './i18n'

test('tr devolve o português e troca marcadores', () => {
  expect(tr('Olá', 'Hello')).toBe('Olá')
  expect(tr('{n} pontos de {quem}', '{n} points', { n: 3, quem: 'cima' })).toBe('3 pontos de cima')
  expect(tr('{x} fica', '{x}', {})).toBe('{x} fica')
})
