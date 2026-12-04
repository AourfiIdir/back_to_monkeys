/**
 * 3D models of the placed props (Tiled "prop" objects, keys of shared/src/propCatalog.ts).
 * Built from simple shapes and canvas-printed labels, in the museum's palette.
 * Texts come from shared/content/*.json (slogan, timeline, room titles), never hard-coded twice.
 *
 * Local frame of a model: origin = the prop's (x, y) map point, x = east, y = up,
 * +z = south (towards the camera). Floor props stand on their footprint, which spans
 * z in [-depth, 0] (front at z = 0). Wall props hang on the wall face at z = 0 and
 * stick out towards +z.
 *
 * A prop without a model here is shown as a cut-out of its 2D art (client/src/assets/manifest.ts),
 * so the artists' files keep working in 3D. To add a model: add a builder to MODELS.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CONTENT, roomContent, type PlacedProp } from '@museum/shared';
import { ART_SCALE, MANIFEST } from '../assets/manifest';
import { makeCanvas } from './textures';
import { TECH_MODELS } from './tech';
import { GARDEN_MODELS } from './garden';
import { NATURE_MODELS } from './nature';

const ROOM_ACCENT: Record<string, { c: string; d: string; l: string }> = {
  hall: { c: '#c5a05b', d: '#957637', l: '#e4c98d' },
  tech: { c: '#3fae98', d: '#2a7f6f', l: '#a6ead9' },
  nature: { c: '#4d9a4f', d: '#2f6b3a', l: '#a9d98f' },
  culture: { c: '#b5542d', d: '#7f3519', l: '#f0b48e' },
  garden: { c: '#9b84cf', d: '#6c58a3', l: '#d9cdf3' },
};
export const SANS = "Verdana, 'DejaVu Sans', sans-serif";
export const SERIF = "Georgia, 'DejaVu Serif', 'Times New Roman', serif";

// ---------------------------------------------------------------- shared materials
let M: ReturnType<typeof makeMaterials> | null = null;
/** The shared materials (created on first use). */
export function mats(): ReturnType<typeof makeMaterials> {
  M ??= makeMaterials();
  return M;
}
function makeMaterials() {
  const std = (color: number, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    marble: std(0xf3ede1, 0.22),
    white: std(0xf6f2ea, 0.45),
    oak: std(0xc99c6b, 0.55),
    oakD: std(0x9b6f45, 0.6),
    midnight: std(0x142635, 0.45),
    midnightL: std(0x22405a, 0.5),
    dark: std(0x1d2a33, 0.55, 0.3),
    green: std(0x28605c, 0.55),
    burg: std(0x793d49, 0.55),
    gold: std(0xc5a05b, 0.26, 0.9),
    brass: std(0xb8955a, 0.32, 0.85),
    steel: std(0xa3afb7, 0.3, 0.85),
    soil: std(0x3b2a1f, 0.95),
    sand: std(0xd8b98a, 0.85),
    leaf: std(0x3f7d3c, 0.65, 0, { flatShading: true }),
    leafL: std(0x6aa357, 0.65, 0, { flatShading: true }),
    leafD: std(0x2c5a30, 0.7, 0, { flatShading: true }),
    orange: std(0xf08a3c, 0.5),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xe8f6ff,
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    star: std(0xfff3c4, 0.3, 0, { emissive: 0xffe9a8, emissiveIntensity: 3 }),
  };
}

// ---------------------------------------------------------------- helpers
export function setShadows(o: THREE.Object3D, cast = true, receive = true): void {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

/** Box by its size; y0 = bottom. r > 0 = rounded edges. */
export function box(w: number, h: number, d: number, mat: THREE.Material, x: number, y0: number, z: number, r = 0): THREE.Mesh {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y0 + h / 2, z);
  return m;
}

/** Cylinder; y0 = bottom. */
export function cyl(rTop: number, rBottom: number, h: number, mat: THREE.Material, x: number, y0: number, z: number, seg = 32): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), mat);
  m.position.set(x, y0 + h / 2, z);
  return m;
}

export function canvasTexture(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
  const [c, x] = makeCanvas(w, h);
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** A printed or glowing flat panel facing +z. glow > 0 makes it a light source (screens). */
export function panel(w: number, h: number, tex: THREE.Texture, glow = 0, opts: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, ...opts });
  if (glow > 0) {
    mat.emissiveMap = tex;
    mat.emissive = new THREE.Color(0xffffff);
    mat.emissiveIntensity = glow;
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

/** Largest font size (px) <= size at which `text` fits in maxW. */
export function fit(x: CanvasRenderingContext2D, text: string, maxW: number, size: number, font: string, weight = '700'): number {
  let s = size;
  for (; s > 8; s -= 1) {
    x.font = `${weight} ${s}px ${font}`;
    if (x.measureText(text).width <= maxW) break;
  }
  return s;
}

export function wrapLines(x: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (x.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function leafCluster(n: number, spread: number, size: number, y0: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const m = M!;
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const mat = [m.leaf, m.leafL, m.leafD][i % 3];
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(size * (0.6 + r() * 0.5), 1), mat);
    leaf.position.set((r() - 0.5) * spread, y0 + r() * spread * 0.6, (r() - 0.5) * spread * 0.7);
    leaf.scale.y = 0.8 + r() * 0.3;
    g.add(leaf);
  }
  return g;
}

// ---------------------------------------------------------------- icons (canvas)
type Icon = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number, col: string) => void;
const ICONS: Record<string, Icon> = {
  compass(x, cx, cy, r, col) {
    x.fillStyle = col;
    x.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = k % 2 ? r * 0.28 : r;
      x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    x.fill();
    x.strokeStyle = col;
    x.lineWidth = r * 0.08;
    x.beginPath();
    x.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
    x.stroke();
  },
  target(x, cx, cy, r, col) {
    x.strokeStyle = col;
    x.lineWidth = r * 0.13;
    for (const k of [0.85, 0.5]) {
      x.beginPath();
      x.arc(cx, cy, r * k, 0, Math.PI * 2);
      x.stroke();
    }
    x.fillStyle = col;
    x.beginPath();
    x.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
    x.fill();
  },
  info(x, cx, cy, r, col) {
    x.fillStyle = col;
    x.font = `700 ${Math.round(r * 1.5)}px ${SERIF}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('i', cx, cy + r * 0.08);
  },
  tech(x, cx, cy, r, col) {
    // double helix
    x.strokeStyle = col;
    x.lineWidth = r * 0.14;
    for (const s of [1, -1]) {
      x.beginPath();
      for (let k = 0; k <= 20; k++) {
        const t = k / 20;
        x.lineTo(cx + Math.sin(t * Math.PI * 2) * r * 0.45 * s, cy - r + t * r * 2);
      }
      x.stroke();
    }
  },
  nature(x, cx, cy, r, col) {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(cx - r * 0.7, cy + r * 0.8);
    x.quadraticCurveTo(cx - r * 0.9, cy - r * 0.6, cx + r * 0.8, cy - r * 0.9);
    x.quadraticCurveTo(cx + r * 0.7, cy + r * 0.6, cx - r * 0.7, cy + r * 0.8);
    x.fill();
  },
  culture(x, cx, cy, r, col) {
    x.fillStyle = col;
    x.beginPath();
    x.roundRect(cx - r * 0.85, cy - r * 0.7, r * 1.7, r * 1.15, r * 0.25);
    x.fill();
    x.beginPath();
    x.moveTo(cx - r * 0.3, cy + r * 0.4);
    x.lineTo(cx - r * 0.55, cy + r * 0.85);
    x.lineTo(cx + r * 0.1, cy + r * 0.4);
    x.fill();
  },
  garden(x, cx, cy, r, col) {
    x.fillStyle = col;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      x.beginPath();
      x.ellipse(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, r * 0.3, r * 0.48, a + Math.PI / 2, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#f6d36b';
    x.beginPath();
    x.arc(cx, cy, r * 0.25, 0, Math.PI * 2);
    x.fill();
  },
};

function arrow(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, dir: 'up' | 'down' | 'left' | 'right', col: string): void {
  const rot = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[dir];
  x.save();
  x.translate(cx, cy);
  x.rotate(rot);
  x.fillStyle = col;
  x.beginPath();
  x.moveTo(0, -s);
  x.lineTo(s * 0.8, 0);
  x.lineTo(s * 0.28, 0);
  x.lineTo(s * 0.28, s);
  x.lineTo(-s * 0.28, s);
  x.lineTo(-s * 0.28, 0);
  x.lineTo(-s * 0.8, 0);
  x.closePath();
  x.fill();
  x.restore();
}

/** Round sign on a post (counters, info desk). */
function postSign(icon: string, bg: string, fg: string, ring: THREE.Material, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  const m = M!;
  g.add(cyl(0.035, 0.035, y - 0.9, m.dark, 0, 0.9, z, 12));
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 48), ring);
  disk.rotation.x = Math.PI / 2;
  disk.position.set(0, y, z);
  const tex = canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = bg;
    x.beginPath();
    x.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    x.fill();
    ICONS[icon]?.(x, w / 2, h / 2, w * 0.3, fg);
  });
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 48),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35 }),
  );
  face.position.set(0, y, z + 0.032);
  g.add(disk, face);
  return g;
}

// ---------------------------------------------------------------- models
export type Builder = (p: PlacedProp) => THREE.Object3D;

function counter(color: string, colorL: string, colorD: string, title: string, icon: string): Builder {
  return () => {
    const m = M!;
    const g = new THREE.Group();
    const accent = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.5 });
    g.add(box(2.8, 0.9, 0.62, m.white, 0, 0, -0.34, 0.06));
    g.add(box(2.96, 0.06, 0.76, m.marble, 0, 0.9, -0.36, 0.02));
    const front = canvasTexture(1024, 160, (x, w, h) => {
      x.fillStyle = color;
      x.fillRect(0, 0, w, h);
      x.fillStyle = colorD;
      x.fillRect(0, h - 18, w, 18);
      x.fillStyle = '#ffffff';
      const s = fit(x, title, w - 120, 92, SANS);
      x.font = `700 ${s}px ${SANS}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(title, w / 2, h / 2 - 6);
    });
    const fp = panel(2.56, 0.4, front, 0.45);
    fp.position.set(0, 0.47, -0.025);
    g.add(fp);
    // light strip under the counter top
    const strip = box(2.7, 0.025, 0.02, new THREE.MeshStandardMaterial({ color: colorL, emissive: new THREE.Color(colorL), emissiveIntensity: 2.2 }), 0, 0.84, -0.02);
    g.add(strip, box(2.82, 0.03, 0.02, m.gold, 0, 0.12, -0.025));
    // small kiosk screen on the desk
    const kiosk = new THREE.Group();
    kiosk.add(box(0.56, 0.36, 0.04, m.dark, 0, 0, 0, 0.015));
    const scr = canvasTexture(256, 160, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, w, h);
      gr.addColorStop(0, colorD);
      gr.addColorStop(1, '#0f1d27');
      x.fillStyle = gr;
      x.fillRect(0, 0, w, h);
      ICONS[icon]?.(x, w / 2, h / 2, 42, colorL);
    });
    const sp = panel(0.5, 0.3, scr, 1.1);
    sp.position.set(0, 0.18, 0.021);
    kiosk.add(sp);
    kiosk.position.set(0.85, 0.96, -0.5);
    kiosk.rotation.x = -0.35;
    g.add(kiosk);
    g.add(postSign(icon, colorL, color, accent, 2.2, -0.62));
    return g;
  };
}

function infoDesk(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const arc = (rOut: number, rIn: number, ang: number, depth: number, mat: THREE.Material, y0: number) => {
    const s = new THREE.Shape();
    const c = 3.6;
    const pt = (r: number, a: number) => [r * Math.sin(a), c - r * Math.cos(a)] as const;
    s.moveTo(...pt(rOut, -ang));
    for (let k = 1; k <= 24; k++) s.lineTo(...pt(rOut, -ang + (2 * ang * k) / 24));
    for (let k = 24; k >= 0; k--) s.lineTo(...pt(rIn, -ang + (2 * ang * k) / 24));
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 4 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y0;
    return mesh;
  };
  g.add(arc(3.6, 3.05, 0.44, 0.9, m.oak, 0));
  g.add(arc(3.66, 2.98, 0.45, 0.05, m.marble, 0.92));
  const plate = canvasTexture(512, 112, (x, w, h) => {
    x.fillStyle = '#142635';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#c5a05b';
    x.lineWidth = 6;
    x.strokeRect(6, 6, w - 12, h - 12);
    x.fillStyle = '#e4c98d';
    x.font = `700 58px ${SANS}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('ACCUEIL', w / 2, h / 2 + 2);
  });
  const pl = panel(1.1, 0.24, plate, 0.6);
  pl.position.set(0, 0.55, 0.03);
  g.add(pl);
  // brochures in the room colours
  ['#3fae98', '#4d9a4f', '#b5542d', '#9b84cf'].forEach((c, i) => {
    const b = box(0.22, 0.05 + i * 0.01, 0.3, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }), -1.0 + i * 0.27, 0.97, -0.3);
    b.rotation.y = (i - 1.5) * 0.12;
    g.add(b);
  });
  g.add(postSign('info', '#142635', '#e4c98d', m.gold, 2.15, -0.75));
  return g;
}

function timelineWall(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const W = 7.0;
  const H = 1.5;
  g.add(box(W + 0.16, H + 0.16, 0.1, m.gold, 0, 0.5 - 0.08, 0.05, 0.03));
  g.add(box(W, H, 0.12, m.midnight, 0, 0.5, 0.06, 0.02));
  const events = CONTENT.timeline;
  const tex = canvasTexture(2048, 440, (x, w, h) => {
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#16303f');
    gr.addColorStop(1, '#0c1822');
    x.fillStyle = gr;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#c5a05b';
    x.font = `700 46px ${SANS}`;
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    x.fillText('LA FRISE DU FUTUR', 60, 78);
    x.fillStyle = 'rgba(233,222,200,0.6)';
    x.font = `italic 30px ${SERIF}`;
    x.fillText(CONTENT.museum.slogan, 60, 122);
    const y = 270;
    const x0 = 110;
    const x1 = w - 110;
    x.strokeStyle = '#c5a05b';
    x.lineWidth = 8;
    x.beginPath();
    x.moveTo(x0 - 40, y);
    x.lineTo(x1 + 40, y);
    x.stroke();
    events.forEach((ev, i) => {
      const px = x0 + ((x1 - x0) * i) / Math.max(1, events.length - 1);
      const acc = ROOM_ACCENT[ev.room] ?? ROOM_ACCENT.hall;
      x.fillStyle = acc.l;
      x.beginPath();
      x.arc(px, y, 17, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = acc.c;
      x.beginPath();
      x.arc(px, y, 11, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#f8f2e4';
      x.font = `700 ${ev.year.length > 4 ? 24 : 32}px ${SANS}`;
      x.textAlign = 'center';
      x.fillText(ev.year, px, i % 2 ? y + 70 : y - 38);
    });
  });
  const scr = panel(W - 0.2, H - 0.2, tex, 1.05);
  scr.position.set(0, 0.5 + H / 2, 0.125);
  g.add(scr);
  // two little gallery lamps above
  for (const sx of [-2.2, 2.2]) {
    const arm = box(0.05, 0.05, 0.42, m.dark, sx, 2.12, 0.21);
    const head = cyl(0.07, 0.1, 0.12, m.dark, sx, 2.02, 0.42, 16);
    const bulb = cyl(0.06, 0.06, 0.01, new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xfff1c9, emissiveIntensity: 4 }), sx, 2.015, 0.42, 16);
    g.add(arm, head, bulb);
  }
  return g;
}

/**
 * The fresco of humanity (image provided by the team: client/public/assets/props/hall_fresco.jpg),
 * mounted on the hall's north wall like a mural, softly self-lit so it reads in the dim hall.
 */
function hallFresco(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const W = 6.2;
  const H = W / (2048 / 677);
  const y0 = 0.12;
  g.add(box(W + 0.14, H + 0.14, 0.06, m.dark, 0, y0 - 0.07, 0.03, 0.02));
  g.add(box(W + 0.2, 0.05, 0.1, m.gold, 0, y0 - 0.1, 0.05, 0.01));
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, emissive: 0xffffff, emissiveIntensity: 0.3 });
  const art = MANIFEST.props.hall_fresco;
  if (art)
    new THREE.TextureLoader().load(
      art.url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        mat.map = tex;
        mat.emissiveMap = tex;
        mat.needsUpdate = true;
      },
      undefined,
      () => console.warn('[3d] missing art for the fresco', art.url),
    );
  mat.userData.keep = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
  face.position.set(0, y0 + H / 2, 0.065);
  face.receiveShadow = true;
  g.add(face);
  return g;
}

/** The Mission 2046 leaderboard on a stand (free-standing, next to the Mission counter). */
function leaderboardKiosk(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const z = -0.3;
  const screen = leaderboardScreen();
  screen.scale.setScalar(0.52);
  screen.position.set(0, 0.6, z);
  g.add(screen);
  for (const sx of [-0.9, 0.9]) g.add(box(0.08, 1.0, 0.08, m.dark, sx, 0, z - 0.04, 0.02));
  g.add(box(2.1, 0.05, 0.36, m.dark, 0, 0, z - 0.04, 0.02));
  g.add(box(2.42, 0.04, 0.12, m.gold, 0, 0.6 + 0.55 * 0.52 - 0.04, z + 0.02, 0.01));
  return g;
}

function leaderboardScreen(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const W = 4.6;
  const H = 1.4;
  g.add(box(W, H, 0.12, m.dark, 0, 0.55, 0.06, 0.04));
  const tex = canvasTexture(1280, 390, (x, w, h) => {
    x.fillStyle = '#0d1b25';
    x.fillRect(0, 0, w, h);
    x.textAlign = 'center';
    x.fillStyle = '#c5a05b';
    x.font = `700 54px ${SANS}`;
    x.fillText('CLASSEMENTS', w / 2, 80);
    x.fillStyle = 'rgba(233,222,200,0.16)';
    for (let k = 0; k < 3; k++) x.fillRect(220, 122 + k * 62, w - 440, 40);
    x.fillStyle = '#f8f2e4';
    x.font = `700 74px ${SANS}`;
    x.fillText('BIENTÔT', w / 2, 230);
    x.fillStyle = 'rgba(233,222,200,0.65)';
    x.font = `italic 30px ${SERIF}`;
    x.fillText('Les missions ne sont pas encore ouvertes', w / 2, 330);
  });
  const scr = panel(W - 0.18, H - 0.18, tex, 1.1);
  scr.position.set(0, 0.55 + H / 2, 0.125);
  g.add(scr);
  return g;
}

function portalNature(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  for (const sx of [-2.22, 2.22]) {
    g.add(box(0.44, 2.55, 0.5, m.green, sx, 0, 0.12, 0.05));
    g.add(box(0.52, 0.1, 0.56, m.gold, sx, 0, 0.12, 0.02));
    g.add(leafCluster(5, 0.6, 0.16, 2.55, Math.abs(sx * 100) | 0));
  }
  g.add(box(4.96, 0.5, 0.52, m.green, 0, 2.3, 0.12, 0.06));
  g.add(box(5.0, 0.05, 0.56, m.gold, 0, 2.28, 0.12, 0.01));
  const tex = canvasTexture(1024, 90, (x, w, h) => {
    x.fillStyle = '#1c4744';
    x.fillRect(0, 0, w, h);
    const t = (roomContent('nature')?.title ?? 'Nature').toUpperCase();
    const s = fit(x, t, w - 60, 52, SANS);
    x.fillStyle = '#f3ead8';
    x.font = `700 ${s}px ${SANS}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(t, w / 2, h / 2 + 2);
  });
  const plate = panel(3.8, 0.33, tex, 0.7);
  plate.position.set(0, 2.55, 0.385);
  g.add(plate);
  const vine = leafCluster(12, 4.4, 0.15, 2.72, 77);
  g.add(vine);
  // soft green light under the lintel
  g.add(box(4.0, 0.03, 0.03, new THREE.MeshStandardMaterial({ color: 0xbff5c8, emissive: 0xa9f0b4, emissiveIntensity: 2 }), 0, 2.27, 0.36));
  return g;
}

const ROOM_ARROW: Record<string, 'up' | 'down' | 'left' | 'right'> = { tech: 'left', nature: 'up', culture: 'right', garden: 'down' };

function totem(room: string): Builder {
  return (p) => {
    const m = M!;
    const acc = ROOM_ACCENT[room] ?? ROOM_ACCENT.hall;
    const g = new THREE.Group();
    const z = -0.16;
    g.add(box(0.64, 0.07, 0.38, m.dark, 0, 0, z, 0.02));
    g.add(box(0.5, 1.62, 0.22, m.midnight, 0, 0.07, z, 0.04));
    g.add(box(0.53, 0.16, 0.25, new THREE.MeshStandardMaterial({ color: acc.c, emissive: new THREE.Color(acc.c), emissiveIntensity: 0.5, roughness: 0.4 }), 0, 1.69, z, 0.03));
    const title = (roomContent(room)?.title ?? p.title ?? room).toUpperCase();
    const tex = canvasTexture(192, 560, (x, w, h) => {
      x.fillStyle = '#142635';
      x.fillRect(0, 0, w, h);
      x.fillStyle = acc.c;
      x.fillRect(0, 0, w, 150);
      ICONS[room]?.(x, w / 2, 76, 46, '#f8f2e4');
      x.fillStyle = '#f8f2e4';
      x.textAlign = 'center';
      x.font = `700 21px ${SANS}`;
      const lines = wrapLines(x, title, w - 24);
      lines.forEach((l, i) => x.fillText(l, w / 2, 200 + i * 30));
      arrow(x, w / 2, h - 90, 46, ROOM_ARROW[room] ?? 'up', acc.l);
    });
    const face = panel(0.44, 1.28, tex, 0.55);
    face.position.set(0, 0.88, z + 0.112);
    g.add(face);
    return g;
  };
}

function easel(p: PlacedProp): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const lean = -0.14;
  for (const sx of [-0.44, 0.44]) {
    const leg = box(0.06, 1.75, 0.06, m.oak, 0, -0.875, 0);
    const pivot = new THREE.Group();
    pivot.add(leg);
    leg.position.y = 0.875;
    pivot.position.set(sx, 0, -0.08);
    pivot.rotation.x = lean;
    g.add(pivot);
  }
  const back = new THREE.Group();
  const bl = box(0.05, 1.7, 0.05, m.oakD, 0, 0, 0);
  back.add(bl);
  back.position.set(0, 0, -0.72);
  back.rotation.x = 0.33;
  g.add(back);
  const board = new THREE.Group();
  board.add(box(1.04, 0.78, 0.04, m.oakD, 0, 0, 0, 0.01));
  const room = String(p.props.room ?? '');
  const roomTitle = roomContent(room)?.title ?? p.title;
  const tex = canvasTexture(520, 390, (x, w, h) => {
    x.fillStyle = '#f6f2ea';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#793d49';
    x.fillRect(0, 0, w, 96);
    x.fillStyle = '#f8f2e4';
    x.textAlign = 'center';
    x.font = `700 40px ${SANS}`;
    x.fillText('SALLE EN', w / 2, 44);
    x.fillText('PRÉPARATION', w / 2, 86);
    x.fillStyle = '#142635';
    x.font = `700 30px ${SERIF}`;
    wrapLines(x, roomTitle, w - 50).slice(0, 3).forEach((l, i) => x.fillText(l, w / 2, 150 + i * 38));
    x.fillStyle = '#5b4a3a';
    x.font = `italic 26px ${SERIF}`;
    x.fillText('Les expositions arrivent bientôt', w / 2, h - 36);
  });
  const face = panel(0.98, 0.72, tex, 0.12);
  face.position.set(0, 0.39, 0.022);
  board.add(face);
  board.position.set(0, 0.86, -0.06);
  board.rotation.x = lean;
  g.add(board);
  g.add(box(1.08, 0.04, 0.12, m.oak, 0, 0.84, 0.0));
  // a work-in-progress cone, for honesty and fun
  const cone = new THREE.Group();
  cone.add(box(0.36, 0.04, 0.36, m.orange, 0, 0, 0));
  cone.add(cyl(0.03, 0.15, 0.48, m.orange, 0, 0.04, 0, 20));
  cone.add(cyl(0.085, 0.105, 0.09, m.white, 0, 0.22, 0, 20));
  cone.position.set(0.85, 0, -0.1);
  g.add(cone);
  return g;
}

function sculpture(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const z = -0.38;
  g.add(cyl(0.62, 0.7, 0.5, m.marble, 0, 0, z, 56));
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 56), m.gold);
  trim.rotation.x = Math.PI / 2;
  trim.position.set(0, 0.5, z);
  g.add(trim);
  const y0 = 0.5;
  const HG = 1.5;
  g.add(cyl(0.46, 0.46, 0.07, m.gold, 0, y0, z, 48));
  g.add(cyl(0.46, 0.46, 0.07, m.gold, 0, y0 + 0.07 + HG, z, 48));
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.5;
    g.add(cyl(0.028, 0.028, HG, m.gold, Math.cos(a) * 0.4, y0 + 0.07, z + Math.sin(a) * 0.4, 12));
  }
  const prof = [
    [0.02, 0], [0.29, 0.02], [0.34, 0.16], [0.3, 0.45], [0.13, 0.67], [0.045, 0.75],
    [0.13, 0.83], [0.3, 1.05], [0.34, 1.34], [0.29, 1.48], [0.02, 1.5],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), m.glass);
  glass.position.set(0, y0 + 0.07, z);
  glass.renderOrder = 3;
  glass.castShadow = false;
  // golden sand below, stars above
  const sand = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.26, 40), m.sand);
  sand.position.set(0, y0 + 0.07 + 0.15, z);
  const stream = cyl(0.007, 0.007, 0.45, new THREE.MeshStandardMaterial({ color: 0xffe3a0, emissive: 0xffd98a, emissiveIntensity: 2.5 }), 0, y0 + 0.07 + 0.28, z, 8);
  const stars = new THREE.Group();
  stars.name = 'stars';
  const starGeo = new THREE.IcosahedronGeometry(0.022, 0);
  /** Inner radius of the glass at height y (linear between profile points). */
  const radiusAt = (y: number) => {
    for (let k = 1; k < prof.length; k++)
      if (y <= prof[k].y) {
        const a = prof[k - 1];
        const b = prof[k];
        return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
      }
    return 0;
  };
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399;
    const yy = 0.98 + (((i * 53) % 31) / 31) * 0.42;
    const rr = (0.15 + (((i * 37) % 23) / 23) * 0.8) * Math.max(0, radiusAt(yy) - 0.05);
    const s = new THREE.Mesh(starGeo, m.star);
    s.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
    stars.add(s);
  }
  stars.position.set(0, y0 + 0.07, z);
  g.add(glass, sand, stream, stars);
  const plaque = canvasTexture(512, 96, (x, w, h) => {
    x.fillStyle = '#142635';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#e4c98d';
    x.font = `700 40px ${SANS}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('LE SABLIER DE 2046', w / 2, h / 2 + 2);
  });
  const pl = panel(0.78, 0.15, plaque, 0.5);
  pl.position.set(0, 0.3, z + 0.7);
  pl.rotation.x = -0.15;
  g.add(pl);
  g.userData.animate = (t: number) => {
    stars.rotation.y = t * 0.35;
  };
  return g;
}

function bench(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  for (const z of [-0.08, -0.22, -0.36]) g.add(box(1.92, 0.05, 0.12, m.oak, 0, 0.4, z, 0.015));
  for (const sx of [-0.78, 0.78]) {
    g.add(box(0.06, 0.4, 0.06, m.dark, sx, 0, -0.06));
    g.add(box(0.06, 0.4, 0.06, m.dark, sx, 0, -0.38));
    g.add(box(0.06, 0.05, 0.38, m.dark, sx, 0.35, -0.22));
  }
  return g;
}

function planter(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const z = -0.22;
  g.add(cyl(0.34, 0.27, 0.6, m.midnight, 0, 0, z, 36));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 36), m.gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.6, z);
  g.add(rim, cyl(0.32, 0.32, 0.02, m.soil, 0, 0.57, z, 24));
  // long leaves fanning out
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), k % 2 ? m.leaf : m.leafL);
    leaf.scale.set(0.07, 0.42, 0.03);
    const pivot = new THREE.Group();
    leaf.position.y = 0.38;
    pivot.add(leaf);
    pivot.position.set(0, 0.6, z);
    pivot.rotation.set(0.5 + (k % 3) * 0.12, a, 0, 'YXZ');
    g.add(pivot);
  }
  const bush = leafCluster(5, 0.35, 0.14, 0.7, 13);
  bush.position.z = z;
  g.add(bush);
  return g;
}

function sloganFloor(): THREE.Object3D {
  const text = CONTENT.museum.slogan;
  const tex = canvasTexture(2048, 200, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const s = fit(x, text, w - 80, 120, SERIF, 'italic 700');
    x.font = `italic 700 ${s}px ${SERIF}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#d9b46a';
    x.fillText(text, w / 2, h / 2);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    metalness: 0.8,
    roughness: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 0.94), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.004, -1.3);
  mesh.receiveShadow = true;
  return mesh;
}

function meetingPoint(): THREE.Object3D {
  const m = M!;
  const g = new THREE.Group();
  const tex = canvasTexture(512, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    x.fillStyle = 'rgba(20,38,53,0.55)';
    x.beginPath();
    x.arc(cx, cy, w / 2, 0, Math.PI * 2);
    x.fill();
    ICONS.compass(x, cx, cy, 120, '#c5a05b');
    x.fillStyle = '#e4c98d';
    x.font = `700 34px ${SANS}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const label = 'POINT DE RENCONTRE · ';
    const chars = [...(label + label)];
    chars.forEach((ch, i) => {
      const a = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
      x.save();
      x.translate(cx + Math.cos(a) * 205, cy + Math.sin(a) * 205);
      x.rotate(a + Math.PI / 2);
      x.fillText(ch, 0, 0);
      x.restore();
    });
  });
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 64),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.3, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(0, 0.003, -0.8);
  disc.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.13, 64), m.brass);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.004, -0.8);
  ring.receiveShadow = true;
  (ring.material as THREE.MeshStandardMaterial).polygonOffset = true;
  (ring.material as THREE.MeshStandardMaterial).polygonOffsetFactor = -2;
  g.add(disc, ring);
  return g;
}

const MODELS: Record<string, Builder> = {
  counter_discovery: counter('#28605c', '#bfe3d6', '#1c4744', 'DISCOVERY TOUR', 'compass'),
  counter_mission: counter('#793d49', '#efc3cb', '#56262f', 'MISSION 2046', 'target'),
  info_desk: infoDesk,
  timeline_wall: timelineWall,
  leaderboard_screen: leaderboardScreen,
  leaderboard_kiosk: leaderboardKiosk,
  hall_fresco: hallFresco,
  portal_nature: portalNature,
  hall_sculpture: sculpture,
  bench_modern: bench,
  planter_modern: planter,
  slogan_floor: sloganFloor,
  meeting_point: meetingPoint,
  totem_tech: totem('tech'),
  totem_nature: totem('nature'),
  totem_culture: totem('culture'),
  totem_garden: totem('garden'),
  sign_preparation: easel,
  // Technologie & Progrès humain (salle 1): see three/tech/
  ...TECH_MODELS,
  ...GARDEN_MODELS,
  ...NATURE_MODELS,
};

// ---------------------------------------------------------------- 2D art as a cut-out (fallback)
const artCache = new Map<string, Promise<THREE.Texture | null>>();
function loadArt(key: string): Promise<THREE.Texture | null> {
  let p = artCache.get(key);
  if (p) return p;
  const a = MANIFEST.props[key];
  p = !a
    ? Promise.resolve(null)
    : new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const [c, x] = makeCanvas(Math.round(a.width * ART_SCALE), Math.round(a.height * ART_SCALE));
          x.drawImage(img, 0, 0, c.width, c.height);
          const t = new THREE.CanvasTexture(c);
          t.colorSpace = THREE.SRGBColorSpace;
          resolve(t);
        };
        img.onerror = () => {
          console.warn('[3d] missing art for prop', key, a.url);
          resolve(null);
        };
        img.src = a.url;
      });
  artCache.set(key, p);
  return p;
}

function cutout(p: PlacedProp): THREE.Object3D {
  const g = new THREE.Group();
  const key = p.locked && MANIFEST.props[`${p.prop}_locked`] ? `${p.prop}_locked` : p.prop;
  const a = MANIFEST.props[key];
  if (!a) return g;
  const w = a.width / 32;
  const h = a.height / 32;
  const anchor = a.anchorY ?? 1;
  void loadArt(key).then((tex) => {
    if (!tex) return;
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, roughness: 0.7, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h * (0.5 - (1 - anchor)), 0);
    const mesh = new THREE.Mesh(geo, mat);
    if (p.def.layer === 'decal') {
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.004;
    } else if (p.def.layer === 'wall') {
      mesh.position.set(0, 0.35, 0.03);
    } else {
      // leaning slightly towards the camera so the drawing reads like in 2D
      mesh.rotation.x = 0.45;
      mesh.castShadow = true;
    }
    mesh.receiveShadow = true;
    g.add(mesh);
  });
  return g;
}

// ---------------------------------------------------------------- public
export interface Prop3D {
  prop: PlacedProp;
  object: THREE.Object3D;
  /** Materials that light up when the prop is focused. */
  highlight: THREE.MeshStandardMaterial[];
  animate?: (t: number) => void;
}

/** Wall props hang on the wall face: the nearest tile edge to their base line. */
function wallZ(p: PlacedProp): number {
  return Math.round((p.y + (p.def.depthOffset ?? 0)) / 32);
}

export function buildProp(p: PlacedProp): Prop3D {
  M ??= makeMaterials();
  const builder = MODELS[p.prop];
  const object = builder ? builder(p) : cutout(p);
  object.position.set(p.x / 32, 0, p.def.layer === 'wall' ? wallZ(p) : p.y / 32);
  object.name = `prop-${p.id}`;
  if (p.def.layer !== 'decal') setShadows(object);
  const highlight: THREE.MeshStandardMaterial[] = [];
  if (p.interact) {
    // own copies of the materials so only this prop glows when focused
    const clones = new Map<THREE.Material, THREE.Material>();
    object.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const src = mesh.material as THREE.MeshStandardMaterial;
      // userData.keep: materials animated by the model itself (screens, lights) stay shared
      if (!src.isMeshStandardMaterial || src.emissiveMap || src.transparent || src.userData.keep) return;
      let cl = clones.get(src) as THREE.MeshStandardMaterial | undefined;
      if (!cl) {
        cl = src.clone();
        cl.userData.baseEmissive = cl.emissive.clone();
        cl.userData.baseIntensity = cl.emissiveIntensity;
        clones.set(src, cl);
        highlight.push(cl);
      }
      mesh.material = cl;
    });
  }
  return { prop: p, object, highlight, animate: object.userData.animate as ((t: number) => void) | undefined };
}

const GOLD = new THREE.Color(0xe9c46a);
/** k in 0..1: how much the prop glows (focus highlight). */
export function setHighlight(p: Prop3D, k: number): void {
  for (const m of p.highlight) {
    m.emissive.copy(m.userData.baseEmissive as THREE.Color).lerp(GOLD, k);
    m.emissiveIntensity = Math.max(m.userData.baseIntensity as number, 0.22 * k);
  }
}
