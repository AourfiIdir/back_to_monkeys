/**
 * Building blocks of the Technology room's 3D models: lab furniture, glass cases, live
 * screens, museum labels (cartels), speech bubbles, a mannequin, neural helmets.
 * Local frame (see three/props.ts): origin = the prop's map point, +z = south (front),
 * floor props stand on z in [-depth, 0]; 1 unit = 1 tile = 32 px.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { onExhibitEvent, type ExhibitEvent } from '../../exhibits/events';
import { settings } from '../../settings';
import { SANS, SERIF, box, canvasTexture, cyl, fit, mats, wrapLines } from '../props';
import { makeCanvas } from '../textures';

export const ZONE_ACCENT: Record<string, string> = {
  bioprint: '#5fb7d8',
  dreamvision: '#7b7fe6',
  animalink: '#7fb36a',
  memotaste: '#e09a52',
  forest: '#4d9a4f',
  station: '#c9a46a',
  ocean: '#2f7fa8',
};

/** Materials of the labs (created once). */
let L: ReturnType<typeof labMaterials> | null = null;
function labMaterials() {
  const std = (color: number, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    labWhite: std(0xf2f5f5, 0.42),
    labGrey: std(0xc9d3d6, 0.6, 0.05),
    steel: std(0xb7c2c8, 0.42, 0.85),
    darkSteel: std(0x4a5660, 0.35, 0.8),
    rubber: std(0x2b3036, 0.8),
    mint: std(0x3fae98, 0.4),
    screenOff: std(0x0e1a22, 0.25, 0.2),
    wood: std(0xc8a27a, 0.55),
    woodD: std(0x8a5f3c, 0.6),
    paper: std(0xf4ecd8, 0.85),
    fabric: std(0x9aa6c8, 0.9),
    fabricWarm: std(0xd9b38c, 0.9),
    mannequin: new THREE.MeshPhysicalMaterial({ color: 0xd9dde2, roughness: 0.35, clearcoat: 0.4 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      roughness: 0.05,
      transparent: true,
      opacity: 0.16,
      clearcoat: 0.3,
      envMapIntensity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    fluid: new THREE.MeshPhysicalMaterial({
      color: 0xffd7de,
      roughness: 0.1,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}
export function lab(): ReturnType<typeof labMaterials> {
  L ??= labMaterials();
  return L;
}

/** A glowing material the model animates itself (kept out of the focus highlight clones). */
export function glowMat(color: number, intensity = 1.5, base = 0x111111): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
  m.userData.keep = true;
  return m;
}

export function physical(color: number, roughness = 0.35, clearcoat = 0.6, extra: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.2, ...extra });
}

export function sphere(r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 24): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

export function tube(points: [number, number, number][], r: number, mat: THREE.Material, seg = 24): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat);
}

/** Time for idle (decorative) loops: slowed down when the visitor asked for fewer animations. */
/** The local visitor's position (tiles), updated by Game3D every frame before the animations run. */
export const viewer = { x: 0, z: 0 };

export function idle(t: number): number {
  return settings.reducedMotion ? t * 0.2 : t;
}

/** Frame-rate independent easing toward a target (`rate` per second). */
export function approach(cur: number, target: number, rate: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-rate * dt));
}

/** A clock for animate(t): each call returns the seconds since the previous one (capped). */
export function clock(): (t: number) => number {
  let last = -1;
  return (t) => {
    const dt = last < 0 ? 0 : Math.min(0.5, Math.max(0, t - last));
    last = t;
    return dt;
  };
}

/** Subscribes the model to its exhibit's events (panel actions, item picks, steps). */
export function listen(p: PlacedProp, fn: (e: ExhibitEvent) => void): void {
  const id = String(p.props.exhibit ?? '');
  if (!id) return;
  onExhibitEvent((e) => {
    if (e.exhibit === id) fn(e);
  });
}

/** Lab bench: white top, steel frame, closed cabinet on one side. Top at y = h. */
export function bench(w: number, d: number, h = 0.82, z = -d / 2): THREE.Group {
  const m = lab();
  const g = new THREE.Group();
  g.add(box(w, 0.06, d, m.labWhite, 0, h - 0.06, z, 0.02));
  for (const sx of [-1, 1]) {
    g.add(box(0.06, h - 0.06, 0.06, m.steel, sx * (w / 2 - 0.08), 0, z - d / 2 + 0.08));
    g.add(box(0.06, h - 0.06, 0.06, m.steel, sx * (w / 2 - 0.08), 0, z + d / 2 - 0.08));
  }
  g.add(box(w * 0.38, h - 0.14, d - 0.1, m.labGrey, w * 0.28, 0.04, z, 0.02));
  g.add(box(w * 0.36, 0.02, 0.02, m.steel, w * 0.28, h * 0.55, z + d / 2 - 0.04));
  return g;
}

/** Glass case on a plinth: inner floor at y = plinthH. */
export function glassCase(w: number, d: number, h: number, plinthH = 0.7, z = -d / 2): THREE.Group {
  const m = lab();
  const g = new THREE.Group();
  g.add(box(w, plinthH, d, m.labWhite, 0, 0, z, 0.03));
  g.add(box(w * 0.98, 0.03, d * 0.98, m.darkSteel, 0, plinthH, z));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h, d * 0.96), m.glass);
  glass.position.set(0, plinthH + 0.03 + h / 2, z);
  glass.castShadow = false;
  g.add(glass);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) g.add(box(0.03, h, 0.03, m.steel, sx * (w * 0.48), plinthH + 0.03, z + sz * (d * 0.48)));
  g.add(box(w, 0.04, d, m.steel, 0, plinthH + 0.03 + h, z, 0.01));
  return g;
}

/**
 * A screen whose picture is painted on a canvas (throttled to ~10 fps). `paint` gets the
 * time in seconds. Returns the mesh (facing +z) and an update function for animate().
 */
export function liveScreen(
  w: number,
  h: number,
  px: [number, number],
  paint: (x: CanvasRenderingContext2D, w: number, h: number, t: number) => void,
  glow = 1.1,
): { mesh: THREE.Mesh; update: (t: number) => void; redraw: () => void } {
  const [c, x] = makeCanvas(px[0], px[1]);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.3 });
  mat.userData.keep = true;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  let last = -1;
  let t0 = 0;
  const draw = (t: number) => {
    paint(x, px[0], px[1], t);
    tex.needsUpdate = true;
  };
  draw(0);
  return {
    mesh,
    update: (t) => {
      t0 = t;
      if (t - last < (settings.reducedMotion ? 0.5 : 0.1)) return;
      last = t;
      draw(t);
    },
    redraw: () => draw(t0),
  };
}

/** A monitor (frame + screen) on a short stand, screen facing +z, centred at y. */
export function monitor(w: number, h: number, y: number, z: number, screen: THREE.Mesh, stand = true): THREE.Group {
  const m = lab();
  const g = new THREE.Group();
  g.add(box(w + 0.08, h + 0.08, 0.06, m.darkSteel, 0, y - h / 2 - 0.04, z - 0.04, 0.02));
  screen.position.set(0, y, z + 0.002);
  g.add(screen);
  if (stand) {
    g.add(box(0.06, y - h / 2, 0.06, m.darkSteel, 0, 0, z - 0.06));
    g.add(box(0.36, 0.02, 0.2, m.darkSteel, 0, 0, z - 0.06));
  }
  return g;
}

/**
 * Museum label (cartel) on a small slanted stand: the exhibit's (or item's) name, in the
 * zone's colour. Placed at (x, z) in the model's frame, clamped to the object's collision
 * box (footprint + frontPad).
 */
export function plaque(p: PlacedProp, x: number, z: number, height = 0.72): THREE.Group {
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const item = ex?.items?.find((i) => i.id === p.props.item);
  const title = item?.name ?? ex?.name ?? p.title;
  const accent = ZONE_ACCENT[ex?.zone ?? ''] ?? '#3fae98';
  const tex = canvasTexture(320, 150, (c, w, h) => {
    c.fillStyle = '#f7f3ea';
    c.fillRect(0, 0, w, h);
    c.fillStyle = accent;
    c.fillRect(0, 0, 10, h);
    c.fillStyle = '#142635';
    const size = fit(c, title, w - 40, 34, SERIF);
    c.font = `700 ${size}px ${SERIF}`;
    const lines = wrapLines(c, title, w - 40).slice(0, 2);
    lines.forEach((l, i) => c.fillText(l, 24, 52 + i * (size + 6)));
    c.fillStyle = '#6a7680';
    c.font = `600 18px ${SANS}`;
    c.fillText('E · examiner', 24, h - 18);
  });
  const m = lab();
  const g = new THREE.Group();
  g.add(cyl(0.025, 0.025, height - 0.05, m.darkSteel, 0, 0, 0, 10));
  g.add(cyl(0.12, 0.14, 0.02, m.darkSteel, 0, 0, 0, 16));
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.235), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  plate.position.set(0, height, 0.02);
  plate.rotation.x = -0.75;
  g.add(plate);
  g.add(box(0.52, 0.02, 0.27, m.darkSteel, 0, height - 0.07, -0.02));
  g.children[g.children.length - 1].rotation.x = -0.75;
  // inside the object's width and its collision margin in front (PropDef.frontPad), so
  // visitors never walk through the stand: plate half-width 0.25, base radius 0.14
  const fw = (p.def.footprint?.[0] ?? 32) / 32;
  const pad = (p.def.frontPad ?? 0) / 32;
  const maxX = Math.max(0, fw / 2 - 0.25);
  g.position.set(Math.max(-maxX, Math.min(maxX, x)), 0, Math.min(z, Math.max(0.02, pad - 0.2)));
  return g;
}

/** A speech bubble that always faces the camera (Animalink translations…). */
export function bubble(): { sprite: THREE.Sprite; say: (text: string, seconds?: number) => void; update: (t: number) => void } {
  const [c, x] = makeCanvas(512, 180);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false });
  mat.userData.keep = true;
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.84, 1);
  sprite.renderOrder = 10;
  let until = 0;
  let now = 0;
  const tick = clock();
  return {
    sprite,
    say(text, seconds = 6) {
      x.clearRect(0, 0, 512, 180);
      x.fillStyle = 'rgba(255,252,244,0.97)';
      x.strokeStyle = '#3fae98';
      x.lineWidth = 6;
      x.beginPath();
      x.roundRect(8, 8, 496, 130, 26);
      x.fill();
      x.stroke();
      x.beginPath();
      x.moveTo(230, 136);
      x.lineTo(256, 172);
      x.lineTo(282, 136);
      x.fill();
      x.fillStyle = '#142635';
      const size = 30;
      x.font = `italic ${size}px ${SERIF}`;
      const lines = wrapLines(x, `« ${text} »`, 460).slice(0, 3);
      const y0 = 73 - ((lines.length - 1) * (size + 4)) / 2;
      x.textAlign = 'center';
      lines.forEach((l, i) => x.fillText(l, 256, y0 + i * (size + 4) + 10));
      x.textAlign = 'start';
      tex.needsUpdate = true;
      until = now + seconds;
    },
    update(t) {
      now = t;
      const target = t < until ? 1 : 0;
      mat.opacity = approach(mat.opacity, target, 7.5, tick(t));
      sprite.visible = mat.opacity > 0.01;
    },
  };
}

/** A smooth, faceless mannequin head + shoulders (for helmets), facing +z. */
export function mannequinBust(y: number): THREE.Group {
  const m = lab();
  const g = new THREE.Group();
  g.add(sphere(0.2, m.mannequin, 0, y + 0.22, 0, 1, 1.12, 1.05));
  g.add(cyl(0.08, 0.1, 0.16, m.mannequin, 0, y - 0.02, 0, 16));
  const shoulders = sphere(0.3, m.mannequin, 0, y - 0.1, 0, 1.3, 0.42, 0.7);
  g.add(shoulders);
  return g;
}

/** A neural helmet: a dome of soft sensor pads that glow. Returns the group and the sensor material. */
export function neuralHelmet(shell: number, glow: number, r = 0.215): { group: THREE.Group; sensors: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const shellMat = physical(shell, 0.3, 0.8);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), shellMat);
  dome.scale.set(1.02, 1.1, 1.08);
  g.add(dome);
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, 0.018, 8, 40), lab().steel);
  band.rotation.x = Math.PI / 2;
  band.position.y = r * 0.06;
  g.add(band);
  const sensors = glowMat(glow, 1.2);
  const pad = new THREE.SphereGeometry(0.022, 10, 8);
  const pads = new THREE.InstancedMesh(pad, sensors, 26);
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399963;
    const k = 0.18 + (i / 26) * 0.72;
    const phi = k * Math.PI * 0.5;
    const v = new THREE.Vector3(Math.cos(a) * Math.sin(phi), Math.cos(phi), Math.sin(a) * Math.sin(phi)).multiplyScalar(r * 1.1);
    v.y *= 1.1;
    mtx.makeTranslation(v.x, v.y, v.z);
    pads.setMatrixAt(i, mtx);
  }
  g.add(pads);
  return { group: g, sensors };
}

/** Freestanding information panel (charters, limits…): a printed board on two feet. */
export function infoBoard(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, accent: string): THREE.Group {
  const m = lab();
  const g = new THREE.Group();
  const tex = canvasTexture(Math.round(w * 220), Math.round(h * 220), (x, cw, ch) => {
    x.fillStyle = '#f6f4ee';
    x.fillRect(0, 0, cw, ch);
    x.fillStyle = accent;
    x.fillRect(0, 0, cw, 14);
    draw(x, cw, ch);
  });
  const board = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.05, 2, 0.02), [
    m.labWhite,
    m.labWhite,
    m.labWhite,
    m.labWhite,
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
    m.labWhite,
  ]);
  board.position.set(0, 0.25 + h / 2, -0.15);
  g.add(board);
  for (const sx of [-1, 1]) {
    g.add(box(0.05, 0.3, 0.05, m.steel, sx * (w / 2 - 0.12), 0, -0.15));
    g.add(box(0.12, 0.03, 0.3, m.darkSteel, sx * (w / 2 - 0.12), 0, -0.15));
  }
  return g;
}

/** Writes a short multi-line text block on a canvas (title + lines). */
export function textBlock(x: CanvasRenderingContext2D, w: number, title: string, lines: string[], color: string, y0 = 60): void {
  x.fillStyle = color;
  const size = fit(x, title, w - 50, 40, SANS, '800');
  x.font = `800 ${size}px ${SANS}`;
  x.fillText(title, 26, y0);
  x.fillStyle = '#2a3a46';
  x.font = `500 24px ${SANS}`;
  let y = y0 + 46;
  for (const l of lines) {
    for (const ln of wrapLines(x, l, w - 52)) {
      x.fillText(ln, 26, y);
      y += 30;
    }
    y += 8;
  }
}

export { box, cyl, mats };
