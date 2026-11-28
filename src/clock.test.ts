import { describe, it, expect } from 'vitest'
import { CLOCK_PRESETS, newClock, start, elapsed, press, pause, tick } from './clock'

const MIN3 = 180000
const cfg = CLOCK_PRESETS[0] // 3 min + 2 s

describe('clock', () => {
  it('newClock: ambos com o tempo inicial, parado', () => {
    const c = newClock(cfg)
    expect(c.remaining).toEqual({ top: MIN3, bottom: MIN3 })
    expect(c.increment).toBe(2000)
    expect(c.running).toBeNull()
    expect(c.since).toBeNull()
    expect(c.flagged).toBeNull()
  })

  it('start + elapsed desconta o tempo do lado correndo', () => {
    const c = start(newClock(cfg), 'top', 1000)
    expect(elapsed(c, 2500)).toEqual({ top: MIN3 - 1500, bottom: MIN3 })
  })

  it('press soma incremento ao lado que jogou e passa a vez', () => {
    const c = press(start(newClock(cfg), 'top', 0), 4000)
    expect(c.remaining.top).toBe(MIN3 - 4000 + 2000)
    expect(c.running).toBe('bottom')
    expect(c.since).toBe(4000)
  })

  it('pause desconta e para, sem incremento', () => {
    const c = pause(start(newClock(cfg), 'top', 0), 3000)
    expect(c.remaining.top).toBe(MIN3 - 3000)
    expect(c.running).toBeNull()
    expect(c.since).toBeNull()
  })

  it('tick marca flagged quando o tempo zera', () => {
    const s = start(newClock(cfg), 'top', 0)
    const c = tick(s, MIN3)
    expect(c.flagged).toBe('top')
    expect(c.remaining.top).toBe(0)
    expect(c.running).toBeNull()
    expect(tick(s, MIN3 - 1)).toBe(s)
  })

  it('press depois de zerar marca flagged sem incremento', () => {
    const c = press(start(newClock(cfg), 'top', 0), MIN3 + 5000)
    expect(c.flagged).toBe('top')
    expect(c.remaining.top).toBe(0)
    expect(c.remaining.bottom).toBe(MIN3)
    expect(c.running).toBeNull()
  })

  it('elapsed nunca fica negativo', () => {
    const c = start(newClock(cfg), 'top', 1000)
    expect(elapsed(c, 999999999).top).toBe(0)
    expect(elapsed(c, -5000).top).toBe(MIN3)
  })
})
