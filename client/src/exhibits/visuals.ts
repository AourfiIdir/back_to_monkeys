/**
 * Short animated sequences drawn on a canvas: the dreams of the DreamVision library, the
 * brain signals turning into an image, Animalink's signals, MemoTaste's taste chart.
 * Used by the exhibit panel (both views) and by the 3D screens (three/tech.ts), so the
 * room and the panel show the same thing. All procedural: no video files.
 */
export type Painter = (x: CanvasRenderingContext2D, w: number, h: number, t: number, item?: string, text?: string) => void;

const TAU = Math.PI * 2;

function sky(x: CanvasRenderingContext2D, w: number, h: number, stops: [number, string][]): void {
  const g = x.createLinearGradient(0, 0, 0, h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Soft dreamy edge: the image fades into the dark like a memory. */
function dreamVignette(x: CanvasRenderingContext2D, w: number, h: number): void {
  const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.62);
  g.addColorStop(0, 'rgba(10,12,30,0)');
  g.addColorStop(1, 'rgba(10,12,30,0.85)');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- dreams
const DREAMS: Record<string, Painter> = {
  city(x, w, h, t) {
    sky(x, w, h, [[0, '#3b2a6b'], [0.55, '#c86b98'], [1, '#f4b88a']]);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * hash(i)})`;
      x.fillRect(hash(i + 1) * w, hash(i + 2) * h * 0.4, 1.5, 1.5);
    }
    // clouds drifting below
    x.fillStyle = 'rgba(255,236,245,0.55)';
    for (let i = 0; i < 6; i++) {
      const cx = ((hash(i + 9) * w + t * 12 * (0.5 + hash(i))) % (w + 120)) - 60;
      const cy = h * (0.72 + hash(i + 4) * 0.2);
      x.beginPath();
      x.ellipse(cx, cy, 60, 14, 0, 0, TAU);
      x.fill();
    }
    // floating islands with houses
    const isl = [
      [0.2, 0.5, 1],
      [0.55, 0.38, 1.3],
      [0.84, 0.56, 0.9],
    ];
    const pts: [number, number][] = [];
    isl.forEach(([fx, fy, s], i) => {
      const cx = fx * w;
      const cy = fy * h + Math.sin(t * 0.8 + i * 2) * 6;
      pts.push([cx, cy]);
      x.fillStyle = '#6b4a6e';
      x.beginPath();
      x.moveTo(cx - 46 * s, cy);
      x.lineTo(cx + 46 * s, cy);
      x.lineTo(cx + 8 * s, cy + 34 * s);
      x.closePath();
      x.fill();
      x.fillStyle = '#8fc6a0';
      x.fillRect(cx - 46 * s, cy - 4, 92 * s, 6);
      for (let k = -1; k <= 1; k++) {
        const hx = cx + k * 24 * s;
        const hh = (18 + hash(i * 3 + k) * 14) * s;
        x.fillStyle = ['#f6e7d8', '#ffd7c2', '#e9d8ff'][(k + 1) % 3];
        x.fillRect(hx - 9 * s, cy - 4 - hh, 18 * s, hh);
        x.fillStyle = '#b5546f';
        x.beginPath();
        x.moveTo(hx - 12 * s, cy - 4 - hh);
        x.lineTo(hx, cy - 16 * s - hh);
        x.lineTo(hx + 12 * s, cy - 4 - hh);
        x.fill();
        x.fillStyle = `rgba(255,230,150,${0.6 + 0.4 * Math.sin(t * 2 + k + i)})`;
        x.fillRect(hx - 3 * s, cy - hh + 4 * s, 6 * s, 6 * s);
      }
    });
    // bridges of light
    x.strokeStyle = 'rgba(255,245,200,0.8)';
    x.lineWidth = 2;
    x.setLineDash([6, 6]);
    x.lineDashOffset = -t * 20;
    for (let i = 0; i < pts.length - 1; i++) {
      x.beginPath();
      x.moveTo(pts[i][0] + 30, pts[i][1] - 2);
      x.quadraticCurveTo((pts[i][0] + pts[i + 1][0]) / 2, Math.min(pts[i][1], pts[i + 1][1]) - 30, pts[i + 1][0] - 30, pts[i + 1][1] - 2);
      x.stroke();
    }
    x.setLineDash([]);
    dreamVignette(x, w, h);
  },

  forest(x, w, h, t) {
    sky(x, w, h, [[0, '#071a26'], [1, '#0f3a3f']]);
    for (let i = 0; i < 9; i++) {
      const tx = (i / 8) * w * 1.1 - w * 0.05 + hash(i) * 20;
      const depth = 0.5 + hash(i + 20) * 0.5;
      x.fillStyle = `rgba(20,40,45,${depth})`;
      x.fillRect(tx - 6 * depth, h * 0.25, 12 * depth, h);
      for (let k = 0; k < 4; k++) {
        const ly = h * (0.2 + k * 0.12) + hash(i * 7 + k) * 20;
        const lx = tx + (hash(i + k * 3) - 0.5) * 60;
        const glow = 0.35 + 0.35 * Math.sin(t * 1.5 + i + k * 1.7);
        const g = x.createRadialGradient(lx, ly, 0, lx, ly, 34 * depth);
        g.addColorStop(0, `rgba(120,200,255,${glow})`);
        g.addColorStop(1, 'rgba(60,120,255,0)');
        x.fillStyle = g;
        x.beginPath();
        x.arc(lx, ly, 34 * depth, 0, TAU);
        x.fill();
      }
    }
    for (let i = 0; i < 26; i++) {
      const fx = (hash(i) * w + Math.sin(t * 0.6 + i) * 30) % w;
      const fy = h * (0.45 + hash(i + 5) * 0.5) + Math.cos(t * 0.8 + i * 2) * 12;
      x.fillStyle = `rgba(220,255,160,${0.5 + 0.5 * Math.sin(t * 3 + i)})`;
      x.beginPath();
      x.arc(fx, fy, 2, 0, TAU);
      x.fill();
    }
    x.fillStyle = '#0a2226';
    x.fillRect(0, h * 0.9, w, h * 0.1);
    dreamVignette(x, w, h);
  },

  childhood(x, w, h, t) {
    sky(x, w, h, [[0, '#f6c28b'], [0.6, '#f19a7b'], [1, '#c4607a']]);
    x.fillStyle = 'rgba(255,240,200,0.9)';
    x.beginPath();
    x.arc(w * 0.72, h * 0.58, h * 0.16, 0, TAU);
    x.fill();
    x.fillStyle = '#7a5a6e';
    x.beginPath();
    x.ellipse(w * 0.35, h * 1.05, w * 0.7, h * 0.4, 0, 0, TAU);
    x.fill();
    x.fillStyle = '#5b4157';
    x.beginPath();
    x.ellipse(w * 0.9, h * 1.1, w * 0.5, h * 0.36, 0, 0, TAU);
    x.fill();
    // the grandparents' house
    const hx = w * 0.3;
    const hy = h * 0.66;
    x.fillStyle = '#3e2c3e';
    x.fillRect(hx - 26, hy - 30, 52, 30);
    x.beginPath();
    x.moveTo(hx - 32, hy - 30);
    x.lineTo(hx, hy - 52);
    x.lineTo(hx + 32, hy - 30);
    x.fill();
    x.fillStyle = `rgba(255,214,140,${0.7 + 0.3 * Math.sin(t * 1.3)})`;
    x.fillRect(hx - 8, hy - 22, 10, 10);
    // the red kite
    const kx = w * 0.55 + Math.sin(t * 0.9) * 26;
    const ky = h * 0.25 + Math.cos(t * 1.3) * 10;
    x.strokeStyle = 'rgba(60,30,40,0.6)';
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(kx, ky + 22);
    x.quadraticCurveTo(kx - 30, h * 0.55, hx + 60, hy + 6);
    x.stroke();
    x.fillStyle = '#d63a3a';
    x.beginPath();
    x.moveTo(kx, ky - 22);
    x.lineTo(kx + 16, ky);
    x.lineTo(kx, ky + 22);
    x.lineTo(kx - 16, ky);
    x.closePath();
    x.fill();
    for (let i = 0; i < 4; i++) {
      x.fillStyle = ['#ffd166', '#3fae98', '#ffd166', '#3fae98'][i];
      x.fillRect(kx - 3 + Math.sin(t * 3 + i) * 5, ky + 26 + i * 9, 6, 4);
    }
    dreamVignette(x, w, h);
  },

  ocean(x, w, h, t) {
    sky(x, w, h, [[0, '#1d6f9e'], [0.5, '#0b3f66'], [1, '#04172c']]);
    for (let i = 0; i < 5; i++) {
      x.fillStyle = 'rgba(180,230,255,0.07)';
      x.beginPath();
      const rx = w * (0.15 + i * 0.2) + Math.sin(t * 0.3 + i) * 20;
      x.moveTo(rx - 10, 0);
      x.lineTo(rx + 10, 0);
      x.lineTo(rx + 60, h);
      x.lineTo(rx + 10, h);
      x.fill();
    }
    // the sunken city
    x.fillStyle = '#0a2b45';
    for (let i = 0; i < 10; i++) {
      const bw = 24 + hash(i) * 30;
      const bh = 40 + hash(i + 3) * 70;
      const bx = i * (w / 10) + hash(i + 8) * 10;
      x.fillRect(bx, h - bh, bw, bh);
      x.beginPath();
      x.arc(bx + bw / 2, h - bh, bw / 2, Math.PI, 0);
      x.fill();
    }
    // glowing fish = street lamps
    for (let i = 0; i < 9; i++) {
      const dir = i % 2 ? 1 : -1;
      const fx = (((hash(i) * w + dir * t * (18 + hash(i + 2) * 20)) % (w + 40)) + w + 40) % (w + 40) - 20;
      const fy = h * (0.3 + hash(i + 11) * 0.45) + Math.sin(t * 2 + i) * 5;
      const g = x.createRadialGradient(fx, fy, 0, fx, fy, 22);
      g.addColorStop(0, 'rgba(255,240,170,0.55)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(fx, fy, 22, 0, TAU);
      x.fill();
      x.fillStyle = '#ffe9a0';
      x.beginPath();
      x.ellipse(fx, fy, 8, 4, 0, 0, TAU);
      x.fill();
      x.beginPath();
      x.moveTo(fx - dir * 7, fy);
      x.lineTo(fx - dir * 13, fy - 4);
      x.lineTo(fx - dir * 13, fy + 4);
      x.fill();
    }
    for (let i = 0; i < 18; i++) {
      const bx = hash(i + 30) * w;
      const by = h - (((t * 30 + hash(i) * h) % h) || 0);
      x.strokeStyle = 'rgba(200,240,255,0.5)';
      x.beginPath();
      x.arc(bx + Math.sin(t * 2 + i) * 3, by, 2 + hash(i) * 2, 0, TAU);
      x.stroke();
    }
    dreamVignette(x, w, h);
  },
};

// ---------------------------------------------------------------- brain signals -> image
const brainwave: Painter = (x, w, h, t) => {
  x.fillStyle = '#0d1b2a';
  x.fillRect(0, 0, w, h);
  const half = w * 0.48;
  // three EEG channels
  const cols = ['#7fd8ff', '#b39dff', '#7fffc4'];
  cols.forEach((c, k) => {
    x.strokeStyle = c;
    x.lineWidth = 1.5;
    x.beginPath();
    const base = h * (0.22 + k * 0.28);
    for (let px = 0; px <= half; px += 2) {
      const u = px / 20 + t * 3;
      const v = Math.sin(u * (1 + k * 0.4)) * 10 + Math.sin(u * 3.1 + k) * 5 + Math.sin(u * 7.3) * 2;
      if (px === 0) x.moveTo(px, base + v);
      else x.lineTo(px, base + v);
    }
    x.stroke();
  });
  // arrow
  x.fillStyle = '#c5a05b';
  x.beginPath();
  x.moveTo(half + 8, h / 2 - 8);
  x.lineTo(half + 20, h / 2);
  x.lineTo(half + 8, h / 2 + 8);
  x.fill();
  // image resolving from noise: blue sea, light line = the horizon (notebook, 2031)
  const ox = half + 28;
  const iw = w - ox - 8;
  const cell = 8;
  const k = (Math.sin(t * 0.6) + 1) / 2; // 0 = noise, 1 = image
  for (let gy = 0; gy < h - 16; gy += cell)
    for (let gx = 0; gx < iw; gx += cell) {
      const v = gy / (h - 16);
      const target = v < 0.45 ? [120 + v * 120, 170 + v * 60, 230] : v < 0.5 ? [250, 245, 220] : [30, 90 + (1 - v) * 80, 150];
      const n = hash(gx * 13 + gy * 7 + Math.floor(t * 6)) * 255;
      const r = n * (1 - k) + target[0] * k;
      const g = n * (1 - k) + target[1] * k;
      const b = n * (1 - k) + target[2] * k;
      x.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      x.fillRect(ox + gx, 8 + gy, cell - 1, cell - 1);
    }
};

// ---------------------------------------------------------------- Animalink signals
const SIGNAL_SHAPE: Record<string, [number, number, number]> = {
  // frequency, amplitude, heart rate
  hunger: [1.4, 0.5, 90],
  discomfort: [2.6, 0.35, 120],
  curiosity: [1.8, 0.6, 100],
  fear: [4.2, 0.9, 170],
  play: [2.2, 0.8, 130],
};
const signal: Painter = (x, w, h, t, item, text) => {
  x.fillStyle = '#10232b';
  x.fillRect(0, 0, w, h);
  const [f, a, bpm] = SIGNAL_SHAPE[item ?? ''] ?? [1.6, 0.5, 100];
  // grid
  x.strokeStyle = 'rgba(63,174,152,0.15)';
  for (let gx = 0; gx < w; gx += 20) {
    x.beginPath();
    x.moveTo(gx, 0);
    x.lineTo(gx, h);
    x.stroke();
  }
  // nerve signal
  x.strokeStyle = '#6ff0c8';
  x.lineWidth = 2;
  x.beginPath();
  for (let px = 0; px <= w; px += 2) {
    const u = px / w;
    const v = Math.sin((u * 8 + t) * f * 2) * a * 18 + Math.sin(u * 40 + t * 5) * 3;
    if (px === 0) x.moveTo(px, h * 0.3 + v);
    else x.lineTo(px, h * 0.3 + v);
  }
  x.stroke();
  // heartbeat
  x.strokeStyle = '#ff8fa3';
  x.lineWidth = 1.5;
  x.beginPath();
  const period = (60 / bpm) * 90;
  for (let px = 0; px <= w; px += 2) {
    const ph = (((px + t * 90) % period) + period) % period;
    const spike = ph < 6 ? -ph * 3 : ph < 12 ? (ph - 12) * 3 : 0;
    if (px === 0) x.moveTo(px, h * 0.58 + spike);
    else x.lineTo(px, h * 0.58 + spike);
  }
  x.stroke();
  x.fillStyle = '#ff8fa3';
  x.font = '12px Verdana, sans-serif';
  x.fillText(`${bpm} bpm`, 8, h * 0.58 - 20);
  // the interpretation, typed out
  if (text) {
    const shown = text.slice(0, Math.floor(((t * 14) % (text.length + 30))));
    x.fillStyle = 'rgba(255,255,255,0.08)';
    x.fillRect(8, h * 0.74, w - 16, h * 0.2);
    x.fillStyle = '#f3efe4';
    x.font = 'italic 16px Georgia, serif';
    x.fillText(`« ${shown} »`, 18, h * 0.86);
  }
};

// ---------------------------------------------------------------- MemoTaste taste chart
const TASTES = ['Sucré', 'Salé', 'Acide', 'Amer', 'Umami'];
/** Estimated taste profile of each reconstructed dish (sweet, salty, sour, bitter, umami). */
const TASTE_PROFILES: Record<string, number[]> = {
  cake: [0.85, 0.2, 0.3, 0.1, 0.15],
  soup: [0.15, 0.7, 0.35, 0.2, 0.8],
  harvest: [0.45, 0.4, 0.15, 0.3, 0.35],
};
const taste: Painter = (x, w, h, t, item) => {
  x.fillStyle = '#2b1d14';
  x.fillRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2 + 6;
  const R = Math.min(w, h) * 0.36;
  x.strokeStyle = 'rgba(255,214,160,0.25)';
  for (let ring = 1; ring <= 4; ring++) {
    x.beginPath();
    for (let i = 0; i <= 5; i++) {
      const ang = -Math.PI / 2 + (i / 5) * TAU;
      const px = cx + Math.cos(ang) * (R * ring) / 4;
      const py = cy + Math.sin(ang) * (R * ring) / 4;
      if (i === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.stroke();
  }
  const vals = (TASTE_PROFILES[item ?? ''] ?? [0.8, 0.25, 0.45, 0.15, 0.35]).map((v, i) => Math.min(1, v + Math.sin(t * 1.2 + i) * 0.08));
  x.fillStyle = 'rgba(255,170,90,0.35)';
  x.strokeStyle = '#ffb36b';
  x.lineWidth = 2;
  x.beginPath();
  vals.forEach((v, i) => {
    const ang = -Math.PI / 2 + (i / 5) * TAU;
    const px = cx + Math.cos(ang) * R * v;
    const py = cy + Math.sin(ang) * R * v;
    if (i === 0) x.moveTo(px, py);
    else x.lineTo(px, py);
  });
  x.closePath();
  x.fill();
  x.stroke();
  x.fillStyle = '#ffe3c2';
  x.font = '12px Verdana, sans-serif';
  x.textAlign = 'center';
  TASTES.forEach((name, i) => {
    const ang = -Math.PI / 2 + (i / 5) * TAU;
    x.fillText(name, cx + Math.cos(ang) * (R + 18), cy + Math.sin(ang) * (R + 14) + 4);
  });
  x.textAlign = 'start';
};

/** Hydrophone recordings (Nature, ocean): a scrolling waveform + spectrogram, one shape per sound. */
const waves: Painter = (x, w, h, t, item) => {
  x.fillStyle = '#071c2c';
  x.fillRect(0, 0, w, h);
  const mid = h * 0.42;
  const shape: Record<string, (u: number) => number> = {
    // humpback song: rising and falling phrases
    humpback: (u) => Math.sin(u * 0.09) * Math.sin(u * 0.012 + Math.sin(u * 0.003) * 3) * 0.8,
    // the Bloop: one huge rumble that fades
    bloop: (u) => Math.sin(u * 0.03) * Math.exp(-(((u % 900) - 200) ** 2) / 40000) * 1,
    // the 2043 call: very low, slow, regular
    creature: (u) => Math.sin(u * 0.012) * (0.55 + 0.35 * Math.sin(u * 0.002)),
  };
  const f = shape[item ?? ''] ?? shape.humpback;
  x.strokeStyle = '#7fe0ff';
  x.lineWidth = 2;
  x.beginPath();
  for (let i = 0; i <= w; i += 2) {
    const v = f(i + t * 120) * mid * 0.8;
    if (i === 0) x.moveTo(i, mid + v);
    else x.lineTo(i, mid + v);
  }
  x.stroke();
  // spectrogram strip (frequency vs time)
  const top = h * 0.72;
  const rows = 10;
  for (let c = 0; c < 48; c++) {
    const u = c * (w / 48) + t * 120;
    const a = Math.abs(f(u));
    for (let r = 0; r < rows; r++) {
      const low = item === 'creature' ? r > rows - 3 : item === 'bloop' ? r > rows - 5 : Math.abs(r - (rows / 2 + Math.sin(u * 0.01) * 3)) < 2;
      const k = low ? a : a * 0.15;
      x.fillStyle = `rgba(127, 224, 255, ${Math.min(1, k)})`;
      x.fillRect((c * w) / 48, top + (r * (h - top - 6)) / rows, w / 48 - 1, (h - top - 6) / rows - 1);
    }
  }
  x.fillStyle = '#9fc7d8';
  x.font = '12px sans-serif';
  x.fillText('aigu', 6, top + 10);
  x.fillText('grave', 6, h - 8);
};

export const VISUALS: Record<string, Painter> = {
  waves,
  dream: (x, w, h, t, item) => (DREAMS[item ?? ''] ?? DREAMS.city)(x, w, h, t),
  brainwave,
  signal,
  taste,
};

export function paintDream(x: CanvasRenderingContext2D, w: number, h: number, t: number, id: string): void {
  (DREAMS[id] ?? DREAMS.city)(x, w, h, t);
}
