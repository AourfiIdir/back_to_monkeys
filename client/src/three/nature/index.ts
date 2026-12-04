/**
 * Nature & Grandes Découvertes: 3D models, all procedural (an expedition: forest of the island
 * with the dodo, observation station with the natural hybrids, ocean with the Bermuda creature).
 *
 * Local frame: origin = the prop's map point (bottom-centre of the footprint; wall props: the
 * wall face), +z = south/front, 1 unit = 1 tile. Animations are time-based (approach / clock).
 * Tall things (tree crowns) fade while the visitor stands just north of them, so the elevated
 * camera never loses sight of the player.
 */
import * as THREE from 'three';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { SANS, SERIF, box, canvasTexture, cyl, fit, panel, wrapLines, type Builder } from '../props';
import { ZONE_ACCENT, approach, clock, glowMat, idle, listen, liveScreen, plaque, sphere, viewer } from '../tech/common';

// ---------------------------------------------------------------- materials
let M: ReturnType<typeof makeMaterials> | null = null;
function makeMaterials() {
  const std = (color: number, roughness: number, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    bark: std(0x6b4d36, 0.9),
    barkD: std(0x4f3726, 0.9),
    leaf: std(0x3f7f3e, 0.85, 0, { flatShading: true }),
    leafL: std(0x5d9a45, 0.85, 0, { flatShading: true }),
    leafD: std(0x2e5f34, 0.85, 0, { flatShading: true }),
    rock: std(0x8a8678, 0.95, 0, { flatShading: true }),
    mud: std(0x5a4330, 0.95),
    mudD: std(0x3b2b1e, 0.95),
    wood: std(0xa57a4f, 0.75),
    woodD: std(0x6e4f33, 0.8),
    canvas: std(0xd9c79c, 0.9),
    paper: std(0xf3ead6, 0.85),
    water: new THREE.MeshPhysicalMaterial({ color: 0x3f7f8f, roughness: 0.1, clearcoat: 0.3, envMapIntensity: 0.6 }),
    dodo: std(0x8c8f8e, 0.85),
    dodoD: std(0x6d706f, 0.85),
    beak: std(0xc9c27a, 0.5),
    beakTip: std(0x8a7a3a, 0.5),
    feet: std(0xd8b04a, 0.6),
    eye: std(0x1a1410, 0.3),
    white: std(0xf2efe6, 0.8),
    metal: std(0x5b6670, 0.45, 0.6),
    metalL: std(0xb9c3c8, 0.45, 0.6),
    panelDark: std(0x1d2a33, 0.5, 0.2),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 0.3, envMapIntensity: 0.8, side: THREE.DoubleSide, depthWrite: false }),
  };
}
const mats = () => (M ??= makeMaterials());

const accentOf = (p: PlacedProp): string => ZONE_ACCENT[String(p.props.accent ?? '')] ?? '#4d9a4f';

/**
 * Fades `mats` (own transparent copies) while the visitor stands within `w` tiles east-west and
 * up to `d` tiles north of (px, pz), the spot where the camera would see the object in front.
 */
function fader(px: number, pz: number, w: number, d: number, list: THREE.Material[], low = 0.25): (t: number) => void {
  for (const m of list) {
    m.transparent = true;
    m.userData.keep = true;
  }
  const tick = clock();
  let a = 1;
  return (t) => {
    const dz = pz - viewer.z;
    const hidden = Math.abs(viewer.x - px) < w && dz > -0.2 && dz < d;
    a = approach(a, hidden ? low : 1, 7, tick(t));
    for (const m of list) {
      m.opacity = a;
      m.depthWrite = a > 0.98;
    }
  };
}

/** Painted sign (canvas) with a title and a few lines. */
function signTexture(title: string, lines: string[], accent: string, w = 640, h = 400): THREE.CanvasTexture {
  return canvasTexture(w, h, (x, cw, ch) => {
    x.fillStyle = '#f4ecd8';
    x.fillRect(0, 0, cw, ch);
    x.fillStyle = accent;
    x.fillRect(0, 0, cw, 16);
    x.fillStyle = '#2a2a24';
    x.font = `700 ${fit(x, title, cw - 50, 40, SERIF, '700')}px ${SERIF}`;
    x.fillText(title, 24, 70);
    x.font = `400 24px ${SANS}`;
    x.fillStyle = '#3b3b33';
    let y = 116;
    for (const l of lines)
      for (const row of wrapLines(x, l, cw - 50)) {
        if (y > ch - 16) return;
        x.fillText(row, 24, y);
        y += 32;
      }
  });
}

// ---------------------------------------------------------------- forest
function crown(variant: number, list: THREE.Material[]): THREE.Group {
  const m = mats();
  const g = new THREE.Group();
  const own = (src: THREE.Material) => {
    const c = src.clone();
    list.push(c);
    return c;
  };
  const leaf = own(m.leaf);
  const leafL = own(m.leafL);
  const leafD = own(m.leafD);
  if (variant === 1) {
    // palm: fronds around the top
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.3, 4), i % 2 ? leaf : leafL);
      frond.position.set(Math.cos(a) * 0.5, 2.55, Math.sin(a) * 0.5);
      frond.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25);
      frond.scale.set(1, 1, 0.25);
      g.add(frond);
    }
  } else {
    const blobs: [number, number, number, number][] =
      variant === 2
        ? [[0, 2.0, 0, 0.75], [0.5, 1.8, 0.15, 0.5], [-0.5, 1.85, -0.1, 0.55]]
        : [[0, 2.2, 0, 0.8], [0.55, 1.95, 0.1, 0.6], [-0.55, 2.0, -0.1, 0.62], [0.1, 2.65, -0.05, 0.55]];
    blobs.forEach(([x, y, z, r], i) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), [leaf, leafL, leafD][i % 3]);
      b.position.set(x, y, z);
      g.add(b);
    });
  }
  return g;
}

const tree: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const v = Number(p.props.variant ?? 0) % 3;
  const zc = -0.22;
  const list: THREE.Material[] = [];
  if (v === 1) {
    for (let i = 0; i < 5; i++) {
      const seg = cyl(0.09 - i * 0.008, 0.1 - i * 0.008, 0.52, m.bark, Math.sin(i * 0.5) * 0.12, i * 0.5, zc, 8);
      seg.rotation.z = 0.08;
      g.add(seg);
    }
  } else {
    g.add(cyl(0.12, 0.18, 1.7, v === 2 ? m.barkD : m.bark, 0, 0, zc, 9));
    for (const s of [-1, 1]) {
      const root = cyl(0.03, 0.08, 0.4, m.barkD, s * 0.16, 0, zc + 0.05, 6);
      root.rotation.z = s * 0.7;
      g.add(root);
    }
  }
  const c = crown(v, list);
  c.position.z = zc;
  c.rotation.y = (p.x * 7 + p.y) % 6;
  g.add(c);
  // ferns at the foot
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 5), m.leafL);
    f.position.set(Math.cos(i * 2.1) * 0.3, 0.16, zc + Math.sin(i * 2.1) * 0.25);
    g.add(f);
  }
  const fade = fader(p.x / 32, p.y / 32, 1.4, 2.6, list, 0.22);
  g.userData.animate = (t: number) => fade(t);
  return g;
};

/** A dodo, facing +z: grey round body, hooked beak, curly white tail, tiny wings, yellow feet. */
function dodoModel(chick = false): { group: THREE.Group; head: THREE.Group } {
  const m = mats();
  const g = new THREE.Group();
  const body = chick ? m.dodoD : m.dodo;
  g.add(sphere(0.3, body, 0, 0.42, 0, 1, 0.95, 1.1));
  g.add(sphere(0.16, m.white, 0, 0.52, -0.33, 1, 1, 1));
  for (const s of [-1, 1]) {
    g.add(sphere(0.1, m.dodoD, s * 0.28, 0.46, 0, 0.5, 1, 1.2));
    g.add(cyl(0.025, 0.03, 0.18, m.feet, s * 0.12, 0, 0.02, 6));
    g.add(box(0.1, 0.02, 0.14, m.feet, s * 0.12, 0, 0.06));
  }
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.22);
  head.add(sphere(0.16, body, 0, 0.12, 0.02, 1, 1, 1));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 10), m.beak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.08, 0.26);
  head.add(beak);
  head.add(sphere(0.055, m.beakTip, 0, 0.05, 0.38, 1, 0.9, 1.2));
  for (const s of [-1, 1]) head.add(sphere(0.025, m.eye, s * 0.12, 0.16, 0.1));
  g.add(head);
  if (chick) g.scale.setScalar(0.5);
  return { group: g, head };
}

const dodoEnclosure: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const W = 5.5;
  const D = 2.5;
  const zc = -D / 2;
  // low wooden fence (posts + one rail), open on nothing: visitors look over it
  const rails: [number, number, number, number][] = [
    [0, -D, W, 0.06],
    [0, 0, W, 0.06],
    [-W / 2, zc, 0.06, D],
    [W / 2, zc, 0.06, D],
  ];
  for (const [x, z, w, d] of rails) g.add(box(w, 0.05, d, m.woodD, x, 0.42, z));
  for (let i = 0; i <= 10; i++) {
    const x = -W / 2 + (i * W) / 10;
    g.add(box(0.07, 0.5, 0.07, m.woodD, x, 0, 0));
    g.add(box(0.07, 0.5, 0.07, m.woodD, x, 0, -D));
  }
  for (let i = 1; i < 4; i++)
    for (const s of [-1, 1]) g.add(box(0.07, 0.5, 0.07, m.woodD, (s * W) / 2, 0, -(i * D) / 4));
  // stream across the back, with stones
  const stream = cyl(1, 1, 0.02, m.water, -0.6, 0.01, zc - 0.55, 32);
  stream.scale.set(2.3, 1, 0.32);
  g.add(stream);
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08 + (i % 3) * 0.03), m.rock);
    r.position.set(-2.6 + i * 0.66, 0.04, zc - 0.55 + Math.sin(i * 1.7) * 0.32);
    g.add(r);
  }
  // tambalacoque tree (east part) + fallen fruit
  g.add(cyl(0.1, 0.15, 1.1, m.barkD, 2.0, 0, zc - 0.3, 8));
  const tl: THREE.Material[] = [];
  const tc = crown(2, tl);
  tc.scale.setScalar(0.65);
  tc.position.set(2.0, 0.15, zc - 0.3);
  g.add(tc);
  for (let i = 0; i < 6; i++) g.add(sphere(0.05, m.beakTip, 1.6 + (i % 3) * 0.3, 0.04, zc + (i > 2 ? 0.1 : -0.2)));
  // nest
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 20), m.mud);
  nest.rotation.x = Math.PI / 2;
  nest.position.set(-1.6, 0.06, zc + 0.3);
  g.add(nest);
  g.add(sphere(0.07, m.white, -1.6, 0.08, zc + 0.3, 1, 1.25, 1));
  // two adults and a chick
  const a = dodoModel();
  a.group.position.set(-0.4, 0, zc + 0.35);
  a.group.rotation.y = 0.5;
  const b = dodoModel();
  b.group.position.set(1.0, 0, zc + 0.1);
  b.group.rotation.y = -0.6;
  const c = dodoModel(true);
  c.group.position.set(-1.1, 0, zc + 0.55);
  g.add(a.group, b.group, c.group);
  g.add(plaque(p, 0, 0.12, 0.6));
  let active = 0;
  listen(p, (e) => {
    if (e.type === 'action') active = 6;
  });
  const tick = clock();
  const fade = fader(p.x / 32 + 2.0, p.y / 32 + zc - 0.3, 1.1, 2.0, tl, 0.3);
  g.userData.animate = (t: number) => {
    const dt = tick(t);
    const ti = idle(t);
    active = Math.max(0, active - dt);
    // pecking at the fallen fruit, or (activity solved / "Observer") looking up and calling
    const peck = (ph: number) => Math.max(0, Math.sin(ti * 1.6 + ph)) ** 6;
    a.head.rotation.x = active > 0 ? -0.5 + Math.sin(ti * 6) * 0.15 : peck(0) * 0.9;
    b.head.rotation.x = active > 0 ? -0.4 + Math.sin(ti * 6 + 1) * 0.15 : peck(2) * 0.9;
    c.head.rotation.x = peck(4) * 0.7;
    const hop = active > 0 ? Math.abs(Math.sin(ti * 5)) * 0.08 : 0;
    a.group.position.y = hop;
    c.group.position.x = -1.1 + Math.sin(ti * 0.5) * 0.25;
    c.group.rotation.y = Math.cos(ti * 0.5) > 0 ? 1.2 : -1.2;
    fade(t);
  };
  return g;
};

const tracks: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const slab = cyl(1, 1, 0.03, m.mud, 0, 0, -0.25, 28);
  slab.scale.set(1.2, 1, 0.55);
  slab.receiveShadow = true;
  g.add(slab);
  // five three-toed prints walking north-west
  for (let i = 0; i < 5; i++) {
    const pr = new THREE.Group();
    for (const a of [-0.45, 0, 0.45]) {
      const toe = box(0.035, 0.012, 0.2, m.mudD, 0, 0, -0.08);
      toe.rotation.y = a;
      pr.add(toe);
    }
    pr.add(box(0.03, 0.012, 0.08, m.mudD, 0, 0, 0.05));
    pr.position.set(0.8 - i * 0.4, 0.03, -0.1 - (i % 2) * 0.22);
    pr.rotation.y = 0.6;
    g.add(pr);
  }
  void p;
  return g;
};

/** Field display case on a wooden stand, with a small glass box (feathers or seeds inside). */
function fieldCase(p: PlacedProp, fill: (g: THREE.Group, y: number) => void): THREE.Group {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.3;
  g.add(box(0.7, 0.72, 0.5, m.wood, 0, 0, zc, 0.03));
  g.add(box(0.74, 0.04, 0.54, m.woodD, 0, 0.72, zc, 0.01));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.44), m.glass);
  glass.position.set(0, 0.93, zc);
  glass.castShadow = false;
  g.add(glass);
  g.add(box(0.6, 0.02, 0.42, m.paper, 0, 0.76, zc));
  const inner = new THREE.Group();
  inner.position.set(0, 0, zc);
  fill(inner, 0.78);
  g.add(inner);
  g.add(plaque(p, 0, 0.1, 0.55));
  return g;
}

const feather: Builder = (p) =>
  fieldCase(p, (g, y) => {
    const m = mats();
    for (let i = 0; i < 4; i++) {
      const f = sphere(0.12, i === 3 ? m.white : m.dodo, -0.18 + i * 0.12, y + 0.02, Math.sin(i) * 0.06, 0.25, 0.08, 1);
      f.rotation.y = 0.4 * i - 0.6;
      g.add(f);
    }
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16, Math.PI * 1.5), m.white);
    curl.position.set(0.22, y + 0.06, 0.06);
    g.add(curl);
  });

const seeds: Builder = (p) =>
  fieldCase(p, (g, y) => {
    const m = mats();
    for (let i = 0; i < 7; i++) g.add(sphere(0.045, i % 2 ? m.beakTip : m.woodD, -0.2 + (i % 4) * 0.13, y + 0.04, -0.08 + Math.floor(i / 4) * 0.15, 1, 0.8, 1.3));
  });

const camp: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.55;
  // folding table
  g.add(box(2.2, 0.05, 0.9, m.wood, 0, 0.72, zc, 0.02));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.05, 0.72, 0.05, m.woodD, sx * 1.0, 0, zc + sz * 0.38));
  // notebooks, map, binoculars, lantern
  g.add(box(0.36, 0.04, 0.26, m.canvas, -0.7, 0.77, zc + 0.1, 0.01));
  g.add(box(0.32, 0.03, 0.24, m.paper, -0.66, 0.81, zc + 0.06, 0.01));
  const map = panel(0.8, 0.55, signTexture("Carte de l'îlot", ['Ruisseau · tambalacoques · nids'], '#4d9a4f', 512, 352), 0, { roughness: 0.9 });
  map.rotation.x = -Math.PI / 2;
  map.position.set(0.15, 0.752, zc);
  g.add(map);
  for (const s of [-1, 1]) {
    const bin = cyl(0.04, 0.045, 0.16, m.panelDark, 0.8 + s * 0.05, 0.77, zc + 0.15, 10);
    bin.rotation.x = Math.PI / 2;
    bin.position.y = 0.8;
    g.add(bin);
  }
  g.add(cyl(0.06, 0.07, 0.12, m.metal, 0.9, 0.77, zc - 0.25, 10));
  g.add(sphere(0.05, glowMat(0xffd59a, 0.9, 0x5a4020), 0.9, 0.95, zc - 0.25));
  // small tent behind
  const tent = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 4), m.canvas);
  tent.rotation.y = Math.PI / 4;
  tent.position.set(-0.5, 0.55, zc - 0.95);
  tent.castShadow = true;
  g.add(tent);
  g.add(plaque(p, 0.6, 0.1, 0.6));
  return g;
};

/** Wooden information board with the exhibit's name and its items. */
const woodBoard: Builder = (p: PlacedProp) => {
  const m = mats();
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const g = new THREE.Group();
  const tex = signTexture(ex?.name ?? p.title ?? '', (ex?.items ?? []).map((i) => `• ${i.name}`), accentOf(p));
  for (const s of [-1, 1]) g.add(box(0.08, 1.7, 0.08, m.woodD, s * 0.85, 0, -0.2));
  g.add(box(1.86, 1.06, 0.06, m.wood, 0, 0.55, -0.2, 0.02));
  const face = panel(1.7, 0.94, tex, 0, { roughness: 0.85 });
  face.position.set(0, 0.55 + 0.53, -0.165);
  g.add(face);
  g.add(box(2.0, 0.08, 0.2, m.woodD, 0, 1.62, -0.2, 0.02));
  return g;
};

// ---------------------------------------------------------------- station
const SPECIES = ['pizzly', 'narluga', 'coyloup', 'morpho'];

/** Tiny model of a hybrid (about 0.5 tile), centred on the origin, standing on y = 0. */
function hybridModel(kind: string): { group: THREE.Group; wings?: THREE.Mesh[] } {
  const g = new THREE.Group();
  const std = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  if (kind === 'pizzly') {
    const fur = std(0xd9c3a0);
    const furD = std(0x9c7a55);
    g.add(sphere(0.2, fur, 0, 0.2, 0, 1.2, 0.9, 1));
    g.add(sphere(0.12, furD, 0, 0.3, -0.05, 1, 0.6, 1)); // shoulder hump
    g.add(sphere(0.11, fur, 0, 0.26, 0.24, 1, 0.9, 1.1));
    for (const s of [-1, 1]) g.add(sphere(0.035, furD, s * 0.07, 0.36, 0.22));
    g.add(sphere(0.03, std(0x1a1410), 0, 0.25, 0.35));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.045, 0.05, 0.12, fur, sx * 0.12, 0, sz * 0.1, 8));
  } else if (kind === 'narluga') {
    const skin = std(0xb9c2c6);
    g.add(sphere(0.12, skin, 0, 0.22, 0, 1, 0.9, 2.6));
    g.add(sphere(0.1, skin, 0, 0.24, 0.27, 1.1, 1, 1));
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 3), skin);
    tail.rotation.set(-Math.PI / 2, 0, 0);
    tail.scale.set(1.6, 1, 0.3);
    tail.position.set(0, 0.22, -0.36);
    g.add(tail);
    for (const s of [-1, 1]) {
      const fin = sphere(0.05, skin, s * 0.13, 0.17, 0.1, 1.6, 0.3, 0.8);
      g.add(fin);
    }
  } else if (kind === 'coyloup') {
    const fur = std(0x9c8a72);
    const furD = std(0x6b5a48);
    g.add(sphere(0.13, fur, 0, 0.26, 0, 1, 0.9, 1.8));
    g.add(sphere(0.09, fur, 0, 0.36, 0.25, 1, 1, 1.1));
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), furD);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.34, 0.37);
    g.add(snout);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), furD);
      ear.position.set(s * 0.05, 0.46, 0.23);
      g.add(ear);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cyl(0.025, 0.03, 0.18, furD, sx * 0.07, 0, sz * 0.15, 6));
    const tail = cyl(0.03, 0.05, 0.22, furD, 0, 0.2, -0.26, 6);
    tail.rotation.x = -0.9;
    g.add(tail);
  } else {
    // morpho: metallic blue wings that flap
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x2f7fe0, roughness: 0.25, metalness: 0.5, emissive: 0x0a2a6a, emissiveIntensity: 0.6, side: THREE.DoubleSide });
    wingMat.userData.keep = true;
    g.add(cyl(0.015, 0.015, 0.16, std(0x1a1a22), 0, 0.3, 0, 6));
    const wings: THREE.Mesh[] = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.14, 16), wingMat);
      w.geometry.translate(s * 0.13, 0, 0);
      w.position.set(0, 0.38, 0);
      w.rotation.x = -Math.PI / 2;
      g.add(w);
      wings.push(w);
    }
    return { group: g, wings };
  }
  return { group: g };
}

const tank: Builder = (p: PlacedProp) => {
  const m = mats();
  const kind = String(p.props.item ?? 'pizzly');
  const g = new THREE.Group();
  const zc = -0.38;
  g.add(cyl(0.4, 0.44, 0.5, m.metal, 0, 0, zc, 24));
  g.add(cyl(0.36, 0.36, 0.02, glowMat(0x9fe8c8, 0.4, 0x203028), 0, 0.5, zc, 24));
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.8, 24, 1, true), m.glass);
  glass.position.set(0, 0.92, zc);
  glass.castShadow = false;
  g.add(glass);
  g.add(cyl(0.38, 0.38, 0.05, m.metalL, 0, 1.32, zc, 24));
  if (kind === 'narluga') {
    const water = new THREE.MeshStandardMaterial({ color: 0x5fb7d8, transparent: true, opacity: 0.25, roughness: 0.2 });
    const wm = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.76, 24), water);
    wm.position.set(0, 0.9, zc);
    g.add(wm);
  }
  const model = hybridModel(kind);
  model.group.position.set(0, 0.54, zc);
  model.group.scale.setScalar(1.15);
  g.add(model.group);
  g.add(plaque(p, 0, 0.1, 0.55));
  let selected = false;
  listen(p, (e) => {
    if (e.type === 'select') selected = e.item === kind;
    if (e.type === 'close') selected = false;
  });
  const phase = SPECIES.indexOf(kind) * 1.7;
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    model.group.rotation.y = ti * (selected ? 0.8 : 0.25) + phase;
    if (kind === 'narluga') model.group.position.y = 0.6 + Math.sin(ti * 1.2) * 0.04;
    if (model.wings) {
      const a = Math.sin(ti * (selected ? 9 : 4)) * 0.6;
      model.wings[0].rotation.y = a;
      model.wings[1].rotation.y = -a;
      model.group.position.y = 0.6 + Math.sin(ti * 1.5) * 0.05;
    }
  };
  return g;
};

/** Compatibility map: a wall screen linking species that can cross (animated pulses). */
const compatScreen: Builder = () => {
  const g = new THREE.Group();
  const nodes: [string, number, number][] = [
    ['Ours brun', 0.12, 0.3], ['Ours polaire', 0.12, 0.7],
    ['Narval', 0.38, 0.3], ['Béluga', 0.38, 0.7],
    ['Coyote', 0.62, 0.3], ['Loup', 0.62, 0.7],
    ['Morpho A', 0.86, 0.3], ['Morpho B', 0.86, 0.7],
  ];
  const links: [number, number, string][] = [[0, 1, 'pizzly'], [2, 3, 'narluga'], [4, 5, 'coyloup'], [6, 7, 'morpho azur']];
  const screen = liveScreen(3.4, 1.5, [900, 400], (x, w, h, t) => {
    x.fillStyle = '#10241c';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#c9e6a8';
    x.font = `800 26px ${SANS}`;
    x.fillText('CARTE DES COMPATIBILITÉS · HYBRIDES NATURELS', 24, 36);
    for (const [a, b, name] of links) {
      const [, ax, ay] = nodes[a];
      const [, bx, by] = nodes[b];
      x.strokeStyle = '#4d9a4f';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(ax * w, ay * h);
      x.lineTo(bx * w, by * h);
      x.stroke();
      const u = (t * 0.4 + a * 0.13) % 1;
      x.fillStyle = '#e6ff8a';
      x.beginPath();
      x.arc(ax * w + (bx - ax) * w * u, ay * h + (by - ay) * h * u, 6, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#f2d27a';
      x.font = `700 20px ${SANS}`;
      x.fillText(name, ax * w + 14, (ay + by) * 0.5 * h + 6);
    }
    for (const [name, nx, ny] of nodes) {
      x.fillStyle = '#1e3b2c';
      x.beginPath();
      x.arc(nx * w, ny * h, 18, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = '#9fd38a';
      x.lineWidth = 3;
      x.stroke();
      x.fillStyle = '#e8f3e0';
      x.font = `600 18px ${SANS}`;
      x.textAlign = 'center';
      x.fillText(name, nx * w, ny * h + (ny < 0.5 ? -26 : 40));
      x.textAlign = 'start';
    }
  }, 0.9);
  const frame = box(3.56, 1.66, 0.08, mats().woodD, 0, 0.82, 0.04, 0.02);
  g.add(frame);
  screen.mesh.position.set(0, 0.82 + 0.83, 0.09);
  g.add(screen.mesh);
  g.userData.animate = (t: number) => screen.update(t);
  return g;
};

const idlab: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.5;
  g.add(box(2.4, 0.06, 0.9, m.wood, 0, 0.74, zc, 0.02));
  g.add(box(0.7, 0.74, 0.8, m.woodD, -0.8, 0, zc, 0.02));
  for (const s of [-1, 1]) g.add(box(0.05, 0.74, 0.05, m.metal, 1.1, 0, zc + s * 0.38));
  // microscope
  g.add(box(0.26, 0.04, 0.3, m.metal, -0.55, 0.8, zc));
  g.add(cyl(0.03, 0.03, 0.38, m.metalL, -0.55, 0.84, zc - 0.1, 8));
  const tubeM = cyl(0.04, 0.05, 0.24, m.panelDark, -0.55, 1.08, zc - 0.02, 10);
  tubeM.rotation.x = 0.5;
  g.add(tubeM);
  g.add(cyl(0.08, 0.08, 0.02, m.metalL, -0.55, 0.92, zc + 0.02, 16));
  // terminal with a turning DNA helix
  const screen = liveScreen(0.9, 0.56, [384, 240], (x, w, h, t) => {
    x.fillStyle = '#0e1d18';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#c9e6a8';
    x.font = `700 16px ${SANS}`;
    x.fillText('IDENTIFICATION · ADN', 12, 22);
    for (let i = 0; i < 16; i++) {
      const y = 38 + i * 12;
      const a = t * 2 + i * 0.5;
      const x1 = w / 2 + Math.sin(a) * 60;
      const x2 = w / 2 - Math.sin(a) * 60;
      x.strokeStyle = 'rgba(160, 220, 140, 0.5)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(x1, y);
      x.lineTo(x2, y);
      x.stroke();
      x.fillStyle = i % 2 ? '#e6ff8a' : '#7fd0ff';
      x.fillRect(x1 - 4, y - 4, 8, 8);
      x.fillStyle = i % 2 ? '#7fd0ff' : '#e6ff8a';
      x.fillRect(x2 - 4, y - 4, 8, 8);
    }
  });
  const mon = new THREE.Group();
  mon.add(box(0.98, 0.64, 0.05, m.panelDark, 0, 0.98, zc - 0.25, 0.02));
  screen.mesh.position.set(0, 1.3, zc - 0.22);
  mon.add(screen.mesh);
  mon.add(box(0.06, 0.2, 0.06, m.metal, 0, 0.78, zc - 0.27));
  mon.position.x = 0.45;
  g.add(mon);
  g.add(plaque(p, -0.1, 0.1, 0.6));
  g.userData.animate = (t: number) => screen.update(t);
  return g;
};

const ethics: Builder = (p: PlacedProp) => {
  const m = mats();
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const g = new THREE.Group();
  const colors = ['#c9a46a', '#8a4a4a', '#4d9a4f'];
  (ex?.items ?? []).slice(0, 3).forEach((it, i) => {
    const x = (i - 1) * 1.05;
    const tex = signTexture(it.name, [it.text], colors[i], 420, 520);
    g.add(box(0.06, 1.6, 0.06, m.woodD, x - 0.47, 0, -0.2));
    g.add(box(0.06, 1.6, 0.06, m.woodD, x + 0.47, 0, -0.2));
    const face = panel(0.92, 1.12, tex, 0, { roughness: 0.85 });
    face.position.set(x, 0.42 + 0.56, -0.16);
    g.add(box(0.98, 1.18, 0.05, m.wood, x, 0.39, -0.2, 0.02));
    g.add(face);
  });
  return g;
};

// ---------------------------------------------------------------- ocean
/** The big window: deep water, slow light rays, and the creature's silhouette passing by. */
const oceanWindow: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const W = 8.2;
  const H = 2.0;
  let pass = 0; // seconds since the last passage started
  let forced = false;
  listen(p, (e) => {
    if (e.type === 'action') forced = true;
  });
  const PERIOD = 45;
  const DURATION = 22;
  const screen = liveScreen(W, H, [1024, 250], (x, w, h, t) => {
    const grd = x.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#1d5a7a');
    grd.addColorStop(1, '#04121e');
    x.fillStyle = grd;
    x.fillRect(0, 0, w, h);
    // light rays
    for (let i = 0; i < 6; i++) {
      const rx = ((i * 190 + t * 8) % (w + 200)) - 100;
      x.fillStyle = 'rgba(160, 220, 255, 0.06)';
      x.beginPath();
      x.moveTo(rx, 0);
      x.lineTo(rx + 60, 0);
      x.lineTo(rx + 160, h);
      x.lineTo(rx + 40, h);
      x.fill();
    }
    // the creature: a long dark body with slow arms, crossing left to right
    const u = pass / DURATION;
    if (u >= 0 && u <= 1) {
      const cx = -300 + u * (w + 600);
      const cy = h * 0.58 + Math.sin(t * 0.4) * 10;
      x.fillStyle = 'rgba(3, 10, 16, 0.85)';
      x.beginPath();
      x.ellipse(cx, cy, 190, 34, 0, 0, Math.PI * 2);
      x.fill();
      x.beginPath();
      x.ellipse(cx + 170, cy - 4, 46, 28, 0, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = 'rgba(3, 10, 16, 0.8)';
      x.lineWidth = 9;
      for (let k = 0; k < 6; k++) {
        x.beginPath();
        x.moveTo(cx - 150, cy + (k - 2.5) * 6);
        const wv = Math.sin(t * 1.2 + k) * 24;
        x.quadraticCurveTo(cx - 260, cy + (k - 2.5) * 16 + wv, cx - 360 - k * 8, cy + (k - 2.5) * 22 - wv);
        x.stroke();
      }
      // faint bioluminescent dots along the body
      x.fillStyle = 'rgba(140, 240, 255, 0.55)';
      for (let k = 0; k < 9; k++) x.fillRect(cx - 160 + k * 38, cy - 4 + Math.sin(k) * 8, 4, 4);
    }
    // a few fish
    x.fillStyle = 'rgba(200, 240, 255, 0.5)';
    for (let i = 0; i < 8; i++) {
      const fx = (i * 137 + t * (20 + i * 3)) % (w + 40) - 20;
      const fy = 30 + ((i * 53) % (h - 60));
      x.beginPath();
      x.ellipse(fx, fy, 7, 3, 0, 0, Math.PI * 2);
      x.fill();
    }
  }, 0.7);
  const y0 = 0.25;
  g.add(box(W + 0.4, H + 0.4, 0.14, m.panelDark, 0, y0 - 0.2, 0.07, 0.04));
  screen.mesh.position.set(0, y0 + H / 2, 0.15);
  g.add(screen.mesh);
  for (let i = 1; i < 4; i++) g.add(box(0.06, H, 0.04, m.metal, -W / 2 + (i * W) / 4, y0, 0.17));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m.glass);
  glass.position.set(0, y0 + H / 2, 0.19);
  g.add(glass);
  const tick = clock();
  let since = PERIOD - 6; // first pass soon after arriving
  g.userData.animate = (t: number) => {
    const dt = tick(t);
    since += dt;
    if (forced && (pass < 0 || pass > DURATION)) {
      forced = false;
      since = 0;
    }
    if (since >= PERIOD) since = 0;
    pass = since <= DURATION ? since : -1;
    screen.update(t);
  };
  return g;
};

const sonar: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.55;
  g.add(box(2.6, 0.9, 1.0, m.panelDark, 0, 0, zc, 0.04));
  const blips: [string, number, number][] = [['A', 0.3, -0.5], ['B', 0.62, 0.9], ['C', 0.8, 2.3], ['D', 0.45, 3.6]];
  const screen = liveScreen(1.0, 1.0, [320, 320], (x, w, h, t) => {
    x.fillStyle = '#031a14';
    x.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;
    x.strokeStyle = 'rgba(80, 220, 160, 0.35)';
    x.lineWidth = 1.5;
    for (let r = 40; r < w / 2; r += 40) {
      x.beginPath();
      x.arc(cx, cy, r, 0, Math.PI * 2);
      x.stroke();
    }
    const a = (t * 1.2) % (Math.PI * 2);
    x.strokeStyle = 'rgba(120, 255, 190, 0.9)';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(cx + Math.cos(a) * (w / 2 - 6), cy + Math.sin(a) * (h / 2 - 6));
    x.stroke();
    for (const [name, r, ang] of blips) {
      const d = (a - ang + Math.PI * 4) % (Math.PI * 2);
      const glow = Math.max(0.15, 1 - d / 3);
      const bx = cx + Math.cos(ang) * r * (w / 2 - 10);
      const by = cy + Math.sin(ang) * r * (h / 2 - 10);
      x.fillStyle = `rgba(160, 255, 200, ${glow})`;
      x.beginPath();
      x.arc(bx, by, name === 'B' ? 9 : 5, 0, Math.PI * 2);
      x.fill();
      x.font = `700 16px ${SANS}`;
      x.fillText(name, bx + 10, by - 8);
    }
  });
  const scr = new THREE.Group();
  scr.position.set(-0.55, 0.9, zc - 0.05);
  scr.rotation.x = -0.9;
  // backplate disc (lying in the screen's plane, behind it), then the screen just in front
  const plate = cyl(0.56, 0.56, 0.04, m.metal, 0, 0, -0.03, 32);
  plate.rotation.x = Math.PI / 2;
  plate.position.set(0, 0, -0.03);
  scr.add(plate);
  screen.mesh.position.set(0, 0, 0.01);
  scr.add(screen.mesh);
  g.add(scr);
  // keyboard + gauges
  g.add(box(0.8, 0.04, 0.3, m.metal, 0.6, 0.9, zc + 0.25, 0.01));
  for (let i = 0; i < 3; i++) g.add(cyl(0.08, 0.08, 0.02, glowMat([0x7fd0ff, 0x9fe8c8, 0xf2d27a][i], 0.5, 0x102030), 0.35 + i * 0.25, 0.9, zc - 0.25, 16));
  g.add(plaque(p, 0.9, 0.1, 0.6));
  g.userData.animate = (t: number) => screen.update(t);
  return g;
};

const hydro: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.45;
  g.add(box(1.5, 0.76, 0.8, m.woodD, 0, 0, zc, 0.03));
  // headphones
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 20, Math.PI), m.panelDark);
  band.position.set(-0.35, 0.86, zc + 0.1);
  g.add(band);
  for (const s of [-1, 1]) g.add(cyl(0.06, 0.06, 0.05, m.panelDark, -0.35 + s * 0.13, 0.8, zc + 0.1, 16).rotateZ(Math.PI / 2));
  let item = 'humpback';
  listen(p, (e) => {
    if (e.type === 'select' && e.item) item = e.item;
  });
  const screen = liveScreen(0.8, 0.45, [320, 180], (x, w, h, t) => {
    x.fillStyle = '#071c2c';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#7fe0ff';
    x.lineWidth = 2;
    x.beginPath();
    for (let i = 0; i <= w; i += 3) {
      const u = i + t * 90;
      const v = item === 'creature' ? Math.sin(u * 0.02) * 0.7 : item === 'bloop' ? Math.sin(u * 0.05) * Math.exp(-(((u % 600) - 150) ** 2) / 8000) : Math.sin(u * 0.12) * Math.sin(u * 0.015);
      const y = h / 2 + v * h * 0.35;
      if (i === 0) x.moveTo(i, y);
      else x.lineTo(i, y);
    }
    x.stroke();
  });
  const mon = new THREE.Group();
  mon.add(box(0.88, 0.53, 0.04, m.panelDark, 0, 0.8, zc - 0.2, 0.02));
  screen.mesh.position.set(0, 1.065, zc - 0.175);
  mon.add(screen.mesh);
  mon.position.x = 0.3;
  g.add(mon);
  g.add(plaque(p, -0.1, 0.1, 0.55));
  g.userData.animate = (t: number) => screen.update(t);
  return g;
};

const bmap: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.9;
  g.add(box(3.4, 0.08, 1.7, m.woodD, 0, 0.74, zc, 0.03));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.1, 0.74, 0.1, m.woodD, sx * 1.55, 0, zc + sz * 0.7));
  const tex = canvasTexture(1024, 512, (x, w, h) => {
    x.fillStyle = '#2a6a8a';
    x.fillRect(0, 0, w, h);
    // coasts: Florida (west), Bermuda (north-east), Puerto Rico (south-east)
    x.fillStyle = '#d9c79c';
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(150, 0);
    x.lineTo(190, 160);
    x.lineTo(170, 330);
    x.lineTo(110, 340);
    x.lineTo(80, 200);
    x.lineTo(0, 180);
    x.fill();
    x.fillRect(700, 470, 120, 24);
    x.beginPath();
    x.arc(840, 90, 12, 0, Math.PI * 2);
    x.fill();
    // the triangle
    x.strokeStyle = '#f2d27a';
    x.setLineDash([16, 12]);
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(190, 250);
    x.lineTo(840, 90);
    x.lineTo(760, 470);
    x.closePath();
    x.stroke();
    x.setLineDash([]);
    // reported incidents (grey) — spread like any busy sea; the 2043 creature (deep, centre)
    x.fillStyle = 'rgba(240, 240, 240, 0.8)';
    for (let i = 0; i < 40; i++) {
      const px = 120 + ((i * 197) % 860);
      const py = 40 + ((i * 113) % 440);
      x.beginPath();
      x.arc(px, py, 5, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#7fe0ff';
    x.beginPath();
    x.arc(560, 280, 14, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#ffffff';
    x.font = `700 26px ${SANS}`;
    x.fillText('Créature, 2043 · 1 800 m', 580, 270);
    x.font = `600 22px ${SANS}`;
    x.fillText('○ incidents signalés : pas plus qu’ailleurs', 40, h - 24);
    x.fillText('Floride', 30, 120);
    x.fillText('Bermudes', 770, 70);
    x.fillText('Porto Rico', 700, 460);
  });
  const top = panel(3.2, 1.5, tex, 0, { roughness: 0.8 });
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, 0.825, zc);
  g.add(top);
  g.add(plaque(p, 1.2, 0.12, 0.55));
  return g;
};

const archive: Builder = (p: PlacedProp) => {
  const m = mats();
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const g = new THREE.Group();
  const zc = -0.35;
  g.add(box(1.5, 1.0, 0.6, m.metal, 0, 0, zc, 0.03));
  for (let i = 0; i < 3; i++) g.add(box(1.4, 0.28, 0.02, m.metalL, 0, 0.06 + i * 0.31, zc + 0.3, 0.01));
  // open logbook on top
  const tex = canvasTexture(512, 320, (x, w, h) => {
    x.fillStyle = '#f3ead6';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#2a2a24';
    x.font = `700 22px ${SERIF}`;
    x.fillText(ex?.document?.title ?? '', 20, 34);
    x.font = `italic 16px ${SERIF}`;
    let y = 64;
    for (const para of ex?.document?.paragraphs ?? [])
      for (const row of wrapLines(x, para, w - 40)) {
        if (y > h - 10) return;
        x.fillText(row, 20, y);
        y += 20;
      }
  });
  const book = panel(0.8, 0.5, tex, 0.05, { roughness: 0.9 });
  book.rotation.x = -Math.PI / 2 + 0.25;
  book.position.set(0, 1.04, zc);
  g.add(box(0.84, 0.04, 0.54, m.woodD, 0, 1.0, zc, 0.01));
  g.add(book);
  g.add(plaque(p, 0.5, 0.1, 0.55));
  return g;
};

export const NATURE_MODELS: Record<string, Builder> = {
  nat_tree: tree,
  nat_dodo: dodoEnclosure,
  nat_tracks: tracks,
  nat_feather: feather,
  nat_seeds: seeds,
  nat_camp: camp,
  nat_board: woodBoard,
  nat_compat: compatScreen,
  nat_tank: tank,
  nat_idlab: idlab,
  nat_ethics: ethics,
  nat_window: oceanWindow,
  nat_sonar: sonar,
  nat_hydro: hydro,
  nat_bmap: bmap,
  nat_archive: archive,
};
