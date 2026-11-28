// Flags das variações (fonte: docs/04 e docs/05; decisões em docs/99).
// Um preset = um RuleConfig. 'custom' parte de um preset e deixa editar tudo.
export interface RuleConfig {
  // movimento: 'any' = qualquer aresta; 'forward-or-side' = nunca diminui a fileira do ponto de
  // vista do dono (Jazir); '...-unless-promoted' = promovidas/marcadas podem recuar (Jazir HH)
  movement: 'any' | 'forward-or-side' | 'forward-or-side-unless-promoted'
  jasirEdge: boolean // liga 21—22
  // quem captura vira promovida (= marcada / guarda). LUDOS: só se a captura for fora do campo inimigo
  promotion: 'on-capture' | 'on-capture-outside-camp'
  // destino da peça capturada: 'off' = fora do tabuleiro, pode voltar; 'dead' = nunca volta.
  // Ao ser capturada a peça sempre perde a promoção.
  capturedCommon: 'off' | 'dead'
  capturedPromoted: 'off' | 'dead'
  // reposição: 'promoted-in-camp' (Jarmo) = cada promovida própria no campo inimigo dá direito a
  // repor 1 peça 'off' numa casa livre da fileira inicial; a promovida usada é rebaixada. Sem peça
  // 'off' o direito fica guardado (decisão 4); sem casa livre espera sem gastar turno (decisão 5).
  // 'turn-cost' (Jazir) = repor 1 peça 'off' é o lance do turno.
  reentry: 'promoted-in-camp' | 'turn-cost' | 'none'
  reentryOptional: boolean // LUDOS: pode adiar a reposição
  campCapturable: boolean // peças paradas no campo inimigo podem ser capturadas
  homeRowProtected: boolean // Jazir OCA: peça na própria fileira inicial não é capturada, salvo se o captor não tem outro lance
  // vai-e-volta da mesma peça entre as mesmas 2 casas, contado em lances seguidos do jogador.
  // 'block': o lance que seria o (moves+1)-ésimo é ilegal. 'ends-game': quando os dois jogadores
  // chegam a `moves` lances de vai-e-volta seguidos, a partida acaba.
  repetition: { kind: 'none' } | { kind: 'block'; moves: number } | { kind: 'ends-game'; moves: number }
  loserMayEnd: boolean // LUDOS: quem está atrás nos pontos pode encerrar
  // pontos: '2-1' = 2 por peça no campo inimigo, 1 por outra no tabuleiro;
  // 'living-winner' = vencedor 1 por peça no tabuleiro, perdedor 0 (decisão 11: fora não conta); 'none'
  scoring: '2-1' | 'living-winner' | 'none'
  // vencedor: 'points' = mais pontos; 'camp-count' = mais peças no campo inimigo (HH);
  // 'ender' = quem levou todas ao campo (ou o oponente de quem ficou sem lance)
  winnerBy: 'points' | 'camp-count' | 'ender'
  tiebreak: 'draw' | 'more-in-camp'
  seriesGames: 2 | 4 | 6
}

export type PresetId =
  | 'jarmo-oca' | 'jarmo-brainking' | 'jarmo-hidden' | 'jarmo-bead' | 'jarmo-ludos'
  | 'jasir-oca' | 'jasir-hidden' | 'jasyr-ludos'

// Padrão adotado pelo usuário (2026-11-28): Jarmo = BrainKing/Ludosofia, Jazir = ocastudios.
// Os outros presets ficam só no motor (comparação pelos bots).
export const DEFAULT_PRESETS = { jarmo: 'jarmo-brainking', jazir: 'jasir-oca' } as const satisfies Record<string, PresetId>

const JARMO: RuleConfig = {
  movement: 'any',
  jasirEdge: false,
  promotion: 'on-capture',
  capturedCommon: 'off',
  capturedPromoted: 'off',
  reentry: 'promoted-in-camp',
  reentryOptional: false,
  campCapturable: true,
  homeRowProtected: false,
  repetition: { kind: 'block', moves: 4 }, // adotado (BrainKing): o 5º lance de vai-e-volta é bloqueado
  loserMayEnd: false,
  scoring: '2-1',
  winnerBy: 'points',
  tiebreak: 'draw',
  seriesGames: 2,
}

export const PRESETS: Record<PresetId, RuleConfig> = {
  'jarmo-oca': { ...JARMO },
  // adotado pelo usuário (2026-11-28): pode não repor e manter a peça promovida (direito guardado)
  'jarmo-brainking': { ...JARMO, reentryOptional: true },
  'jarmo-hidden': { ...JARMO, repetition: { kind: 'none' }, winnerBy: 'camp-count' },
  'jarmo-bead': { ...JARMO, repetition: { kind: 'block', moves: 1 } },
  'jarmo-ludos': {
    ...JARMO,
    promotion: 'on-capture-outside-camp',
    reentryOptional: true,
    repetition: { kind: 'ends-game', moves: 4 },
    loserMayEnd: true,
    tiebreak: 'more-in-camp',
  },
  'jasir-oca': {
    ...JARMO,
    movement: 'forward-or-side',
    jasirEdge: true,
    capturedCommon: 'dead',
    reentry: 'turn-cost',
    homeRowProtected: true,
    scoring: 'living-winner',
    winnerBy: 'ender',
  },
  'jasir-hidden': {
    ...JARMO,
    movement: 'forward-or-side-unless-promoted',
    repetition: { kind: 'none' },
    winnerBy: 'camp-count',
  },
  'jasyr-ludos': {
    ...JARMO,
    movement: 'forward-or-side',
    jasirEdge: true,
    promotion: 'on-capture-outside-camp',
    capturedCommon: 'dead',
    reentry: 'turn-cost',
    campCapturable: false,
    repetition: { kind: 'ends-game', moves: 4 },
    scoring: 'none',
    winnerBy: 'ender',
  },
}
