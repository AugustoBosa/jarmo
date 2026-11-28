// Sons do jogo sintetizados (Web Audio), sem arquivos de áudio. Tom grave e volume baixo.
let ctx: AudioContext | null = null

// batida curta de madeira: seno que muda de tom e some em ~0,15 s
function knock(at: number, freq: number, vol: number, fall = 0.55) {
  const o = ctx!.createOscillator()
  const g = ctx!.createGain()
  o.frequency.setValueAtTime(freq, at)
  o.frequency.exponentialRampToValueAtTime(freq * fall, at + 0.12)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.15)
  o.connect(g).connect(ctx!.destination)
  o.start(at)
  o.stop(at + 0.16)
}

// sino suave: tom fixo que soa ~0,6 s
function bell(at: number, freq: number, vol: number) {
  const o = ctx!.createOscillator()
  const g = ctx!.createGain()
  o.frequency.setValueAtTime(freq, at)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.6)
  o.connect(g).connect(ctx!.destination)
  o.start(at)
  o.stop(at + 0.62)
}

// cada som toca a partir de t e devolve quanto tempo ocupa antes do próximo
const SOUNDS = {
  select: (t: number) => { knock(t, 560, 0.07, 1.2); return 0.08 }, // pegar a peça: toque leve que sobe
  back: (t: number) => { knock(t, 300, 0.1, 0.8); return 0.12 }, // peça solta fora volta ao lugar
  move: (t: number) => { knock(t, 420, 0.2); return 0.18 },
  capture: (t: number) => { knock(t, 240, 0.3); knock(t + 0.08, 500, 0.18); return 0.18 },
  reenter: (t: number) => { knock(t, 330, 0.18); knock(t + 0.1, 440, 0.16); return 0.22 }, // peça volta à fileira inicial
  skip: (t: number) => { knock(t, 280, 0.12, 0.7); return 0.15 }, // não repor
  undo: (t: number) => { knock(t, 440, 0.12, 0.6); knock(t + 0.07, 330, 0.1, 0.6); return 0.15 },
  promote: (t: number) => { bell(t, 330, 0.14); bell(t + 0.12, 495, 0.12); return 0.5 }, // quinta que sobe
  start: (t: number) => { bell(t, 262, 0.1); bell(t + 0.14, 392, 0.1); return 0.4 }, // começo de partida
  end: (t: number) => { bell(t, 262, 0.14); bell(t + 0.16, 330, 0.13); bell(t + 0.32, 392, 0.12); bell(t + 0.48, 523, 0.1); return 1 }, // dó mi sol dó
  draw: (t: number) => { bell(t, 262, 0.13); bell(t + 0.18, 392, 0.12); bell(t + 0.36, 262, 0.11); return 0.9 }, // empate: vai e volta
  series: (t: number) => { // fim da série: arpejo e acorde final
    for (const [i, f] of [262, 330, 392, 523].entries()) bell(t + i * 0.14, f, 0.12)
    for (const f of [262, 330, 392, 523]) bell(t + 0.75, f, 0.08)
    return 1.4
  },
  tick: (t: number) => { knock(t, 520, 0.08); return 0.1 }, // relógio nos últimos 10 s
  tickFinal: (t: number) => { knock(t, 620, 0.14); return 0.1 }, // últimos 5 s
}
export type SoundName = keyof typeof SOUNDS

// toca os sons em sequência; quem chama confere se o som está ligado
export function play(...names: SoundName[]): void {
  if (!names.length) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    let t = ctx.currentTime + 0.01
    for (const n of names) t += SOUNDS[n](t)
  } catch {
    /* sem Web Audio: fica mudo */
  }
}
