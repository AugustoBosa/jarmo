// Sons de peça sintetizados (Web Audio), sem arquivos de áudio.
let ctx: AudioContext | null = null

// batida curta de madeira: seno que cai de tom e some em ~0,15 s
function knock(at: number, freq: number, vol: number) {
  const o = ctx!.createOscillator()
  const g = ctx!.createGain()
  o.frequency.setValueAtTime(freq, at)
  o.frequency.exponentialRampToValueAtTime(freq * 0.55, at + 0.12)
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

export function playSound(kind: 'move' | 'capture', promoted = false): void {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const t = ctx.currentTime + 0.01
    if (kind === 'move') knock(t, 420, 0.2)
    else { knock(t, 240, 0.3); knock(t + 0.08, 500, 0.18) }
    // promoção: duas notas subindo (quinta), depois do lance
    if (promoted) { bell(t + 0.18, 330, 0.14); bell(t + 0.3, 495, 0.12) }
  } catch {
    /* sem Web Audio: fica mudo */
  }
}
