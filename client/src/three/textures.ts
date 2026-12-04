/**
 * Procedural surfaces for the 3D museum: every floor and wall style of the map
 * (rooms layer: `floor` / `wall`) is painted once at startup on a canvas, with a
 * height canvas turned into a normal map so the lights catch the joints and relief.
 * No image files: deterministic (seeded) and tileable.
 *
 * Floors: one texture covers FLOOR_REP x FLOOR_REP tiles (canvas x = east, canvas y = south).
 * Walls: one texture covers `rep` tiles horizontally and the full wall height (canvas top = wall top).
 */
import * as THREE from 'three';

/** Height of a full wall, in tiles (world units). */
export const WALL_H = 2.25;
/** Tiles covered by one floor texture. */
export const FLOOR_REP = 2;
const FLOOR_PX = 512;
/** Wall texture resolution: pixels per tile (and per world unit vertically). */
const WALL_PPU = 128;
const WALL_PX_H = Math.round(WALL_H * WALL_PPU);

export interface Surface {
  map: THREE.Texture;
  normalMap?: THREE.Texture;
  emissiveMap?: THREE.Texture;
  emissive?: number;
  emissiveIntensity?: number;
  /** Tiles covered by one repeat (horizontally for walls). */
  rep: number;
  roughness: number;
  metalness: number;
  normalScale?: number;
}

type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

/** Small fast seeded PRNG (mulberry32). */
export function mulberry(seed: number): Rand {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
}

/** Draws `fn` at (x, y) and at its wrapped copies, so the canvas tiles seamlessly. */
function wrap(w: number, h: number, x: number, y: number, r: number, fn: (x: number, y: number) => void): void {
  for (const ox of [-w, 0, w])
    for (const oy of [-h, 0, h]) {
      const xx = x + ox;
      const yy = y + oy;
      if (xx + r < 0 || yy + r < 0 || xx - r > w || yy - r > h) continue;
      fn(xx, yy);
    }
}

/** Wrap only horizontally (walls repeat along u only). */
function wrapX(w: number, x: number, r: number, fn: (x: number) => void): void {
  for (const ox of [-w, 0, w]) if (x + ox + r >= 0 && x + ox - r <= w) fn(x + ox);
}

/** Tangent-space normal map from a grey height canvas (wraps around). */
export function heightToNormal(height: HTMLCanvasElement, strength = 2.5): HTMLCanvasElement {
  const w = height.width;
  const h = height.height;
  const src = height.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const [out, ctx] = makeCanvas(w, h);
  const img = ctx.createImageData(w, h);
  const H = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const nx = -(H(x + 1, y) - H(x - 1, y)) * strength;
      // canvas y goes down while texture v goes up (flipY): the sign flips
      const ny = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * w + x) * 4;
      img.data[i] = (nx / l) * 127.5 + 127.5;
      img.data[i + 1] = (ny / l) * 127.5 + 127.5;
      img.data[i + 2] = (1 / l) * 127.5 + 127.5;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return out;
}

function tex(c: HTMLCanvasElement, color: boolean, aniso: number, repeatV = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = repeatV ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

const grey = (v: number) => {
  const g = Math.round(Math.max(0, Math.min(1, v)) * 255);
  return `rgb(${g},${g},${g})`;
};

/** Slight random variation of a hex colour (lightness). */
function jitter(hex: string, r: Rand, amount = 0.06): string {
  const n = parseInt(hex.slice(1), 16);
  const k = 1 + (r() * 2 - 1) * amount;
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** Soft cloudy variation (big transparent blobs), tileable. */
function clouds(x: Ctx, w: number, h: number, r: Rand, colors: string[], n: number, rMin: number, rMax: number, alpha: number): void {
  for (let i = 0; i < n; i++) {
    const px = r() * w;
    const py = r() * h;
    const rad = rMin + r() * (rMax - rMin);
    const col = colors[Math.floor(r() * colors.length)];
    wrap(w, h, px, py, rad, (cx, cy) => {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalAlpha = alpha;
      x.fillStyle = g;
      x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      x.globalAlpha = 1;
    });
  }
}

/** Painter: draws colour (x) and height (hx) for a w x h canvas pair. */
type Painter = (x: Ctx, hx: Ctx, w: number, h: number, r: Rand, em: Ctx | null) => void;

interface SurfaceSpec {
  w: number;
  h: number;
  rep: number;
  roughness: number;
  metalness?: number;
  normal?: number;
  emissive?: number;
  emissiveIntensity?: number;
  /** Paint an emissive canvas too. */
  glow?: boolean;
  repeatV?: boolean;
  paint: Painter;
}

function build(spec: SurfaceSpec, seed: number, aniso: number): Surface {
  const [c, x] = makeCanvas(spec.w, spec.h);
  const [hc, hx] = makeCanvas(spec.w, spec.h);
  hx.fillStyle = grey(0.5);
  hx.fillRect(0, 0, spec.w, spec.h);
  let em: [HTMLCanvasElement, Ctx] | null = null;
  if (spec.glow) {
    em = makeCanvas(spec.w, spec.h);
    em[1].fillStyle = '#000';
    em[1].fillRect(0, 0, spec.w, spec.h);
  }
  spec.paint(x, hx, spec.w, spec.h, mulberry(seed), em ? em[1] : null);
  const repeatV = spec.repeatV ?? true;
  return {
    map: tex(c, true, aniso, repeatV),
    normalMap: spec.normal === 0 ? undefined : tex(heightToNormal(hc, spec.normal ?? 2.5), false, aniso, repeatV),
    emissiveMap: em ? tex(em[0], true, aniso, repeatV) : undefined,
    emissive: spec.emissive,
    emissiveIntensity: spec.emissiveIntensity,
    rep: spec.rep,
    roughness: spec.roughness,
    metalness: spec.metalness ?? 0,
  };
}

// ====================================================================== floors
const F = FLOOR_PX;

const FLOORS: Record<string, SurfaceSpec> = {
  /** Hall: polished terrazzo with brass joints. */
  terrazzo: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.38, normal: 3,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#e6dac2';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#d6c6a6', '#f2e9d6', '#dccdb1'], 50, 40, 130, 0.1);
      const chips = ['#c5a05b', '#793d49', '#28605c', '#142635', '#f8f2e4', '#9a8d78', '#b9ad96', '#c5a05b'];
      for (let i = 0; i < 2600; i++) {
        const px = r() * w;
        const py = r() * h;
        const s = 0.8 + r() * r() * 4.5;
        x.fillStyle = chips[Math.floor(r() * chips.length)];
        x.globalAlpha = 0.35 + r() * 0.4;
        const a0 = r() * Math.PI;
        wrap(w, h, px, py, s, (cx, cy) => {
          x.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = a0 + (k / 5) * Math.PI * 2;
            const rr = s * (0.6 + r() * 0.5);
            x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          }
          x.fill();
        });
      }
      x.globalAlpha = 1;
      // brass joints at the slab edges (every 2 tiles)
      x.fillStyle = '#b8955a';
      x.fillRect(0, 0, w, 3);
      x.fillRect(0, 0, 3, h);
      hx.fillStyle = grey(0.38);
      hx.fillRect(0, 0, w, 3);
      hx.fillRect(0, 0, 3, h);
    },
  },

  /** Technology: small glossy lab tiles, a few mint ones. */
  labtile: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.4, normal: 4,
    paint(x, hx, w, h, r) {
      const n = 4;
      const s = w / n;
      x.fillStyle = '#a9b8b5';
      x.fillRect(0, 0, w, h);
      hx.fillStyle = grey(0.25);
      hx.fillRect(0, 0, w, h);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const k = r();
          const base = k < 0.04 ? '#5fb9a5' : k < 0.1 ? '#c4e6dc' : '#e1e8e6';
          x.fillStyle = jitter(base, r, 0.02);
          x.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
          x.fillStyle = 'rgba(255,255,255,0.18)';
          x.fillRect(i * s + 4, j * s + 4, s - 8, 3);
          hx.fillStyle = grey(0.62);
          hx.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
          hx.fillStyle = grey(0.66);
          hx.fillRect(i * s + 5, j * s + 5, s - 10, s - 10);
        }
    },
  },

  /** BioPrint 24: clinical cleanroom resin, pale blue-white, fine cyan grid. */
  medlab: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.3, normal: 2,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#e4eef2';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#d4e4ea', '#f2f8fa', '#dbe9ee'], 40, 40, 140, 0.15);
      const s = w / 4;
      x.fillStyle = 'rgba(95,183,216,0.35)';
      hx.fillStyle = grey(0.42);
      for (let i = 0; i < 4; i++) {
        x.fillRect(i * s, 0, 2, h);
        x.fillRect(0, i * s, w, 2);
        hx.fillRect(i * s, 0, 2, h);
        hx.fillRect(0, i * s, w, 2);
      }
      x.fillStyle = 'rgba(95,183,216,0.6)';
      x.fillRect(w / 2 - 10, h / 2 - 1, 20, 3);
      x.fillRect(w / 2 - 1, h / 2 - 10, 3, 20);
    },
  },

  /** DreamVision: soft night-blue carpet with a few faint stars. */
  dreamlab: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.95, normal: 1.5,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#2c2f5c';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#363a72', '#252850', '#3b3266'], 60, 30, 120, 0.35);
      for (let i = 0; i < 9000; i++) {
        const v = r();
        x.fillStyle = v < 0.5 ? 'rgba(20,22,50,0.25)' : 'rgba(120,125,200,0.12)';
        x.fillRect(r() * w, r() * h, 1.5, 1.5);
        hx.fillStyle = grey(0.4 + r() * 0.2);
        hx.fillRect(r() * w, r() * h, 2, 2);
      }
      for (let i = 0; i < 26; i++) {
        const px = r() * w;
        const py = r() * h;
        x.fillStyle = `rgba(230,225,255,${0.35 + r() * 0.4})`;
        x.beginPath();
        x.arc(px, py, 1 + r() * 2, 0, Math.PI * 2);
        x.fill();
      }
    },
  },

  /** Animalink: warm light wooden floor, comfortable for animals. */
  vetlab: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.6, normal: 3,
    paint(x, hx, w, h, r) {
      const rows = 8;
      const bh = h / rows;
      for (let j = 0; j < rows; j++) {
        const off = r() * w;
        let px = -off;
        while (px < w) {
          const len = w * (0.35 + r() * 0.4);
          const col = jitter(['#d9b48a', '#cfa77b', '#e2c098'][Math.floor(r() * 3)], r, 0.05);
          for (const ox of [0, w]) {
            x.fillStyle = col;
            x.fillRect(px + ox - w, j * bh, len, bh);
            x.fillRect(px + ox, j * bh, len, bh);
          }
          for (let k = 0; k < 5; k++) {
            x.strokeStyle = 'rgba(140,95,55,0.18)';
            x.beginPath();
            const yy = j * bh + 4 + r() * (bh - 8);
            x.moveTo(px, yy);
            x.bezierCurveTo(px + len * 0.3, yy + 2, px + len * 0.6, yy - 2, px + len, yy);
            x.stroke();
          }
          x.fillStyle = 'rgba(110,75,45,0.55)';
          x.fillRect(((px % w) + w) % w, j * bh, 2, bh);
          hx.fillStyle = grey(0.3);
          hx.fillRect(((px % w) + w) % w, j * bh, 2, bh);
          px += len;
        }
        x.fillStyle = 'rgba(110,75,45,0.5)';
        x.fillRect(0, j * bh, w, 2);
        hx.fillStyle = grey(0.3);
        hx.fillRect(0, j * bh, w, 2);
      }
    },
  },

  /** MemoTaste: cream and terracotta kitchen tiles. */
  tastelab: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.45, normal: 3,
    paint(x, hx, w, h, r) {
      const n = 4;
      const s = w / n;
      x.fillStyle = '#8a6a4f';
      x.fillRect(0, 0, w, h);
      hx.fillStyle = grey(0.25);
      hx.fillRect(0, 0, w, h);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const terracotta = (i + j) % 2 === 0;
          x.fillStyle = jitter(terracotta ? '#c9774a' : '#efe2c8', r, 0.04);
          x.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
          if (!terracotta) {
            x.fillStyle = 'rgba(201,119,74,0.35)';
            x.beginPath();
            x.arc(i * s + s / 2, j * s + s / 2, s * 0.18, 0, Math.PI * 2);
            x.fill();
          }
          hx.fillStyle = grey(0.62);
          hx.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
        }
    },
  },

  /** Forest: moss, grass blades, pebbles. */
  moss: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.95, normal: 3,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#4b7a3b';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#5a8a43', '#42703a', '#62924a', '#4a7a3e'], 140, 14, 60, 0.22);
      clouds(hx, w, h, r, ['#ffffff', '#000000'], 120, 10, 50, 0.25);
      for (let i = 0; i < 1400; i++) {
        const px = r() * w;
        const py = r() * h;
        const len = 3 + r() * 7;
        const a = -Math.PI / 2 + (r() - 0.5) * 1.2;
        x.strokeStyle = r() < 0.5 ? '#86b45d' : '#355e2c';
        x.globalAlpha = 0.5 + r() * 0.4;
        x.lineWidth = 1.2;
        hx.strokeStyle = grey(0.75);
        hx.lineWidth = 1.2;
        wrap(w, h, px, py, len, (cx, cy) => {
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
          x.stroke();
          hx.beginPath();
          hx.moveTo(cx, cy);
          hx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
          hx.stroke();
        });
      }
      x.globalAlpha = 1;
      for (let i = 0; i < 26; i++) {
        const px = r() * w;
        const py = r() * h;
        const rx = 3 + r() * 6;
        const ry = rx * (0.6 + r() * 0.3);
        wrap(w, h, px, py, rx, (cx, cy) => {
          x.fillStyle = jitter('#8d8a7b', r, 0.12);
          x.beginPath();
          x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          x.fill();
          hx.fillStyle = grey(0.9);
          hx.beginPath();
          hx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          hx.fill();
        });
      }
    },
  },

  /** Observation station: oiled wooden deck. */
  deck: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.62, normal: 3,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#3e2a1b';
      x.fillRect(0, 0, w, h);
      hx.fillStyle = grey(0.2);
      hx.fillRect(0, 0, w, h);
      const rowH = w / 8;
      for (let row = 0; row < 8; row++) {
        let px = -r() * 200;
        while (px < w) {
          const len = 140 + r() * 200;
          const y0 = row * rowH + 2;
          const col = jitter('#a5744a', r, 0.12);
          wrapX(w, px + len / 2, len / 2, (sx) => {
            const left = sx - len / 2;
            x.fillStyle = col;
            x.fillRect(left + 2, y0, len - 4, rowH - 4);
            hx.fillStyle = grey(0.62);
            hx.fillRect(left + 2, y0, len - 4, rowH - 4);
            // grain
            for (let g = 0; g < 7; g++) {
              const gy = y0 + 4 + r() * (rowH - 12);
              x.strokeStyle = r() < 0.5 ? 'rgba(70,40,20,0.22)' : 'rgba(255,220,170,0.12)';
              x.lineWidth = 1 + r();
              x.beginPath();
              x.moveTo(left + 4, gy);
              for (let k = 1; k <= 6; k++) x.lineTo(left + 4 + ((len - 8) * k) / 6, gy + (r() - 0.5) * 3);
              x.stroke();
            }
          });
          px += len;
        }
      }
    },
  },

  /** Ocean: glass floor over deep water; caustics are the (animated) emissive map. */
  ocean: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.32, metalness: 0.05, normal: 2,
    glow: true, emissive: 0x7fe3ff, emissiveIntensity: 0.4,
    paint(x, hx, w, h, r, em) {
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0b3a57');
      g.addColorStop(0.5, '#0f4d6e');
      g.addColorStop(1, '#0b3a57');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#1b6f92', '#082c44', '#145f80'], 50, 40, 140, 0.4);
      // glass slab joints
      x.fillStyle = 'rgba(190,240,255,0.55)';
      x.fillRect(0, 0, w, 2);
      x.fillRect(0, 0, 2, h);
      hx.fillStyle = grey(0.3);
      hx.fillRect(0, 0, w, 3);
      hx.fillRect(0, 0, 3, h);
      if (em) caustics(em, w, h, r);
    },
  },

  /** Culture: terracotta tiles with cream joints and a few stars. */
  culture: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.82, normal: 4,
    paint(x, hx, w, h, r) {
      const n = 4;
      const s = w / n;
      x.fillStyle = '#cdb994';
      x.fillRect(0, 0, w, h);
      hx.fillStyle = grey(0.3);
      hx.fillRect(0, 0, w, h);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x0 = i * s + 4;
          const y0 = j * s + 4;
          x.fillStyle = jitter('#ad6847', r, 0.09);
          x.fillRect(x0, y0, s - 8, s - 8);
          x.fillStyle = 'rgba(80,30,10,0.18)';
          x.fillRect(x0, y0 + s - 16, s - 8, 8);
          x.fillStyle = 'rgba(255,220,180,0.1)';
          x.fillRect(x0, y0, s - 8, 6);
          hx.fillStyle = grey(0.62);
          hx.fillRect(x0, y0, s - 8, s - 8);
          if (r() < 0.12) {
            x.fillStyle = 'rgba(236,217,182,0.75)';
            const cx = x0 + (s - 8) / 2;
            const cy = y0 + (s - 8) / 2;
            x.beginPath();
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const rr = k % 2 ? 7 : 18;
              x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
            }
            x.fill();
          }
        }
    },
  },

  /** Memorial garden: soft lawn with lavender and white flowers. */
  garden: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.98, normal: 2.5,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#5c8748';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#6c9a52', '#557f42', '#74a258'], 120, 15, 60, 0.2);
      for (let i = 0; i < 2200; i++) {
        const px = r() * w;
        const py = r() * h;
        const len = 2 + r() * 5;
        const a = -Math.PI / 2 + (r() - 0.5) * 1.4;
        x.strokeStyle = r() < 0.6 ? '#8bb86a' : '#41693a';
        x.globalAlpha = 0.6;
        x.lineWidth = 1;
        wrap(w, h, px, py, len, (cx, cy) => {
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
          x.stroke();
        });
      }
      x.globalAlpha = 1;
      for (let i = 0; i < 70; i++) {
        const px = r() * w;
        const py = r() * h;
        const lav = r() < 0.65;
        wrap(w, h, px, py, 4, (cx, cy) => {
          x.fillStyle = lav ? '#a48fe0' : '#f4efe3';
          for (let k = 0; k < (lav ? 4 : 5); k++) {
            x.beginPath();
            x.arc(cx + (lav ? 0 : Math.cos(k * 1.26) * 2.2), cy + (lav ? -k * 2.2 : Math.sin(k * 1.26) * 2.2), lav ? 1.8 : 1.6, 0, Math.PI * 2);
            x.fill();
          }
          hx.fillStyle = grey(0.8);
          hx.beginPath();
          hx.arc(cx, cy, 3, 0, Math.PI * 2);
          hx.fill();
        });
      }
    },
  },

  /** Airlocks: brushed metal plates with bolts. */
  sas: {
    w: F, h: F, rep: FLOOR_REP, roughness: 0.42, metalness: 0.65, normal: 3,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#3a4a57';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) {
        x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        x.fillRect(0, r() * h, w, 1 + r() * 2);
      }
      const s = w / 2;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          x.strokeStyle = '#1d2830';
          x.lineWidth = 4;
          x.strokeRect(i * s + 2, j * s + 2, s - 4, s - 4);
          hx.strokeStyle = grey(0.25);
          hx.lineWidth = 4;
          hx.strokeRect(i * s + 2, j * s + 2, s - 4, s - 4);
          for (const [bx, by] of [[14, 14], [s - 14, 14], [14, s - 14], [s - 14, s - 14]]) {
            x.fillStyle = '#8a9aa6';
            x.beginPath();
            x.arc(i * s + bx, j * s + by, 4, 0, Math.PI * 2);
            x.fill();
            hx.fillStyle = grey(0.85);
            hx.beginPath();
            hx.arc(i * s + bx, j * s + by, 4, 0, Math.PI * 2);
            hx.fill();
          }
        }
      // treads
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 16; i++) {
          const cx = (i + 0.5) * (w / 16);
          const cy = (j + 0.5) * (h / 16);
          const rot = (i + j) % 2 ? 0.7 : -0.7;
          x.fillStyle = 'rgba(160,185,200,0.16)';
          x.beginPath();
          x.ellipse(cx, cy, 7, 2, rot, 0, Math.PI * 2);
          x.fill();
          hx.fillStyle = grey(0.7);
          hx.beginPath();
          hx.ellipse(cx, cy, 7, 2, rot, 0, Math.PI * 2);
          hx.fill();
        }
    },
  },
};

/** Light network of underwater caustics (Worley F2 - F1 edges), tileable. */
function caustics(x: Ctx, w: number, h: number, r: Rand): void {
  const N = 34;
  const pts = Array.from({ length: N }, () => [r() * w, r() * h]);
  const img = x.createImageData(w, h);
  for (let py = 0; py < h; py++)
    for (let px = 0; px < w; px++) {
      let d1 = Infinity;
      let d2 = Infinity;
      for (const [qx, qy] of pts) {
        let dx = Math.abs(px - qx);
        let dy = Math.abs(py - qy);
        if (dx > w / 2) dx = w - dx;
        if (dy > h / 2) dy = h - dy;
        const d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1);
      // soft lines, brighter in some places than others (tileable modulation)
      const mod = 0.55 + 0.45 * Math.sin((px / w) * Math.PI * 4 + 1.3) * Math.sin((py / h) * Math.PI * 6 + 0.4);
      const v = Math.exp(-(edge * edge) / 14) * mod * 0.8;
      const i = (py * w + px) * 4;
      img.data[i] = v * 160;
      img.data[i + 1] = v * 235;
      img.data[i + 2] = v * 255;
      img.data[i + 3] = 255;
    }
  x.putImageData(img, 0, 0);
}

// ====================================================================== walls
const WH = WALL_PX_H;
/** y (canvas px from the top) of a given height above the floor (world units). */
const atH = (units: number) => WH - units * WALL_PPU;

const WALLS: Record<string, SurfaceSpec> = {
  /** Hall: warm plaster, gold rail, midnight wainscot. */
  modern: {
    w: 256, h: WH, rep: 2, roughness: 0.82, normal: 3, repeatV: false,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#efe6d5';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#e2d6bf', '#f7f0e2'], 24, 20, 60, 0.12);
      x.fillStyle = 'rgba(120,100,70,0.18)';
      x.fillRect(0, 0, 2, atH(0.8));
      hx.fillStyle = grey(0.35);
      hx.fillRect(0, 0, 2, atH(0.8));
      const rail = atH(0.82);
      x.fillStyle = '#1c3243';
      x.fillRect(0, rail, w, h - rail);
      x.strokeStyle = '#2b4b62';
      x.lineWidth = 3;
      x.strokeRect(12, rail + 14, w - 24, atH(0.1) - rail - 24);
      hx.strokeStyle = grey(0.38);
      hx.lineWidth = 3;
      hx.strokeRect(12, rail + 14, w - 24, atH(0.1) - rail - 24);
      x.fillStyle = '#c5a05b';
      x.fillRect(0, rail - 4, w, 8);
      x.fillStyle = '#e4c98d';
      x.fillRect(0, rail - 4, w, 2);
      hx.fillStyle = grey(0.85);
      hx.fillRect(0, rail - 4, w, 8);
      x.fillStyle = '#0f1d27';
      x.fillRect(0, atH(0.08), w, h);
      x.fillStyle = '#c5a05b';
      x.fillRect(0, atH(0.08), w, 2);
    },
  },

  /** Technology: white lab panels, mint stripe. */
  lab: {
    w: 128, h: WH, rep: 1, roughness: 0.45, normal: 3, repeatV: false,
    paint(x, hx, w, h) {
      x.fillStyle = '#eef3f2';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#dde7e5';
      x.fillRect(0, atH(0.9), w, h);
      x.fillStyle = '#c3d1cf';
      x.fillRect(0, 0, 2, h);
      x.fillRect(0, atH(1.45), w, 2);
      hx.fillStyle = grey(0.3);
      hx.fillRect(0, 0, 2, h);
      hx.fillRect(0, atH(1.45), w, 2);
      x.fillStyle = '#3fae98';
      x.fillRect(0, atH(1.0), w, 14);
      x.fillStyle = '#7fd8c2';
      x.fillRect(0, atH(1.0), w, 3);
      hx.fillStyle = grey(0.7);
      hx.fillRect(0, atH(1.0), w, 14);
      x.fillStyle = '#9fb3b0';
      x.fillRect(0, atH(0.07), w, h);
      for (let i = 0; i < 5; i++) {
        x.fillStyle = '#c9d6d4';
        x.fillRect(40 + i * 10, 20, 5, 26);
        hx.fillStyle = grey(0.25);
        hx.fillRect(40 + i * 10, 20, 5, 26);
      }
    },
  },

  /** BioPrint 24: white clinical panels, sky-blue stripe. */
  medlab: {
    w: 128, h: WH, rep: 1, roughness: 0.4, normal: 3, repeatV: false,
    paint(x, hx, w, h) {
      x.fillStyle = '#f4f8fa';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#c8d8de';
      x.fillRect(0, 0, 2, h);
      hx.fillStyle = grey(0.3);
      hx.fillRect(0, 0, 2, h);
      x.fillStyle = '#5fb7d8';
      x.fillRect(0, atH(1.1), w, 10);
      hx.fillStyle = grey(0.68);
      hx.fillRect(0, atH(1.1), w, 10);
      x.fillStyle = '#9fb7c0';
      x.fillRect(0, atH(0.08), w, h);
    },
  },

  /** DreamVision: quilted midnight-blue acoustic panels, indigo light line. */
  dreamlab: {
    w: 128, h: WH, rep: 1, roughness: 0.9, normal: 4, repeatV: false,
    paint(x, hx, w, h) {
      x.fillStyle = '#26294f';
      x.fillRect(0, 0, w, h);
      const ph = 64;
      for (let y = atH(2.25); y < atH(0.1); y += ph)
        for (const px of [0, w / 2]) {
          const g = x.createRadialGradient(px + w / 4, y + ph / 2, 2, px + w / 4, y + ph / 2, ph * 0.7);
          g.addColorStop(0, '#363a6e');
          g.addColorStop(1, '#22254a');
          x.fillStyle = g;
          x.fillRect(px + 2, y + 2, w / 2 - 4, ph - 4);
          const hg = hx.createRadialGradient(px + w / 4, y + ph / 2, 2, px + w / 4, y + ph / 2, ph * 0.7);
          hg.addColorStop(0, grey(0.75));
          hg.addColorStop(1, grey(0.4));
          hx.fillStyle = hg;
          hx.fillRect(px + 2, y + 2, w / 2 - 4, ph - 4);
        }
      x.fillStyle = '#7b7fe6';
      x.fillRect(0, atH(1.25), w, 5);
      x.fillStyle = '#1a1c38';
      x.fillRect(0, atH(0.1), w, h);
    },
  },

  /** Animalink: sage green walls over a light wood wainscot. */
  vetlab: {
    w: 128, h: WH, rep: 1, roughness: 0.75, normal: 3, repeatV: false,
    paint(x, hx, w, h) {
      x.fillStyle = '#bcd2b0';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#d9b48a';
      x.fillRect(0, atH(0.95), w, h);
      for (let i = 0; i < 4; i++) {
        x.fillStyle = 'rgba(120,85,50,0.45)';
        x.fillRect(i * (w / 4), atH(0.95), 2, h);
        hx.fillStyle = grey(0.32);
        hx.fillRect(i * (w / 4), atH(0.95), 2, h);
      }
      x.fillStyle = '#7fb36a';
      x.fillRect(0, atH(0.98), w, 8);
      hx.fillStyle = grey(0.7);
      hx.fillRect(0, atH(0.98), w, 8);
      x.fillStyle = '#8a6a4a';
      x.fillRect(0, atH(0.07), w, h);
    },
  },

  /** MemoTaste: cream metro tiles below, warm plaster above, copper rail. */
  tastelab: {
    w: 128, h: WH, rep: 1, roughness: 0.5, normal: 3, repeatV: false,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#f0dcc0';
      x.fillRect(0, 0, w, h);
      clouds(x, w, atH(1.2), r, ['#e8cfae', '#f6e6d0'], 10, 20, 60, 0.4);
      const tw = 32;
      const th = 16;
      x.fillStyle = '#cdb89a';
      x.fillRect(0, atH(1.2), w, h);
      hx.fillStyle = grey(0.3);
      hx.fillRect(0, atH(1.2), w, h);
      let row = 0;
      for (let y = atH(1.2); y < h; y += th, row++)
        for (let px = row % 2 ? -tw / 2 : 0; px < w; px += tw) {
          x.fillStyle = jitter('#f8efe0', r, 0.03);
          x.fillRect(px + 1, y + 1, tw - 2, th - 2);
          hx.fillStyle = grey(0.66);
          hx.fillRect(px + 1, y + 1, tw - 2, th - 2);
        }
      x.fillStyle = '#c27a4a';
      x.fillRect(0, atH(1.22), w, 6);
      x.fillStyle = '#6e4a32';
      x.fillRect(0, atH(0.08), w, h);
    },
  },

  /** Forest: dense hedge. */
  foliage: {
    w: 256, h: WH, rep: 2, roughness: 0.95, normal: 4, repeatV: false,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#25462a';
      x.fillRect(0, 0, w, h);
      const cols = ['#386838', '#4a7d42', '#5c914e', '#2c5730', '#6aa357'];
      for (let i = 0; i < 1700; i++) {
        const px = r() * w;
        const py = r() * h;
        const lw = 5 + r() * 7;
        const a = r() * Math.PI;
        const shade = py / h;
        x.fillStyle = cols[Math.min(cols.length - 1, Math.floor(r() * cols.length * (1.15 - shade * 0.5)))];
        hx.fillStyle = grey(0.4 + r() * 0.6);
        wrapX(w, px, lw, (sx) => {
          x.beginPath();
          x.ellipse(sx, py, lw, lw * 0.45, a, 0, Math.PI * 2);
          x.fill();
          hx.beginPath();
          hx.ellipse(sx, py, lw, lw * 0.45, a, 0, Math.PI * 2);
          hx.fill();
        });
      }
      const g = x.createLinearGradient(0, h * 0.6, 0, h);
      g.addColorStop(0, 'rgba(10,25,12,0)');
      g.addColorStop(1, 'rgba(10,25,12,0.55)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    },
  },

  /** Observation station: wood wainscot, riveted metal above. */
  station: {
    w: 256, h: WH, rep: 2, roughness: 0.6, metalness: 0.15, normal: 3, repeatV: false,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#c4ced2';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#aab6bb';
      x.fillRect(0, 0, 2, atH(1.1));
      x.fillRect(128, 0, 2, atH(1.1));
      for (const bx of [10, 118, 138, 246])
        for (let by = 14; by < atH(1.15); by += 34) {
          x.fillStyle = '#8f9ca2';
          x.beginPath();
          x.arc(bx, by, 3, 0, Math.PI * 2);
          x.fill();
          hx.fillStyle = grey(0.85);
          hx.beginPath();
          hx.arc(bx, by, 3, 0, Math.PI * 2);
          hx.fill();
        }
      x.fillStyle = '#34444d';
      x.fillRect(0, atH(1.15), w, 12);
      const top = atH(1.15) + 12;
      for (let px = 0; px < w; px += 32) {
        x.fillStyle = jitter('#8a5a35', r, 0.12);
        x.fillRect(px + 1, top, 30, h - top);
        hx.fillStyle = grey(0.62);
        hx.fillRect(px + 1, top, 30, h - top);
        for (let g = 0; g < 4; g++) {
          x.strokeStyle = 'rgba(60,35,15,0.25)';
          x.beginPath();
          const gx = px + 5 + r() * 22;
          x.moveTo(gx, top);
          x.lineTo(gx + (r() - 0.5) * 4, h);
          x.stroke();
        }
      }
    },
  },

  /** Ocean: aquarium glass with water, light rays, bubbles and seaweed. */
  aquarium: {
    w: 256, h: WH, rep: 2, roughness: 0.08, metalness: 0.05, normal: 0, repeatV: false,
    glow: true, emissive: 0xffffff, emissiveIntensity: 0.55,
    paint(x, _hx, w, h, r, em) {
      const paintWater = (c: Ctx, k: number) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, `rgba(40,150,200,${k})`);
        g.addColorStop(1, `rgba(8,50,80,${k})`);
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      };
      paintWater(x, 1);
      if (em) paintWater(em, 0.6);
      for (const c of em ? [x, em] : [x]) {
        for (let i = 0; i < 5; i++) {
          const px = r() * w;
          c.fillStyle = 'rgba(200,245,255,0.07)';
          c.beginPath();
          c.moveTo(px, 0);
          c.lineTo(px + 26, 0);
          c.lineTo(px - 30, h);
          c.lineTo(px - 60, h);
          c.fill();
        }
      }
      for (let i = 0; i < 9; i++) {
        const px = r() * w;
        const hh = 60 + r() * 90;
        x.strokeStyle = r() < 0.5 ? '#1f7a56' : '#2f8f62';
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(px, h);
        for (let k = 1; k <= 6; k++) x.lineTo(px + Math.sin(k * 1.3 + i) * 6, h - (hh * k) / 6);
        x.stroke();
      }
      for (let i = 0; i < 40; i++) {
        const px = r() * w;
        const py = r() * h * 0.9;
        const rad = 1.5 + r() * 3.5;
        for (const c of em ? [x, em] : [x]) {
          c.strokeStyle = 'rgba(220,250,255,0.8)';
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(px, py, rad, 0, Math.PI * 2);
          c.stroke();
        }
      }
      x.fillStyle = '#22313b';
      x.fillRect(0, 0, w, 10);
      x.fillRect(0, atH(0.12), w, h);
      x.fillRect(0, 0, 4, h);
      if (em) {
        em.fillStyle = '#000';
        em.fillRect(0, 0, w, 10);
        em.fillRect(0, atH(0.12), w, h);
        em.fillRect(0, 0, 4, h);
      }
    },
  },

  /** Culture: ochre plaster, cream frieze, terracotta wainscot. */
  culture: {
    w: 256, h: WH, rep: 2, roughness: 0.88, normal: 3, repeatV: false,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#c97c50';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#d48b5e', '#b86d44'], 40, 20, 70, 0.45);
      const fy = atH(1.85);
      x.fillStyle = '#ecd9b6';
      x.fillRect(0, fy, w, 26);
      hx.fillStyle = grey(0.7);
      hx.fillRect(0, fy, w, 26);
      x.strokeStyle = '#8c4a2a';
      x.lineWidth = 3;
      x.beginPath();
      for (let px = 0; px <= w; px += 32) {
        x.moveTo(px + 4, fy + 20);
        x.lineTo(px + 4, fy + 6);
        x.lineTo(px + 20, fy + 6);
        x.lineTo(px + 20, fy + 14);
        x.lineTo(px + 12, fy + 14);
      }
      x.stroke();
      const wy = atH(0.75);
      x.fillStyle = '#93492a';
      x.fillRect(0, wy, w, h - wy);
      for (let px = 16; px < w; px += 64) {
        x.fillStyle = '#7d3c21';
        x.beginPath();
        x.moveTo(px, h - 10);
        x.lineTo(px, wy + 34);
        x.arc(px + 16, wy + 34, 16, Math.PI, 0);
        x.lineTo(px + 32, h - 10);
        x.fill();
        hx.fillStyle = grey(0.35);
        hx.beginPath();
        hx.moveTo(px, h - 10);
        hx.lineTo(px, wy + 34);
        hx.arc(px + 16, wy + 34, 16, Math.PI, 0);
        hx.lineTo(px + 32, h - 10);
        hx.fill();
      }
      x.fillStyle = '#ecd9b6';
      x.fillRect(0, wy - 3, w, 6);
    },
  },

  /** Memorial garden: dry-stone wall, moss at the foot. */
  garden: {
    w: 256, h: WH, rep: 2, roughness: 0.95, normal: 4, repeatV: false,
    paint(x, hx, w, h, r) {
      x.fillStyle = '#8b8170';
      x.fillRect(0, 0, w, h);
      hx.fillStyle = grey(0.25);
      hx.fillRect(0, 0, w, h);
      let y = 0;
      while (y < h) {
        const rh = 30 + r() * 18;
        let px = -r() * 60;
        while (px < w) {
          const sw = 46 + r() * 60;
          const col = jitter('#b8ad97', r, 0.1);
          wrapX(w, px + sw / 2, sw / 2, (sx) => {
            x.fillStyle = col;
            x.beginPath();
            x.roundRect(sx - sw / 2 + 2, y + 2, sw - 4, rh - 4, 7);
            x.fill();
            hx.fillStyle = grey(0.6 + r() * 0.3);
            hx.beginPath();
            hx.roundRect(sx - sw / 2 + 2, y + 2, sw - 4, rh - 4, 7);
            hx.fill();
          });
          px += sw;
        }
        y += rh;
      }
      const g = x.createLinearGradient(0, h * 0.7, 0, h);
      g.addColorStop(0, 'rgba(80,120,60,0)');
      g.addColorStop(1, 'rgba(80,120,60,0.55)');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#9b84cf';
      x.fillRect(0, 0, w, 8);
    },
  },

  /** Airlocks: dark metal and a cyan light line. */
  sas: {
    w: 128, h: WH, rep: 1, roughness: 0.4, metalness: 0.55, normal: 3, repeatV: false,
    glow: true, emissive: 0xffffff, emissiveIntensity: 1.6,
    paint(x, hx, w, h, _r, em) {
      x.fillStyle = '#2a3a46';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#1b2731';
      x.fillRect(0, 0, 2, h);
      x.fillRect(0, atH(1.6), w, 3);
      hx.fillStyle = grey(0.3);
      hx.fillRect(0, 0, 2, h);
      hx.fillRect(0, atH(1.6), w, 3);
      x.fillStyle = '#9fe9ff';
      x.fillRect(0, atH(1.2), w, 6);
      if (em) {
        em.fillStyle = '#7fe0ff';
        em.fillRect(0, atH(1.2), w, 6);
      }
    },
  },

  /** Outside faces (rarely seen) and fallback. */
  exterior: {
    w: 128, h: WH, rep: 1, roughness: 0.9, normal: 2, repeatV: false,
    paint(x, _hx, w, h, r) {
      x.fillStyle = '#1b2a36';
      x.fillRect(0, 0, w, h);
      clouds(x, w, h, r, ['#22333f', '#152230'], 20, 10, 40, 0.5);
    },
  },
};

/** Wall tops (and the cut section of low walls). */
const CAP: SurfaceSpec = {
  w: 256, h: 256, rep: 2, roughness: 0.85, normal: 2,
  paint(x, hx, w, h, r) {
    x.fillStyle = '#2f3d49';
    x.fillRect(0, 0, w, h);
    clouds(x, w, h, r, ['#36454f', '#28353f'], 40, 10, 50, 0.35);
    clouds(hx, w, h, r, ['#ffffff', '#000000'], 30, 10, 40, 0.15);
  },
};

export interface SurfaceLib {
  /** Light stone edge drawn along the top of every wall (the outline seen from above). */
  rim: THREE.MeshStandardMaterial;
  floors: Record<string, Surface>;
  walls: Record<string, Surface>;
  cap: Surface;
  floor(style: string): Surface;
  wall(style: string): Surface;
}

export function buildSurfaces(aniso: number): SurfaceLib {
  let seed = 1;
  const floors = Object.fromEntries(Object.entries(FLOORS).map(([k, s]) => [k, build(s, seed++ * 7919, aniso)]));
  const walls = Object.fromEntries(Object.entries(WALLS).map(([k, s]) => [k, build(s, seed++ * 7919, aniso)]));
  const cap = build(CAP, 4242, aniso);
  return {
    rim: new THREE.MeshStandardMaterial({ color: 0xd9ccb0, roughness: 0.55 }),
    floors,
    walls,
    cap,
    floor: (s) => floors[s] ?? floors.terrazzo,
    wall: (s) => walls[s] ?? walls.exterior,
  };
}

/** Soft round shadow / glow sprite (white centre, transparent edge). */
export function radialTexture(size = 128, inner = 0, stops: [number, number][] = [[0, 1], [0.5, 0.55], [1, 0]]): THREE.CanvasTexture {
  const [c, x] = makeCanvas(size, size);
  const g = x.createRadialGradient(size / 2, size / 2, inner, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
