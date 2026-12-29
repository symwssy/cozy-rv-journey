/**
 * Cozy RV Procedural Audio Engine (Web Audio API)
 * 1) Independent 5-Channel White Noise Mixer:
 *    - rain (雨打车顶)
 *    - gravel (车轮压过碎石)
 *    - coffee (手冲咖啡水流与滴滤声)
 *    - fire (柴火/壁炉噼啪声)
 *    - ocean (远处海浪潮汐声)
 * 2) Multi-Station Cozy Radio & Guest Cassette Tapes
 * 3) Tactile Cozy Micro-Interaction SFX (Cat purr, wooden storage clack, Polaroid shutter, curtain swoosh, wonder chime)
 */

import {fieldAudio, openingFoley, wiperRate} from './fieldAudio.js'

export const RADIO_STATIONS = [
  { id: 'snow_piano', name: 'FM 88.6 雪山钢琴夜曲', chords: [[349.23, 440, 523.25, 659.25], [392, 493.88, 587.33, 659.25], [329.63, 392, 493.88, 587.33], [261.63, 329.63, 392, 493.88]], wave: 'sine', unlocked: true },
  { id: 'autumn_lofi', name: 'FM 94.2 秋日暖调 Lo-Fi', chords: [[293.66, 349.23, 440, 523.25], [392, 493.88, 587.33, 698.46], [261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392]], wave: 'triangle', unlocked: true },
  { id: 'tape_city', name: '离城纪念带 · 隧道尽头的蓝天', chords: [[311.13, 392, 466.16, 587.33], [261.63, 311.13, 392, 466.16], [349.23, 415.30, 523.25, 622.25], [233.08, 293.66, 349.23, 466.16]], wave: 'triangle', unlocked: false },
  { id: 'tape_folk', name: '采音纪念带 · 路上的回声', chords: [[329.63, 415.30, 493.88, 659.25], [220, 277.18, 329.63, 440], [246.94, 311.13, 369.99, 493.88], [329.63, 392, 493.88, 587.33]], wave: 'sine', unlocked: false },
];

export class CozyAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.masterEnabled = false;
    this.channels = {
      rain: { level: 0.0, gain: null },
      gravel: { level: 0.35, gain: null },
      coffee: { level: 0.0, gain: null },
      fire: { level: 0.0, gain: null },
      ocean: { level: 0.0, gain: null },
    };
    this.radioOn = true;
    this.stationIdx = 0;
    this.chordStep = 0;
    this.speedFactor = 0.5;
    this._intervals = [];
    this._unlocked = new Set(RADIO_STATIONS.filter(s => s.unlocked).map(s => s.id));
    this._samples = new Map();
    this._recording = null;
    this._stage = 'off';
    this._sceneSound = null;
    this._headphones = false;
    this._windowOpen = false;
  }

  _ensureCtx() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;
    // Window open/close acoustic filter (closed = warm cozy indoor muffle; open = crisp outdoor breeze!)
    this.windowFilter = this.ctx.createBiquadFilter();
    this.windowFilter.type = 'lowpass';
    this.windowFilter.frequency.value = 2600;
    this._travelGain = this.ctx.createGain();
    this.windowFilter.connect(this._travelGain);
    // A separate path for the old headphones keeps recorded tapes and quiet
    // near-field effects clear without changing the window or the master mix.
    this._earFilter = this.ctx.createBiquadFilter();
    this._earFilter.type = 'lowpass';
    this._earFilter.Q.value = -.5;
    this._earGain = this.ctx.createGain();
    this._travelGain.connect(this._earFilter);
    this._earFilter.connect(this._earGain);
    this._earGain.connect(this.masterGain);
    this.setWindowOpen(this._windowOpen);
    this.setHeadphones(this._headphones);
    this.masterGain.connect(this.ctx.destination);
    this._mixScene();

    const sr = this.ctx.sampleRate;
    const len = sr * 4;
    const brownBuf = this.ctx.createBuffer(1, len, sr);
    const pinkBuf = this.ctx.createBuffer(1, len, sr);
    const whiteBuf = this.ctx.createBuffer(1, len, sr);
    const bD = brownBuf.getChannelData(0);
    const pD = pinkBuf.getChannelData(0);
    const wD = whiteBuf.getChannelData(0);

    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      wD[i] = w;
      last = (last + 0.02 * w) / 1.02;
      bD[i] = last * 3.1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      pD[i] = (b0 + b1 + b2 + w * 0.08) * 1.65;
    }

    const makeLoop = (buf, filterType, freq, q = 0.8) => {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const flt = this.ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.value = freq;
      flt.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.value = 0.0;
      src.connect(flt);
      flt.connect(g);
      g.connect(this.windowFilter);
      src.start();
      return { g, flt };
    };

    // 1. Rain on RV roof
    this.channels.rain.gain = makeLoop(pinkBuf, 'bandpass', 1280, 0.65).g;
    // 2. Gravel / road tire crunch
    const grav = makeLoop(brownBuf, 'lowpass', 210, 0.7);
    this.channels.gravel.gain = grav.g;
    this.gravelFilter = grav.flt;
    // 3. Hand-pour coffee gentle trickle
    this.channels.coffee.gain = makeLoop(whiteBuf, 'bandpass', 2600, 1.4).g;
    // 4. Crackling campfire warm bed (+ random crackle pops below)
    this.channels.fire.gain = makeLoop(brownBuf, 'lowpass', 340, 0.9).g;
    // 5. Distant ocean waves (LFO modulated surf!)
    const ocean = makeLoop(pinkBuf, 'lowpass', 460, 0.6);
    this.channels.ocean.gain = ocean.g;
    const waveLfo = this.ctx.createOscillator();
    waveLfo.frequency.value = 0.12;
    const waveDepth = this.ctx.createGain();
    waveDepth.gain.value = 260;
    waveLfo.connect(waveDepth);
    waveDepth.connect(ocean.flt.frequency);
    waveLfo.start();

    // Periodic crackle pops for fire & delicate drips for coffee
    this._intervals.push(setInterval(() => {
      if (!this.masterEnabled || !this.ctx || this.ctx.state !== 'running') return;
      if (this.channels.fire.level > 0.08 && Math.random() < 0.55) {
        this._playSparkPop(this.channels.fire.level * 0.14);
      }
      if (this.channels.coffee.level > 0.08 && Math.random() < 0.65) {
        this._playWaterDrop(this.channels.coffee.level * 0.12);
      }
    }, 340));

    // Cozy Radio melody timer
    this._intervals.push(setInterval(() => {
      if (!this.masterEnabled || !this.radioOn || !this.ctx || this.ctx.state !== 'running') return;
      this._playRadioChord();
    }, 4600));
  }

  _playSparkPop(vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400 + Math.random() * 1800, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.025);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(g);
    g.connect(this._travelGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  _playWaterDrop(vol) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 700 + Math.random() * 550;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.055);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(this._travelGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  _playRadioChord() {
    if (this._inIntro()) return;
    const st = RADIO_STATIONS[this.stationIdx % RADIO_STATIONS.length];
    const notes = st.chords[this.chordStep % st.chords.length];
    this.chordStep++;
    const now = this.ctx.currentTime;
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = st.wave;
      osc.frequency.value = f;
      const t0 = now + idx * 0.22;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.024, t0 + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.8);
      osc.connect(g);
      g.connect(this._travelGain);
      osc.start(t0);
      osc.stop(t0 + 4.0);
    });
  }

  enableMaster(on) {
    this._ensureCtx();
    this.masterEnabled = on;
    if (!on) this._recording?.stop();
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(on ? 0.9 : 0.0, now, on ? .1 : .008);
    this._syncGains();
    if (on && this.radioOn) this._playRadioChord();
  }

  _inIntro() {
    return this._stage !== 'off' && this._stage !== 'clear';
  }

  // Can be called while waiting for a browser gesture. Only enableMaster(true)
  // should start the context for the first time or override an explicit mute.
  prologue(stage) {
    if (!['office','door','road','tunnel','clear','off'].includes(stage) || this._stage === stage) return false;
    this._stage = stage;
    if (this.ctx) this._mixScene();
    return true;
  }

  _mixScene() {
    const stage = this._stage;
    const buffer = stage === 'off' ? null : this._buffer(stage);
    const now = this.ctx.currentTime;
    // Suppress existing radio tails and mixer noise in the office as well as
    // during the drive. The player's actual channel settings remain untouched.
    this._travelGain.gain.setTargetAtTime(this._inIntro() ? 0 : 1, now, stage === 'clear' ? .65 : .042);
    if (this._sceneSound) {
      const {gain, source} = this._sceneSound;
      gain.gain.setTargetAtTime(0, now, .073);
      source.stop(now + .62);
      this._sceneSound = null;
    }
    if (!buffer) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, now, stage === 'door' ? .052 : .17);
    gain.connect(this.masterGain);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = stage !== 'clear';
    source.connect(gain);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (this._sceneSound?.source === source) this._sceneSound = null;
    };
    source.start(now);
    this._sceneSound = {gain, source, start:now};
  }

  wiperPhase(t) {
    const wetDrive = this._stage === 'road' && this._sceneSound && this.ctx.state !== 'closed';
    return wiperRate * (wetDrive ? this.ctx.currentTime - this._sceneSound.start : t);
  }

  setHeadphones(wearing) {
    this._headphones = !!wearing;
    if (!this._earFilter) return;
    const now = this.ctx.currentTime;
    this._earFilter.frequency.setTargetAtTime(wearing ? 560 : this.ctx.sampleRate / 2, now, .09);
    this._earGain.gain.setTargetAtTime(wearing ? .27 : 1, now, .09);
  }

  setChannel(name, level, enable = true) {
    if (!(name in this.channels)) return;
    this.channels[name].level = level;
    if (enable && level > 0 && !this.masterEnabled) this.enableMaster(true);
    this._syncGains();
  }

  setSpeedFactor(f) {
    this.speedFactor = f;
    this._syncGains();
  }

  setWindowOpen(isOpen) {
    this._windowOpen = !!isOpen;
    if (!this.ctx || !this.windowFilter) return;
    const now = this.ctx.currentTime;
    // Closed = cozy muffled 2200Hz indoor warmth; Open = airy 14000Hz outdoor soundscape!
    this.windowFilter.frequency.setTargetAtTime(isOpen ? 14000 : 2200, now, 0.35);
  }

  _syncGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.channels.rain.gain.gain.setTargetAtTime(this.channels.rain.level * 0.34, now, 0.25);
    this.channels.gravel.gain.gain.setTargetAtTime(this.channels.gravel.level * (0.08 + this.speedFactor * 0.32), now, 0.25);
    if (this.gravelFilter) this.gravelFilter.frequency.setTargetAtTime(120 + this.speedFactor * 180, now, 0.25);
    this.channels.coffee.gain.gain.setTargetAtTime(this.channels.coffee.level * 0.14, now, 0.25);
    this.channels.fire.gain.gain.setTargetAtTime(this.channels.fire.level * 0.24, now, 0.25);
    this.channels.ocean.gain.gain.setTargetAtTime(this.channels.ocean.level * 0.36, now, 0.35);
  }

  nextStation() {
    this._ensureCtx();
    if (!this.masterEnabled) this.enableMaster(true);
    const unlocked = RADIO_STATIONS.map((s, i) => ({ s, i })).filter((x) => this._unlocked.has(x.s.id));
    const curPos = unlocked.findIndex((x) => x.i === this.stationIdx);
    const next = unlocked[(curPos + 1) % unlocked.length];
    this.stationIdx = next.i;
    this.radioOn = true;
    this.playSfx('radio');
    setTimeout(() => this._playRadioChord(), 160);
    return next.s;
  }

  unlockStation(id) {
    if (this._unlocked.has(id) || !RADIO_STATIONS.some(s => s.id === id)) return false;
    this._unlocked.add(id);
    return true;
  }

  _buffer(kind) {
    if (!this._samples.has(kind)) {
      const synth = typeof kind === 'number' || kind === 'pour' ? fieldAudio : openingFoley;
      this._samples.set(kind, synth(this.ctx, kind));
    }
    return this._samples.get(kind);
  }

  _sample(kind, out) {
    const src = this.ctx.createBufferSource();
    src.buffer = this._buffer(kind);
    src.connect(out);
    src.start();
    return src;
  }

  stopRecording() {
    this._recording?.stop();
  }

  fieldRecording(chapter, onEnd) {
    if (!this.masterEnabled || !Number.isInteger(chapter) || chapter < 0 || chapter > 4) return false;
    this._ensureCtx();
    this._recording?.stop();
    const tape = this._sample(chapter, this.masterGain);
    this._recording = tape;
    tape.onended = () => {
      tape.disconnect();
      if (this._recording === tape) {
        this._recording = null;
        onEnd?.();
      }
    };
    return true;
  }

  /** Crisp cozy Web Audio micro-SFX */
  pastureBell(hz=460,level=.075) {
    if(!this.masterEnabled)return
    this._ensureCtx()
    const ctx=this.ctx,t=ctx.currentTime
    for(const [ratio,power,decay] of [[1,1,1.6],[2.71,.45,.68],[4.23,.22,.36]]){
      const o=ctx.createOscillator(),gain=ctx.createGain()
      o.frequency.value=hz*ratio
      gain.gain.setValueAtTime(level*power,t)
      gain.gain.exponentialRampToValueAtTime(.0001,t+decay)
      o.connect(gain).connect(this.masterGain);o.start(t);o.stop(t+decay)
    }
  }
  playSfx(kind) {
    if (!this.masterEnabled) return;
    this._ensureCtx();
    const now = this.ctx.currentTime;
    const out = this.masterGain;

    if(kind==='stomach'){
      const tone=this.ctx.createOscillator(),gain=this.ctx.createGain()
      tone.frequency.setValueAtTime(96,now)
      tone.frequency.exponentialRampToValueAtTime(47,now+.44)
      gain.gain.setValueAtTime(.0001,now)
      gain.gain.linearRampToValueAtTime(.076,now+.12)
      gain.gain.exponentialRampToValueAtTime(.0001,now+.61)
      tone.connect(gain).connect(out);tone.start(now);tone.stop(now+.65)
    } else if (kind === 'pour' || kind === 'pack') {
      this._sample(kind, out);
    } else if (kind === 'clack') {
      // Crisp wooden Tetris storage placement clack!
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.06);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (kind === 'shutter') {
      // Vintage Polaroid camera mechanical shutter click!
      [0, 0.065].forEach((dt, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx === 0 ? 1800 : 950, now + dt);
        osc.frequency.exponentialRampToValueAtTime(120, now + dt + 0.03);
        g.gain.setValueAtTime(0.14, now + dt);
        g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.04);
        osc.connect(g);
        g.connect(out);
        osc.start(now + dt);
        osc.stop(now + dt + 0.045);
      });
    } else if (kind === 'purr') {
      // Gentle cozy cat purr vibration
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 110;
      lfo.frequency.value = 24;
      lfoG.gain.value = 0.08;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      lfo.connect(lfoG);
      lfoG.connect(g.gain);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.95);
      lfo.stop(now + 0.95);
    } else if (kind === 'chime') {
      // Magical rare wonder / souvenir unlock sparkle chime
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        const t0 = now + i * 0.09;
        g.gain.setValueAtTime(0.08, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
        osc.connect(g);
        g.connect(out);
        osc.start(t0);
        osc.stop(t0 + 1.15);
      });
    } else if (kind === 'radio') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }
}
