/**
 * Ambient sound of each space, synthesised live with the Web Audio API: no audio files,
 * so no licence or download weight. Quiet on purpose (a museum, not a game arcade).
 *
 *   gallery / labs : air handling, soft equipment hum
 *   bioprint       : + slow monitor beep, a pump breathing
 *   dreamvision    : a low, slow pad and distant chimes (calmer, darker)
 *   animalink      : + a purr or a little chirp now and then
 *   memotaste      : warmer room tone, something simmering, a clink of glass
 *   forest         : wind in the leaves, birds calling now and then
 *   station        : quiet room tone, wind outside, a radio ping
 *   ocean          : surf, a deep rumble, a whale call now and then
 *   garden         : evening air, a few soft chimes
 *   other places   : a soft room tone (their own ambiences come with their rooms)
 *
 * The browser only allows sound after a click or a key: the context starts on the first one.
 * Muted with the sound button / setting (settings.ts).
 */
import { onSettingsChange, settings } from '../settings';
import { attachSfx, setSfxPlace } from './sfx';

type Cue = 'start' | 'step' | 'done';

interface Ambience {
  gain: GainNode;
  nodes: AudioScheduledSourceNode[];
  /** Called ~10 times per second to schedule occasional sounds. */
  tick?: (now: number) => void;
}

const VOLUME = 0.9;

export class Soundscape {
  private ctx?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private current?: { key: string; amb: Ambience };
  private wanted = 'hall';
  private timer = 0;

  constructor() {
    const unlock = () => {
      if (!this.ctx) this.start();
      else if (this.ctx.state === 'suspended' && settings.sound) void this.ctx.resume();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    onSettingsChange(() => this.applyMute());
  }

  /** The place the visitor is in: a zone id, else a room id. */
  setPlace(key: string): void {
    this.wanted = key;
    setSfxPlace(key);
    if (this.ctx && this.current?.key !== this.placeKey(key)) this.switchTo(this.placeKey(key));
  }

  /** Short feedback sounds for exhibit interactions. */
  cue(kind: Cue): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !settings.sound) return;
    const t = ctx.currentTime;
    const notes = kind === 'start' ? [523, 659] : kind === 'done' ? [659, 784, 1047] : [880];
    notes.forEach((f, i) => this.blip(f, t + i * 0.09, 0.22, 0.035, 'sine', this.master!));
  }

  // ------------------------------------------------------------ engine
  private start(): void {
    try {
      this.ctx = new AudioContext();
    } catch {
      return; // no Web Audio: silent museum
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = settings.sound ? VOLUME : 0;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    attachSfx(this.ctx, this.master, this.noise);
    this.switchTo(this.placeKey(this.wanted));
    this.timer = window.setInterval(() => {
      if (this.ctx && this.ctx.state === 'running') this.current?.amb.tick?.(this.ctx.currentTime);
    }, 100);
    if (!settings.sound) void this.ctx.suspend();
  }

  private applyMute(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(settings.sound ? VOLUME : 0, t, 0.15);
    if (settings.sound) void ctx.resume();
    else window.setTimeout(() => !settings.sound && void ctx.suspend(), 600);
  }

  private placeKey(key: string): string {
    return key in BUILDERS ? key : key === 'tech' ? 'gallery' : 'hall';
  }

  private switchTo(key: string): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const old = this.current;
    if (old) {
      old.amb.gain.gain.setTargetAtTime(0, t, 0.5);
      window.setTimeout(() => {
        old.amb.nodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            /* already stopped */
          }
        });
        old.amb.gain.disconnect();
      }, 2500);
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, t, 0.6);
    gain.connect(this.master!);
    const amb: Ambience = { gain, nodes: [] };
    BUILDERS[key](this, amb);
    this.current = { key, amb };
  }

  // ------------------------------------------------------------ building blocks (used by BUILDERS)
  get audio(): AudioContext {
    return this.ctx!;
  }

  /** Looping filtered noise (air, room tone, water…). */
  noiseBed(amb: Ambience, type: BiquadFilterType, freq: number, level: number, q = 0.7): BiquadFilterNode {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = level;
    src.connect(f).connect(g).connect(amb.gain);
    src.start();
    amb.nodes.push(src);
    return f;
  }

  /** A steady tone, optionally breathing with a slow LFO on its level. */
  tone(amb: Ambience, freq: number, level: number, lfoHz = 0, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = level;
    o.connect(g).connect(amb.gain);
    o.start();
    amb.nodes.push(o);
    if (lfoHz > 0) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = lfoHz;
      const depth = ctx.createGain();
      depth.gain.value = level * 0.8;
      lfo.connect(depth).connect(g.gain);
      lfo.start();
      amb.nodes.push(lfo);
    }
  }

  /** One short note with a fast attack and an exponential decay. */
  blip(freq: number, at: number, dur: number, level: number, type: OscillatorType, out: AudioNode, glide = 1): void {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (glide !== 1) o.frequency.exponentialRampToValueAtTime(freq * glide, at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  /** A burst of filtered noise shaped by an envelope (pump breath, purr…). */
  breath(at: number, dur: number, freq: number, level: number, out: AudioNode, amHz = 0): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise!;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(level, at + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g);
    if (amHz > 0) {
      const am = ctx.createGain();
      am.gain.value = 0;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = amHz;
      const depth = ctx.createGain();
      depth.gain.value = 1;
      lfo.connect(depth).connect(am.gain);
      g.connect(am).connect(out);
      lfo.start(at);
      lfo.stop(at + dur + 0.05);
    } else g.connect(out);
    src.start(at, Math.random());
    src.stop(at + dur + 0.05);
  }
}

/** Calls fn at random intervals in [min, max] seconds. */
function every(min: number, max: number, fn: (at: number) => void): (now: number) => void {
  let next = 0;
  return (now) => {
    if (next === 0) next = now + min + Math.random() * (max - min);
    if (now < next) return;
    fn(now + 0.05);
    next = now + min + Math.random() * (max - min);
  };
}

const lab = (s: Soundscape, a: Ambience, level = 1) => {
  s.noiseBed(a, 'lowpass', 280, 0.05 * level);
  s.tone(a, 100, 0.004 * level);
  s.tone(a, 200, 0.0015 * level);
};

const BUILDERS: Record<string, (s: Soundscape, a: Ambience) => void> = {
  hall(s, a) {
    s.noiseBed(a, 'lowpass', 520, 0.035);
  },
  gallery(s, a) {
    lab(s, a);
    a.tick = every(7, 14, (at) => s.blip(1320, at, 0.12, 0.006, 'sine', a.gain));
  },
  bioprint(s, a) {
    lab(s, a);
    let beat = 0;
    const pump = every(3.5, 5, (at) => s.breath(at, 1.8, 520, 0.03, a.gain));
    a.tick = (now) => {
      if (now >= beat) {
        if (beat > 0) s.blip(960, beat, 0.09, 0.012, 'sine', a.gain);
        beat = Math.max(now, beat) + 1.1;
      }
      pump(now);
    };
  },
  dreamvision(s, a) {
    s.noiseBed(a, 'lowpass', 180, 0.03);
    s.tone(a, 110, 0.012, 0.07);
    s.tone(a, 164.8, 0.008, 0.05);
    s.tone(a, 220.6, 0.005, 0.09);
    a.tick = every(6, 11, (at) => {
      const f = [880, 990, 1175, 1320][Math.floor(Math.random() * 4)];
      s.blip(f, at, 2.4, 0.01, 'sine', a.gain);
    });
  },
  animalink(s, a) {
    lab(s, a, 0.8);
    let purr = true;
    a.tick = every(9, 16, (at) => {
      if (purr) s.breath(at, 1.8, 140, 0.09, a.gain, 24);
      else [0, 0.16].forEach((d) => s.blip(1900, at + d, 0.12, 0.012, 'sine', a.gain, 1.35));
      purr = !purr;
    });
  },
  forest(s, a) {
    const wind = s.noiseBed(a, 'bandpass', 900, 0.03, 0.5);
    void wind;
    a.tick = every(2.5, 6, (at) => {
      // a little two- or three-note bird call
      const base = 2200 + Math.random() * 1400;
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) s.blip(base * (1 + (i % 2) * 0.18), at + i * 0.13, 0.09, 0.008, 'sine', a.gain, 1.25);
    });
  },
  station(s, a) {
    s.noiseBed(a, 'lowpass', 420, 0.03);
    s.noiseBed(a, 'bandpass', 300, 0.012, 0.4);
    a.tick = every(10, 18, (at) => [0, 0.2].forEach((d) => s.blip(1560, at + d, 0.08, 0.006, 'square', a.gain)));
  },
  ocean(s, a) {
    s.noiseBed(a, 'lowpass', 380, 0.05);
    s.tone(a, 55, 0.006, 0.05);
    const surf = every(5, 8, (at) => s.breath(at, 3.2, 420, 0.035, a.gain));
    const whale = every(14, 24, (at) => s.blip(180 + Math.random() * 60, at, 2.2, 0.01, 'sine', a.gain, 1.5));
    a.tick = (now) => {
      surf(now);
      whale(now);
    };
  },
  garden(s, a) {
    s.noiseBed(a, 'lowpass', 600, 0.025);
    a.tick = every(7, 13, (at) => {
      const f = [784, 988, 1175][Math.floor(Math.random() * 3)];
      s.blip(f, at, 2.0, 0.006, 'sine', a.gain);
    });
  },
  memotaste(s, a) {
    s.noiseBed(a, 'lowpass', 650, 0.03);
    s.tone(a, 90, 0.003);
    const bubbles = every(0.12, 0.35, (at) => s.blip(260 + Math.random() * 380, at, 0.05, 0.004 + Math.random() * 0.006, 'sine', a.gain, 1.6));
    const clink = every(8, 14, (at) => {
      s.blip(2400, at, 0.35, 0.006, 'sine', a.gain);
      s.blip(3620, at, 0.3, 0.004, 'sine', a.gain);
    });
    a.tick = (now) => {
      bubbles(now);
      clink(now);
    };
  },
};
