// A série em andamento: configurada só na preparação, jogada na tela de partida.
import { DEFAULT_PRESETS, PRESETS, type RuleConfig } from './engine/rules'
import { newGame, type GameState } from './engine/game'
import { newSeries, nextGame, recordGame, type Player, type Series } from './engine/series'
import { newClock, type Clock, type ClockConfig } from './clock'
import { rng } from './engine/rng'
import type { Side } from './engine/board'
import { PositionTable } from './bots/position-table'

export interface MatchConfig {
  game: 'jarmo' | 'jazir'
  games: 1 | 2 | 4 | 8
  starter: 'random' | Player
  clock: ClockConfig | null
  names: Record<Player, string>
  bot: string | null // id do bot que joga como B (src/bots/bot.ts); null = duas pessoas
}

export interface Match {
  config: MatchConfig
  rules: RuleConfig
  series: Series
  aSide: Side // lado do jogador A nesta partida
  state: GameState
  undo: GameState[]
  clock: Clock | null
  recorded: boolean // resultado desta partida já entrou na série
  table: PositionTable // posições desta série; gravadas no navegador ao fim de cada partida
  rand: () => number // sorteio do bot
}

export let match: Match | null = null

export function startMatch(config: MatchConfig): void {
  let series = newSeries(config.games, rng(Date.now()))
  if (config.starter !== 'random') series = { ...series, firstStarter: config.starter }
  const rules = PRESETS[DEFAULT_PRESETS[config.game]]
  match = { config, rules, series, aSide: 'bottom', state: newGame(rules, 'bottom'), undo: [], clock: null, recorded: false, table: new PositionTable(), rand: rng(Date.now() ^ 0x9e3779b9) }
  startGame()
}

// começa a próxima partida da série; false quando a série acabou
export function startGame(): boolean {
  if (!match) return false
  const next = nextGame(match.series)
  if (!next) return false
  match.aSide = next.aSide
  match.state = newGame(match.rules, next.first)
  match.undo = []
  match.clock = match.config.clock ? newClock(match.config.clock) : null
  match.recorded = false
  return true
}

export function recordResult(): void {
  if (!match || match.recorded || !match.state.result) return
  match.series = recordGame(match.series, match.aSide, match.state.result)
  match.recorded = true
}

export const presetOf = (c: MatchConfig) => DEFAULT_PRESETS[c.game]
export const isBotTurn = (): boolean => !!match?.config.bot && !match.state.result && playerOf(match.state.turn) === 'B'

export const playerOf = (side: Side): Player => (match && side === match.aSide ? 'A' : 'B')
export const sideOf = (p: Player): Side => (match!.aSide === 'bottom') === (p === 'A') ? 'bottom' : 'top'
