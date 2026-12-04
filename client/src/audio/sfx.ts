/**
 * Sound effects, synthesised live with the Web Audio API like the ambiences (no audio files,
 * no licence, no download). They play through the Soundscape's output, so the sound button
 * (V) mutes them too. Kept short and soft: a museum, not an arcade.
 *
 *   step      footsteps of the local visitor; the sound follows the floor of the place
 *             (stone in the hall and labs, leaves in the forest, gravel in the garden,
 *             metal grating in the observation station and the ocean)
 *   bump      walking into a wall (once, then quiet until the visitor moves again)
 *   focus     an exhibit or a door starts to glow (something to look at here)
 *   open      a panel, a plan or a modal opens · close: it closes
 *   page      next / previous page (intro, timeline, steps of an exhibit)
 *   enter     entering another room (the airlock's breath)
 *   warp      teleport (plan "Y aller", back to the entrance / the hall)
 *   shutter   photo souvenir
 *   right / wrong   answers in an activity · success / error: publishing a photo
 *   join / leave    another visitor arrives in / leaves the museum
 */
import { settings } from '../settings';

export type Sfx =
  | 'step'
  | 'bump'
  | 'focus'
  | 'open'
  | 'close'
  | 'page'
  | 'enter'
  | 'warp'
  | 'shutter'
  | 'right'
  | 'wrong'
  | 'success'
  | 'error'
  | 'join'
  | 'leave';

type Surface = 'stone' | 'leaves' | 'gravel' | 'metal' | 'soft';

interface Out {
  ctx: AudioContext;
  out: AudioNode;
  noise: AudioBuffer;
}

let o: Out | null = null;
let surface: Surface = 'stone';
let foot = 0;
/** Last time each effect played (seconds, audio clock): no machine-gun repeats. */
const last = new Map<Sfx, number>();
/** How many times each effect played (exposed for debugging and automated tests). */
const played: Partial<Record<Sfx, number>> = {};
if (typeof window !== 'undefined') (window as unknown as { sfxPlayed: typeof played }).sfxPlayed = played;
const MIN_GAP: Partial<Record<Sfx, number>> = { focus: 0.25, bump: 0.5, join: 1.5, leave: 1.5, page: 0.06, enter: 1.2, warp: 0.8 };

/** Called by the Soundscape once its audio context exists. */
export function attachSfx(ctx: AudioContext, out: AudioNode, noise: AudioBuffer): void {
  o = { ctx, out, noise };
}

/** The floor under the visitor's feet, from the place key (zone id, else room id). */
export function setSfxPlace(key: string): void {
  surface =
    key === 'forest' ? 'leaves' : key === 'garden' ? 'gravel' : key === 'station' || key === 'ocean' ? 'metal' : key === 'dreamvision' ? 'soft' : 'stone';
}

export function sfx(kind: Sfx): void {
  if (!o || !settings.sound || o.ctx.state !== 'running') return;
  const t = o.ctx.currentTime;
  const gap = MIN_GAP[kind];
  if (gap && t - (last.get(kind) ?? -9) < gap) return;
  // a teleport into another room already has its own sound
  if (kind === 'enter' && t - (last.get('warp') ?? -9) < 1.5) return;
  last.set(kind, t);
  played[kind] = (played[kind] ?? 0) + 1;
  PLAY[kind](o, t + 0.005);
}

// ------------------------------------------------------------ building blocks
function tone(x: Out, freq: number, at: number, dur: number, level: number, type: OscillatorType = 'sine', glide = 1): void {
  const osc = x.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (glide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * glide, at + dur);
  const g = x.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + Math.min(0.012, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(x.out);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

/** A burst of filtered noise. `sweepTo` moves the filter during the burst. */
function noise(x: Out, at: number, dur: number, freq: number, level: number, type: BiquadFilterType = 'bandpass', q = 1, sweepTo = 0, attack = 0.004): void {
  const src = x.ctx.createBufferSource();
  src.buffer = x.noise;
  const f = x.ctx.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, at);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, at + dur);
  f.Q.value = q;
  const g = x.ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(x.out);
  src.start(at, Math.random() * 1.5);
  src.stop(at + dur + 0.05);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// ------------------------------------------------------------ the effects
const STEPS: Record<Surface, (x: Out, t: number, pitch: number) => void> = {
  // soft heel on polished stone / lab floor
  stone: (x, t, p) => {
    noise(x, t, 0.07, 1800 * p, 0.05, 'bandpass', 1.4);
    tone(x, 120 * p, t, 0.06, 0.02, 'sine', 0.7);
  },
  // dry leaves and soil: a longer, crunchy rustle
  leaves: (x, t, p) => {
    noise(x, t, 0.14, 2600 * p, 0.045, 'highpass', 0.7, 0, 0.012);
    noise(x, t + 0.02, 0.1, 700 * p, 0.03, 'bandpass', 1);
  },
  // gravel path: several tiny grains
  gravel: (x, t, p) => {
    for (let i = 0; i < 4; i++) noise(x, t + i * 0.018 + rnd(0, 0.01), 0.04, rnd(2500, 4200) * p, 0.03, 'bandpass', 3);
  },
  // metal grating: a short ring
  metal: (x, t, p) => {
    noise(x, t, 0.05, 2200 * p, 0.04, 'bandpass', 2);
    tone(x, 640 * p, t, 0.12, 0.008, 'triangle');
    tone(x, 1210 * p, t, 0.09, 0.004, 'sine');
  },
  // dream room: thick carpet, almost nothing
  soft: (x, t, p) => noise(x, t, 0.09, 500 * p, 0.035, 'lowpass', 0.7, 0, 0.015),
};

const PLAY: Record<Sfx, (x: Out, t: number) => void> = {
  step: (x, t) => {
    foot ^= 1;
    STEPS[surface](x, t, (foot ? 1 : 0.9) * rnd(0.95, 1.05));
  },
  bump: (x, t) => {
    tone(x, 90, t, 0.14, 0.06, 'sine', 0.6);
    noise(x, t, 0.06, 400, 0.04, 'lowpass');
  },
  focus: (x, t) => tone(x, 1568, t, 0.12, 0.012, 'sine'),
  open: (x, t) => {
    noise(x, t, 0.18, 900, 0.03, 'bandpass', 0.8, 2600, 0.05);
    tone(x, 784, t + 0.03, 0.16, 0.014, 'sine');
  },
  close: (x, t) => {
    noise(x, t, 0.15, 2200, 0.025, 'bandpass', 0.8, 800, 0.03);
    tone(x, 587, t + 0.02, 0.12, 0.012, 'sine');
  },
  page: (x, t) => noise(x, t, 0.11, 3000, 0.03, 'highpass', 0.6, 0, 0.02),
  enter: (x, t) => {
    // an airlock's soft breath, then a two-note bell
    noise(x, t, 0.7, 500, 0.04, 'bandpass', 0.6, 1400, 0.25);
    tone(x, 659, t + 0.35, 0.9, 0.016, 'sine');
    tone(x, 988, t + 0.5, 1.0, 0.012, 'sine');
  },
  warp: (x, t) => {
    tone(x, 330, t, 0.55, 0.03, 'sine', 3);
    tone(x, 495, t + 0.05, 0.5, 0.015, 'triangle', 3);
    noise(x, t, 0.5, 600, 0.03, 'bandpass', 2, 5000, 0.2);
    [1319, 1760, 2093].forEach((f, i) => tone(x, f, t + 0.32 + i * 0.07, 0.3, 0.01));
  },
  shutter: (x, t) => {
    // a camera: click, the curtain, click
    noise(x, t, 0.025, 4000, 0.09, 'highpass', 0.7, 0, 0.001);
    noise(x, t + 0.02, 0.07, 1800, 0.04, 'bandpass', 1.5);
    noise(x, t + 0.1, 0.03, 3200, 0.07, 'highpass', 0.7, 0, 0.001);
  },
  right: (x, t) => {
    tone(x, 784, t, 0.18, 0.035);
    tone(x, 1175, t + 0.09, 0.3, 0.03);
  },
  wrong: (x, t) => {
    // gentle "not quite": two low notes going down, no buzzer
    tone(x, 330, t, 0.16, 0.035, 'triangle');
    tone(x, 262, t + 0.12, 0.26, 0.03, 'triangle');
  },
  success: (x, t) => [523, 659, 784, 1047].forEach((f, i) => tone(x, f, t + i * 0.08, 0.35, 0.025)),
  error: (x, t) => {
    tone(x, 392, t, 0.2, 0.03, 'triangle');
    tone(x, 311, t + 0.15, 0.35, 0.03, 'triangle');
  },
  join: (x, t) => {
    tone(x, 880, t, 0.25, 0.014);
    tone(x, 1319, t + 0.1, 0.4, 0.012);
  },
  leave: (x, t) => {
    tone(x, 1319, t, 0.25, 0.01);
    tone(x, 880, t + 0.1, 0.4, 0.009);
  },
};

// ------------------------------------------------------------ footsteps
const STRIDE = 40; // px walked between two steps (~3.5 steps/s at walking speed)
const WARP = 48; // px in one frame: a teleport, not a step

/**
 * Follows the local visitor (both views call it once per frame with the predicted position):
 * footsteps every STRIDE px, a bump when walking into a wall, the warp sound on teleports.
 */
export class Footsteps {
  private x = NaN;
  private y = NaN;
  private walked = 0;
  private blockedMs = 0;
  private bumped = false;

  update(x: number, y: number, pressing: boolean, dtMs: number): void {
    if (Number.isNaN(this.x)) {
      this.x = x;
      this.y = y;
      return;
    }
    const d = Math.hypot(x - this.x, y - this.y);
    this.x = x;
    this.y = y;
    if (d > WARP) {
      sfx('warp');
      this.walked = 0;
      return;
    }
    if (d > 0.3) {
      this.blockedMs = 0;
      this.bumped = false;
      this.walked += d;
      if (this.walked >= STRIDE) {
        this.walked -= STRIDE;
        sfx('step');
      }
      return;
    }
    if (!pressing) {
      // stopped: the next step comes soon after moving again
      this.walked = STRIDE * 0.6;
      this.blockedMs = 0;
      this.bumped = false;
      return;
    }
    this.blockedMs += dtMs;
    if (this.blockedMs > 90 && !this.bumped) {
      this.bumped = true;
      sfx('bump');
    }
  }
}
