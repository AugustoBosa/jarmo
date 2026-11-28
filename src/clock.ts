import { type Side, opponent } from './engine/board'

export interface ClockConfig { minutes: number; increment: number } // incremento em segundos
export const CLOCK_PRESETS: ClockConfig[] = [
  { minutes: 3, increment: 2 },
  { minutes: 5, increment: 3 },
  { minutes: 10, increment: 5 },
  { minutes: 15, increment: 10 },
]

export interface Clock {
  remaining: Record<Side, number> // ms
  increment: number // ms
  running: Side | null
  since: number | null
  flagged: Side | null
}

export function newClock(cfg: ClockConfig): Clock {
  const ms = cfg.minutes * 60000
  return { remaining: { top: ms, bottom: ms }, increment: cfg.increment * 1000, running: null, since: null, flagged: null }
}

// Restante de cada lado descontando o que o lado correndo gastou ate `now` (nunca negativo)
function settle(c: Clock, now: number): Record<Side, number> {
  const remaining = { ...c.remaining }
  if (c.running !== null && c.since !== null) {
    remaining[c.running] = Math.max(0, remaining[c.running] - Math.max(0, now - c.since))
  }
  return remaining
}

export function elapsed(c: Clock, now: number): Record<Side, number> {
  return settle(c, now)
}

export function start(c: Clock, side: Side, now: number): Clock {
  if (c.flagged !== null) return c
  const base = c.running !== null ? pause(c, now) : c
  return { ...base, running: side, since: now }
}

export function press(c: Clock, now: number): Clock {
  const side = c.running
  if (side === null || c.since === null || c.flagged !== null) return c
  const remaining = settle(c, now)
  if (remaining[side] === 0) return { ...c, remaining, running: null, since: null, flagged: side }
  remaining[side] += c.increment
  return { ...c, remaining, running: opponent(side), since: now }
}

export function pause(c: Clock, now: number): Clock {
  if (c.running === null) return c
  return { ...c, remaining: settle(c, now), running: null, since: null }
}

export function tick(c: Clock, now: number): Clock {
  const side = c.running
  if (side === null) return c
  const remaining = settle(c, now)
  if (remaining[side] > 0) return c
  return { ...c, remaining, running: null, since: null, flagged: side }
}
