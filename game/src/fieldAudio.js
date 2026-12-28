// A given tape always sounds the same, including after reloading the album.
// Synthesize mono samples lazily and reuse the same buffer on repeated plays.
export function fieldAudio(ctx, kind) {
  const rate = 24000
  const duration = kind === 'pour' ? 1.18 : 4.3
  const buffer = ctx.createBuffer(1, Math.round(duration * rate), rate)
  const samples = buffer.getChannelData(0)
  const { sin, exp, PI } = Math
  const tau = 2 * PI
  let seed = 117 + (kind === 'pour' ? 5 : kind)
  const rnd = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  function layer(start, span, voice) {
    const from = Math.round(start * rate)
    const end = Math.min(samples.length, from + Math.round(span * rate))
    for (let i = from; i < end; i++) {
      const t = (i - from) / rate
      samples[i] += voice(t, t / span)
    }
  }
  // Subtract two one-pole low-pass filters to isolate the sound of air or water.
  function gust(start, span, bass, treble, level) {
    const a = 1 - exp(-tau * bass / rate), b = 1 - exp(-tau * treble / rate)
    let slow = 0, fast = 0
    layer(start, span, (_, f) => {
      const noise = 2 * rnd() - 1
      slow += a * (noise - slow)
      fast += b * (noise - fast)
      return (fast - slow) * level * sin(PI * f)
    })
  }
  function clink(t, hz, level, decay) {
    // Inharmonic resonances of metal or glass, struck at uneven intervals.
    layer(t, decay, (s, f) => {
      const p = tau * hz * s
      return level * (1 - exp(-1600 * s)) * exp(-6 * f) *
        (sin(p) + .57 * sin(1.694 * p) + .31 * sin(2.461 * p) + .18 * sin(3.7 * p))
    })
  }
  if (kind === 0) {
    // Sheep crossing the slope. The two nearest collars are different sizes.
    gust(0, duration, 150, 920, .065)
    for (const t of [.08, .48, 1.14, 1.94, 2.55, 2.98, 3.41]) {
      clink(t, 518 + rnd() * 10, .057, .91)
      clink(t + .045 + rnd() * .3, 735 + rnd() * 17, .026, .66)
    }
    let phase = 0
    layer(1.22, 1.05, (s, f) => {
      phase += tau * (235 + 47 * sin(PI * f) - 48 * f + 6 * sin(53 * s)) / rate
      return .014 * sin(PI * f) * (1 + .46 * sin(51 * s)) *
        (sin(phase) + .8 * sin(phase * 2) + sin(phase * 3) + .44 * sin(phase * 5))
    })
  } else if (kind === 1) {
    // Rolling gusts and the short dry scratches of wheat heads.
    gust(0, 2.45, 85, 680, .16)
    gust(1.61, 2.69, 185, 1380, .11)
    for (let i = 0; i < 155; i++) gust(rnd() * 4.11, .035 + rnd() * .15, 2600, 6700, .008 + rnd() * .029)
  } else if (kind === 2) {
    // Surf rolling up the beach and catching the hanging glass chimes.
    gust(0, 3.65, 39, 395, .25)
    gust(.58, 1.91, 240, 3200, .053)
    gust(2.1, 2.2, 60, 730, .13)
    for (const t of [.78, .89, 1.63, 2.92, 3.09]) clink(t, 1337 + rnd() * 639, .028, 1.64)
  } else if (kind === 3) {
    gust(0, duration, 190, 1800, .043)
    // Wing harmonics bend downwards as each bee passes by.
    for (const start of [.04, 1.77]) {
      let phase = 0
      layer(start, 2.53, (s, f) => {
        phase += tau * (247 - 62 * f + 9 * sin(21 * s) + 3 * sin(89 * s)) / rate
        return .03 * sin(PI * f) ** 2 * (sin(phase) + .47 * sin(phase * 2) + .31 * sin(phase * 4))
      })
    }
  } else {
    // A continuous brook, or a pour that breaks up into a few trailing drops.
    const pour = kind === 'pour'
    gust(0, pour ? .82 : duration, 220, 3210, .1)
    for (let t = .03; t < duration - .11; t += .008 + rnd() * (pour && t > .72 ? .14 : .046)) {
      const hz = (pour ? 720 + 630 * t : 392) + rnd() * 1340
      const level = .012 + rnd() * .03
      layer(t, .095, (s, f) => level * sin(tau * hz * s * (1 + .33 * f)) * exp(-7 * f))
    }
  }
  // Gentle edge fades avoid any discontinuity at the end of a field recording.
  for (let i = 0; i < samples.length; i++) samples[i] *= Math.min(1, i / 480, (samples.length - 1 - i) / 2100)
  return buffer
}

// The windshield blade repeats once per visual cycle. Use four full sweeps in
// the loop so the smaller raindrops don't repeat with every pass.
export const wiperRate = 3.45
export function openingFoley(ctx, stage) {
  const rate = 24000, tau = 2 * Math.PI
  const seconds = {office: 5, door: 4, road: 4 * tau / wiperRate, tunnel: 4, clear: 3.1, pack: .94}[stage]
  const buffer = ctx.createBuffer(1, Math.round(seconds * rate), rate)
  const data = buffer.getChannelData(0)
  const {sin, cos, exp} = Math
  let seed = 317
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const burst = (at, span, level, hz, damping) => {
    const start = Math.round(at * rate)
    for (let n = 0; n < span * rate && n + start < data.length; n++) {
      const t = n / rate
      data[n + start] += level * exp(-damping * t / span) *
        (sin(tau * hz * t) + .48 * (2 * rand() - 1))
    }
  }
  if (stage === 'pack') {
    // Two hollow flap folds, the interrupted pull of adhesive tape and a snap.
    burst(.018, .16, .083, 158, 6)
    burst(.19, .16, .074, 119, 6)
    for (let t = .31; t < .74; t += .002 + rand() * .006) {
      burst(t, .026, .022 + .02 * rand(), 1490 + rand() * 2200, 5)
    }
    burst(.754, .09, .072, 2430, 8)
    burst(.79, .14, .062, 162, 6)
    return buffer
  }
  // One source of noise split into several frequency bands. Closed glazing
  // suppresses the airy upper band; the open doorway lets those drops through.
  let low = 0, middle = 0, high = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, white = rand() * 2 - 1
    low += .035 * (white - low)
    middle += .24 * (white - middle)
    high += .69 * (white - high)
    const rain = middle - low, hiss = high - middle
    if (stage === 'office') {
      const phase = tau * 100 * t
      const ballast = sin(phase) + .24 * sin(phase * 2) + .17 * sin(phase * 4)
      data[i] = .103 * low + .036 * rain + .009 * ballast * (1 + .14 * sin(tau * 1.4 * t))
    } else if (stage === 'door') {
      data[i] = .22 * low + .14 * rain + .073 * hiss
    } else if (stage === 'road') {
      const blade = t * wiperRate
      const speed = Math.abs(cos(blade))
      const rubber = (1 - speed) ** 19 * sin(tau * 138 * t + 3 * sin(81 * t))
      data[i] = .158 * low + .061 * rain + .026 * hiss +
        .026 * rubber + (.111 * rain + .043 * hiss) * speed ** 5
    } else if (stage === 'tunnel') {
      // Concrete reflections and the rumble of regularly spaced seams.
      const seam = (1 + cos(tau * 2.25 * t)) ** 12 / 4096
      data[i] = (.203 + .27 * seam) * low + .012 * sin(tau * 76 * t) +
        .31 * (data[i - 1750] || 0) + .2 * (data[i - 3631] || 0)
    } else if (stage === 'clear') {
      data[i] = (.087 * low + .056 * rain + .014 * hiss) * sin(Math.PI * t / seconds)
    }
  }
  if (['office', 'road', 'door'].includes(stage)) {
    for (let t = .04; t < seconds; t += .015 + rand() * .109) {
      const hz = stage === 'office' ? 275 : stage === 'road' ? 830 : 1650
      burst(t, .037, (.009 + .024 * rand()) * (stage === 'office' ? .42 : 1), hz * (.6 + rand()), 6)
    }
  }
  for (let i = 0; i < 144; i++) {
    data[i] *= i / 144
    data[data.length - 1 - i] *= i / 144
  }
  return buffer
}
