/**
 * Zone 4 — MemoTaste (a warm lab between a kitchen and a research centre): the
 * reconstruction machine (memory column → ingredient dispensers → cooking dome, the dish
 * appears with steam), the sensory helmet on its stand, the flavour library, the table of
 * reconstructed dishes under cloches, the recipe notebooks and the reconstruction screen.
 * The machine follows the exhibit panel ("Lancer la reconstruction", steps, chosen dish).
 */
import * as THREE from 'three';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { VISUALS } from '../../exhibits/visuals';
import { SANS, SERIF, canvasTexture, fit, wrapLines } from '../props';
import { makeCanvas } from '../textures';
import {
  approach,
  box,
  clock,
  cyl,
  glowMat,
  idle,
  lab,
  listen,
  liveScreen,
  mannequinBust,
  monitor,
  neuralHelmet,
  physical,
  plaque,
  sphere,
  tube,
} from './common';

/** Shared by the machine and the screen kiosk: the dish being reconstructed and the step. */
const recon = { item: 'cake', step: -1, at: 0 };

let W: ReturnType<typeof warmMaterials> | null = null;
function warmMaterials() {
  return {
    cream: physical(0xf1e4cc, 0.45, 0.4),
    copper: physical(0xc27a4a, 0.3, 0.5, { metalness: 0.85 }),
    walnut: physical(0x6e4a32, 0.55, 0.3),
    oak: physical(0xb98a5a, 0.6, 0.2),
    tile: physical(0xe9d8bd, 0.35, 0.6),
    plate: physical(0xfbf8f2, 0.25, 0.8),
    linen: physical(0xe8dcc6, 0.95, 0),
  };
}
function warm(): ReturnType<typeof warmMaterials> {
  W ??= warmMaterials();
  return W;
}

// ---------------------------------------------------------------- dishes
function plateDisc(r = 0.2): THREE.Mesh {
  return cyl(r, r * 0.85, 0.02, warm().plate, 0, 0, 0, 32);
}

function cake(): THREE.Group {
  const g = new THREE.Group();
  const sponge = physical(0xd8a25e, 0.7, 0.1);
  const jam = physical(0xa8323c, 0.4, 0.6);
  const icing = physical(0xfaf1e4, 0.35, 0.5);
  g.add(plateDisc(0.21));
  g.add(cyl(0.15, 0.15, 0.07, sponge, 0, 0.02, 0, 32));
  g.add(cyl(0.151, 0.151, 0.016, jam, 0, 0.09, 0, 32));
  g.add(cyl(0.15, 0.15, 0.06, sponge, 0, 0.106, 0, 32));
  g.add(cyl(0.155, 0.155, 0.02, icing, 0, 0.166, 0, 32));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(sphere(0.022, jam, Math.cos(a) * 0.09, 0.2, Math.sin(a) * 0.09));
  }
  return g;
}

function soup(): THREE.Group {
  const g = new THREE.Group();
  const bowlMat = physical(0x3f7f8c, 0.35, 0.7);
  const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.08, 0), new THREE.Vector2(0.15, 0.04), new THREE.Vector2(0.19, 0.12), new THREE.Vector2(0.18, 0.125)];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), bowlMat);
  bowl.material.side = THREE.DoubleSide;
  g.add(plateDisc(0.24));
  bowl.position.y = 0.02;
  g.add(bowl);
  const broth = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), physical(0xb2512c, 0.25, 0.9));
  broth.rotation.x = -Math.PI / 2;
  broth.position.y = 0.125;
  g.add(broth);
  const chick = physical(0xe2c07a, 0.6, 0.2);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const r = 0.04 + (i % 3) * 0.035;
    g.add(sphere(0.014, chick, Math.cos(a) * r, 0.128, Math.sin(a) * r));
  }
  const herb = physical(0x3f8a3a, 0.6, 0.1);
  for (let i = 0; i < 6; i++) g.add(box(0.025, 0.004, 0.012, herb, Math.cos(i) * 0.08, 0.13, Math.sin(i * 1.7) * 0.08));
  const lemon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 8, 0, Math.PI), physical(0xf2d24a, 0.4, 0.4));
  lemon.position.set(0.19, 0.035, 0.08);
  lemon.rotation.set(-Math.PI / 2, 0, 0.4);
  g.add(lemon);
  return g;
}

function harvest(): THREE.Group {
  const g = new THREE.Group();
  const crust = physical(0xc98a3f, 0.65, 0.2);
  const golden = physical(0xe0ad5c, 0.6, 0.2);
  g.add(box(0.5, 0.025, 0.34, warm().oak, 0, 0, 0, 0.01));
  const bread = sphere(0.17, crust, 0, 0.03, 0, 1, 0.28, 1);
  g.add(bread);
  for (let i = 0; i < 4; i++) {
    const cut = box(0.2, 0.01, 0.012, golden, 0, 0.074, (i - 1.5) * 0.06);
    cut.rotation.y = 0.5;
    g.add(cut);
  }
  // two ears of wheat
  const wheat = physical(0xd9b35e, 0.6, 0.1);
  for (const sz of [-1, 1]) {
    const ear = new THREE.Group();
    ear.add(cyl(0.004, 0.004, 0.22, wheat, 0, 0, 0, 6));
    for (let k = 0; k < 6; k++) ear.add(sphere(0.012, wheat, (k % 2 ? 1 : -1) * 0.008, 0.13 + k * 0.016, 0, 1, 1.6, 1));
    ear.rotation.z = Math.PI / 2 - 0.2;
    ear.position.set(0.24, 0.035, sz * 0.09);
    g.add(ear);
  }
  return g;
}

const DISHES: Record<string, () => THREE.Group> = { cake, soup, harvest };

// ---------------------------------------------------------------- steam
let steamTex: THREE.Texture | null = null;
function steamTexture(): THREE.Texture {
  if (steamTex) return steamTex;
  const [c, x] = makeCanvas(64, 64);
  const grad = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  steamTex = new THREE.CanvasTexture(c);
  return steamTex;
}

/** Wisps of steam rising from (0, 0, 0): call update(t, strength 0..1). */
function steam(n = 5): { group: THREE.Group; update: (t: number, k: number) => void } {
  const group = new THREE.Group();
  const puffs: THREE.Sprite[] = [];
  for (let i = 0; i < n; i++) {
    const mat = new THREE.SpriteMaterial({ map: steamTexture(), transparent: true, opacity: 0, depthWrite: false });
    mat.userData.keep = true;
    const s = new THREE.Sprite(mat);
    group.add(s);
    puffs.push(s);
  }
  return {
    group,
    update(t, k) {
      puffs.forEach((s, i) => {
        const ph = (idle(t) * 0.35 + i / n) % 1;
        s.position.set(Math.sin(ph * 6 + i) * 0.05, ph * 0.5, Math.cos(ph * 5 + i) * 0.03);
        const size = 0.1 + ph * 0.22;
        s.scale.set(size, size, 1);
        (s.material as THREE.SpriteMaterial).opacity = k * 0.45 * Math.sin(ph * Math.PI);
      });
      group.visible = k > 0.01;
    },
  };
}

// ---------------------------------------------------------------- machine
export function memoMachine(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const w = warm();
  const g = new THREE.Group();
  const ex = exhibitContent('mt-machine');
  const steps = ex?.steps ?? [];
  const zc = -0.62;
  const top = 0.8;
  // counter: cream tiles, walnut base, copper trim
  g.add(box(2.42, 0.1, 1.02, w.walnut, 0, 0, zc, 0.02));
  g.add(box(2.36, top - 0.14, 0.96, w.cream, 0, 0.1, zc, 0.03));
  g.add(box(2.46, 0.05, 1.06, w.tile, 0, top - 0.05, zc, 0.015));
  g.add(box(2.46, 0.02, 0.02, w.copper, 0, top - 0.06, zc + 0.53));
  // back panel in walnut
  g.add(box(2.42, 1.15, 0.08, w.walnut, 0, top, -1.17, 0.02));

  // 1. memory column (left): glass cylinder with floating memory particles
  const colX = -0.82;
  g.add(cyl(0.3, 0.3, 0.08, w.copper, colX, top, zc, 32));
  g.add(cyl(0.3, 0.3, 0.08, w.copper, colX, top + 1.0, zc, 32));
  const colGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.92, 32, 1, true), m.glass);
  colGlass.position.set(colX, top + 0.54, zc);
  g.add(colGlass);
  const memMat = glowMat(0xffb36b, 1.4, 0x3a2414);
  const N = 40;
  const mem = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), memMat, N);
  const seeds = Array.from({ length: N }, (_, i) => ({ a: i * 2.39996, r: 0.06 + ((i * 7) % 10) * 0.018, y: (i / N) * 0.8, s: 0.6 + ((i * 13) % 7) * 0.1 }));
  mem.position.set(colX, top + 0.12, zc);
  g.add(mem);

  // 2. ingredient dispensers (centre): three jars feeding the dome
  const jarColors = [0xe8b04a, 0xb5542d, 0x6f9a4a];
  const jarGlow: THREE.MeshStandardMaterial[] = [];
  jarColors.forEach((c, i) => {
    const x = -0.3 + i * 0.27;
    g.add(cyl(0.085, 0.085, 0.04, w.copper, x, top, zc - 0.2, 20));
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.36, 20, 1, true), m.glass);
    jar.position.set(x, top + 0.22, zc - 0.2);
    g.add(jar);
    const fill = glowMat(c, 0.15, c);
    fill.roughness = 0.7;
    jarGlow.push(fill);
    g.add(cyl(0.07, 0.07, 0.22, fill, x, top + 0.05, zc - 0.2, 20));
    g.add(cyl(0.085, 0.06, 0.05, w.copper, x, top + 0.4, zc - 0.2, 20));
    g.add(tube([[x, top + 0.44, zc - 0.2], [x, top + 0.62, zc - 0.25], [0.5, top + 0.66, zc - 0.25], [0.72, top + 0.42, zc - 0.05]], 0.012, w.copper, 24));
  });

  // 3. cooking dome (right): plate, glass dome, copper ring; the dish appears inside
  const domeX = 0.72;
  g.add(cyl(0.4, 0.42, 0.06, w.copper, domeX, top, zc + 0.05, 40));
  g.add(cyl(0.36, 0.36, 0.015, glowMat(0xffc38a, 0.2, 0x5a3a22), domeX, top + 0.06, zc + 0.05, 40));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), m.glass);
  dome.position.set(domeX, top + 0.06, zc + 0.05);
  g.add(dome);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.018, 8, 48), w.copper);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(domeX, top + 0.07, zc + 0.05);
  g.add(ring);
  g.add(sphere(0.04, w.copper, domeX, top + 0.44, zc + 0.05));
  const dishHolder = new THREE.Group();
  dishHolder.position.set(domeX, top + 0.08, zc + 0.05);
  g.add(dishHolder);
  const dishes: Record<string, THREE.Group> = {};
  for (const [id, make] of Object.entries(DISHES)) {
    const d = make();
    d.visible = false;
    dishes[id] = d;
    dishHolder.add(d);
  }
  const vapour = steam();
  vapour.group.position.set(domeX, top + 0.3, zc + 0.05);
  g.add(vapour.group);
  const heat = glowMat(0xff9a4a, 0, 0x2a1a10);
  g.add(cyl(0.3, 0.3, 0.008, heat, domeX, top + 0.075, zc + 0.05, 40));

  // status screen on the back panel
  const status = liveScreen(0.86, 0.42, [344, 168], (x, sw, sh, t) => {
    x.fillStyle = '#2b1d14';
    x.fillRect(0, 0, sw, sh);
    const it = ex?.items?.find((i) => i.id === recon.item);
    x.fillStyle = '#ffcf9a';
    x.font = `800 18px ${SANS}`;
    x.fillText('MEMOTASTE', 14, 26);
    x.fillStyle = '#ffe9d2';
    const name = it?.name ?? '';
    x.font = `600 ${fit(x, name, sw - 28, 20, SERIF, '600')}px ${SERIF}`;
    x.fillText(name, 14, 56);
    const st = recon.step;
    x.font = `600 ${fit(x, steps[Math.max(0, st)]?.title ?? '', sw - 28, 17, SANS, '600')}px ${SANS}`;
    x.fillStyle = st >= 0 ? '#ffb36b' : '#8a7462';
    x.fillText(st >= 0 ? steps[st]?.title ?? '' : 'En attente — ouvrez le panneau (E)', 14, 92);
    steps.forEach((_, i) => {
      x.fillStyle = i <= st ? '#ffb36b' : '#4a3626';
      x.fillRect(14 + i * ((sw - 28) / steps.length), 112, (sw - 28) / steps.length - 6, 10);
    });
    if (st >= 0 && st < steps.length - 1) {
      x.fillStyle = '#ffcf9a';
      for (let i = 0; i < 3; i++) if (Math.floor(t * 3) % 3 >= i) x.fillRect(sw - 50 + i * 12, 148, 6, 6);
    }
  });
  status.mesh.position.set(-0.05, top + 0.72, -1.12);
  g.add(status.mesh);
  g.add(box(0.94, 0.5, 0.02, m.darkSteel, -0.05, top + 0.47, -1.135));

  g.add(plaque(p, 1.12, 0.2));

  listen(p, (e) => {
    if (e.type === 'select' && e.item) recon.item = e.item;
    if (e.type === 'action') {
      if (e.item) recon.item = e.item;
      recon.step = 0;
    }
    if (e.type === 'step' && recon.step >= 0 && e.step !== undefined) recon.step = e.step;
    if (e.type === 'close') recon.step = -1;
  });

  const mtx = new THREE.Matrix4();
  let reveal = 0;
  let last = 0;
  g.userData.animate = (t: number) => {
    const dt = Math.min(0.1, t - last);
    last = t;
    const st = recon.step;
    const ti = idle(t);
    // memory particles: calm drift; swirl and glow while reading (steps 0–1)
    const speed = st === 0 || st === 1 ? 2.2 : 0.4;
    memMat.emissiveIntensity = st === 0 || st === 1 ? 2.2 + Math.sin(t * 6) * 0.4 : 0.9;
    seeds.forEach((s, i) => {
      const a = s.a + ti * speed * s.s;
      const y = (s.y + ti * 0.04 * s.s) % 0.8;
      mtx.makeTranslation(Math.cos(a) * s.r, y, Math.sin(a) * s.r);
      mem.setMatrixAt(i, mtx);
    });
    mem.instanceMatrix.needsUpdate = true;
    // dispensers light up one after the other (step 2)
    jarGlow.forEach((j, i) => (j.emissiveIntensity = st === 2 ? 0.4 + Math.max(0, Math.sin(t * 4 - i * 1.4)) * 1.6 : st === 3 ? 0.5 : 0.15));
    // the dish grows in the dome (step 3), steam if it's warm
    const target = st === 3 ? 1 : 0;
    reveal += (target - reveal) * Math.min(1, dt * 2.2);
    heat.emissiveIntensity = st === 3 ? 1.2 + Math.sin(t * 3) * 0.3 : st === 2 ? 0.4 : 0;
    for (const [id, d] of Object.entries(dishes)) {
      d.visible = id === recon.item && reveal > 0.02;
      if (d.visible) {
        d.scale.setScalar(0.3 + reveal * 0.7);
        d.rotation.y = ti * 0.3;
      }
    }
    vapour.update(t, recon.item === 'cake' ? reveal * 0.4 : reveal);
    status.update(t);
  };
  return g;
}

// ---------------------------------------------------------------- sensory helmet
export function sensoryHelmet(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const w = warm();
  const g = new THREE.Group();
  const zc = -0.3;
  g.add(cyl(0.2, 0.24, 0.06, w.walnut, 0, 0, zc, 28));
  g.add(cyl(0.09, 0.11, 0.86, w.cream, 0, 0.06, zc, 24));
  g.add(cyl(0.16, 0.12, 0.04, w.copper, 0, 0.92, zc, 24));
  const bust = mannequinBust(1.14);
  bust.scale.setScalar(0.85);
  bust.position.set(0, 0.17, zc);
  g.add(bust);
  const helmet = neuralHelmet(0xc98b5a, 0xffb36b, 0.2);
  helmet.group.position.set(0, 1.14 * 0.85 + 0.17 + 0.22 * 0.85 + 0.03, zc);
  helmet.group.scale.setScalar(0.88);
  g.add(helmet.group);
  // olfactory probes: two thin copper arms in front of the nose
  for (const sx of [-1, 1])
    g.add(tube([[sx * 0.15, 1.42, zc + 0.05], [sx * 0.12, 1.3, zc + 0.18], [sx * 0.03, 1.26, zc + 0.2]], 0.008, w.copper, 12));
  g.add(sphere(0.018, glowMat(0xffd0a0, 1.2), 0, 1.26, zc + 0.2));
  g.add(plaque(p, 0.42, 0.14, 0.55));
  void m;
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    helmet.sensors.emissiveIntensity = 0.8 + Math.sin(ti * 2.1) * 0.5;
  };
  return g;
}

// ---------------------------------------------------------------- flavour library
export function flavourLibrary(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const w = warm();
  const ex = exhibitContent('mt-library');
  const items = ex?.items ?? [];
  const g = new THREE.Group();
  const zc = -0.3;
  const W2 = 2.4;
  // open shelf unit (low enough not to hide visitors on the camera side)
  g.add(box(W2, 0.06, 0.52, w.walnut, 0, 0, zc, 0.01));
  for (const sx of [-1, 0, 1]) g.add(box(0.05, 1.3, 0.5, w.walnut, sx * (W2 / 2 - 0.03), 0.06, zc));
  const shelfY = [0.08, 0.52, 0.96, 1.36];
  for (const y of shelfY) g.add(box(W2, 0.04, 0.5, w.oak, 0, y, zc));
  // jars: glass with coloured contents (spices, herbs, oils, aromas)
  const palette = [0xb5542d, 0xe8b04a, 0x6f9a4a, 0x8a3a5a, 0xd9c08a, 0x4a3426, 0xc94a3a, 0xf0d070];
  const jarGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.24, 16, 1, true);
  const capGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.035, 16);
  const fillMats = palette.map((c) => physical(c, 0.75, 0.1));
  const glows: THREE.MeshStandardMaterial[] = [];
  let k = 0;
  for (let s = 0; s < 3; s++) {
    const y = shelfY[s] + 0.04;
    for (let i = 0; i < 12; i++) {
      const x = -W2 / 2 + 0.14 + i * 0.19 + (i >= 6 ? 0.04 : 0);
      const jar = new THREE.Mesh(jarGeo, m.glass);
      jar.position.set(x, y + 0.12, zc);
      g.add(jar);
      const fillH = 0.1 + ((k * 7) % 5) * 0.025;
      g.add(cyl(0.065, 0.065, fillH, fillMats[k % palette.length], x, y + 0.005, zc, 14));
      const cap = new THREE.Mesh(capGeo, w.copper);
      cap.position.set(x, y + 0.26, zc);
      g.add(cap);
      k++;
    }
    // a row light under each shelf (the selected family lights up)
    const glow = glowMat(0xffc890, 0.3, 0x3a2414);
    glows.push(glow);
    g.add(box(W2 - 0.12, 0.012, 0.03, glow, 0, shelfY[s + 1] - 0.012, zc + 0.2));
  }
  // labels on the shelf fronts: the three families
  items.slice(0, 3).forEach((it, s) => {
    const tex = canvasTexture(320, 48, (x, cw, ch) => {
      x.fillStyle = '#f7efe2';
      x.fillRect(0, 0, cw, ch);
      x.fillStyle = '#6e4a32';
      x.font = `700 ${fit(x, it.name, cw - 20, 28, SERIF)}px ${SERIF}`;
      x.textAlign = 'center';
      x.fillText(it.name, cw / 2, ch / 2 + 9);
    });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    label.position.set(0, shelfY[s] + 0.02, zc + 0.255);
    g.add(label);
  });
  g.add(plaque(p, 1.0, 0.2, 0.55));
  let sel = -1;
  listen(p, (e) => {
    if (e.type === 'select') sel = items.findIndex((i) => i.id === e.item);
    if (e.type === 'close') sel = -1;
  });
  g.userData.animate = (t: number) => {
    glows.forEach((gm, i) => (gm.emissiveIntensity = i === sel ? 1.6 + Math.sin(t * 3) * 0.3 : 0.35));
  };
  return g;
}

// ---------------------------------------------------------------- reconstructed dishes
export function dishTable(p: PlacedProp): THREE.Object3D {
  const w = warm();
  const ex = exhibitContent('mt-dishes');
  const items = ex?.items ?? [];
  const g = new THREE.Group();
  const zc = -0.42;
  const top = 0.76;
  // long wooden table with a linen runner
  g.add(box(2.6, 0.05, 0.8, w.oak, 0, top - 0.05, zc, 0.02));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.06, top - 0.05, 0.06, w.walnut, sx * 1.22, 0, zc + sz * 0.32));
  g.add(box(2.3, 0.006, 0.36, w.linen, 0, top, zc));
  const cloches: THREE.Group[] = [];
  const glass = lab().glass;
  items.slice(0, 3).forEach((it, i) => {
    const x = (i - 1) * 0.82;
    const d = (DISHES[it.id] ?? cake)();
    d.position.set(x, top + 0.006, zc);
    d.scale.setScalar(0.95);
    g.add(d);
    const cl = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    bell.scale.y = 1.1;
    cl.add(bell);
    cl.add(sphere(0.03, w.copper, 0, 0.34, 0));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.008, 6, 40), w.copper);
    rim.rotation.x = Math.PI / 2;
    cl.add(rim);
    cl.position.set(x, top + 0.006, zc);
    g.add(cl);
    cloches.push(cl);
    // small name card
    const tex = canvasTexture(256, 64, (c, cw, ch) => {
      c.fillStyle = '#fbf6ec';
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#6e4a32';
      c.textAlign = 'center';
      const lines = (() => {
        c.font = `600 22px ${SERIF}`;
        return wrapLines(c, it.name, cw - 16).slice(0, 2);
      })();
      lines.forEach((l, k) => c.fillText(l, cw / 2, ch / 2 + 8 - (lines.length - 1) * 12 + k * 24));
    });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    card.position.set(x, top + 0.06, zc + 0.36);
    card.rotation.x = -0.6;
    g.add(card);
  });
  const vapour = steam(4);
  g.add(vapour.group);
  g.add(plaque(p, 1.12, 0.18, 0.55));
  let sel = '';
  listen(p, (e) => {
    if (e.type === 'select' && e.item) sel = e.item;
    if (e.type === 'close') sel = '';
  });
  const lift = [0, 0, 0];
  const tick = clock();
  g.userData.animate = (t: number) => {
    const dt = tick(t);
    items.slice(0, 3).forEach((it, i) => {
      const target = it.id === sel ? 1 : 0;
      lift[i] = approach(lift[i], target, 5, dt);
      cloches[i].position.y = top + 0.006 + lift[i] * 0.42;
      cloches[i].rotation.z = lift[i] * 0.25;
    });
    const i = items.findIndex((it) => it.id === sel);
    if (i >= 0 && i < 3) vapour.group.position.set((i - 1) * 0.82, top + 0.16, zc);
    vapour.update(t, i >= 0 && sel !== 'cake' ? lift[i] : 0);
  };
  return g;
}

// ---------------------------------------------------------------- recipe notebooks
export function notebookTable(p: PlacedProp): THREE.Object3D {
  const w = warm();
  const ex = exhibitContent('mt-notebooks');
  const doc = ex?.document;
  const g = new THREE.Group();
  const zc = -0.36;
  const top = 0.78;
  g.add(box(1.7, 0.05, 0.66, w.oak, 0, top - 0.05, zc, 0.02));
  for (const sx of [-1, 1]) g.add(box(0.06, top - 0.05, 0.56, w.walnut, sx * 0.78, 0, zc));
  // the open handwritten notebook
  const pages = canvasTexture(512, 320, (x, cw, ch) => {
    x.fillStyle = '#f3e7cf';
    x.fillRect(0, 0, cw, ch);
    x.strokeStyle = 'rgba(110,74,50,0.25)';
    for (let y = 40; y < ch; y += 22) {
      x.beginPath();
      x.moveTo(12, y);
      x.lineTo(cw - 12, y);
      x.stroke();
    }
    x.fillStyle = 'rgba(110,74,50,0.35)';
    x.fillRect(cw / 2 - 1, 0, 2, ch);
    x.fillStyle = '#5a3a24';
    x.font = `italic 700 22px ${SERIF}`;
    x.fillText(doc?.title ?? '', 18, 30);
    x.font = `italic 15px ${SERIF}`;
    const text = (doc?.paragraphs ?? []).join(' ');
    let y = 58;
    let col = 0;
    for (const l of wrapLines(x, text, cw / 2 - 34)) {
      x.fillText(l, 18 + col * (cw / 2), y);
      y += 22;
      if (y > ch - 14) {
        if (col === 1) break;
        col = 1;
        y = 36;
      }
    }
  });
  const book = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.48), new THREE.MeshStandardMaterial({ map: pages, roughness: 0.85 }));
  book.rotation.x = -Math.PI / 2;
  book.position.set(-0.2, top + 0.02, zc);
  g.add(book);
  g.add(box(0.78, 0.015, 0.5, physical(0x7a3a2a, 0.6, 0.2), -0.2, top, zc, 0.005));
  // a stack of closed notebooks and a wooden spoon
  const covers = [0x7a3a2a, 0x3f5f6a, 0x8a6a3a, 0x5a6a3a];
  covers.forEach((c, i) => {
    const nb = box(0.3, 0.035, 0.22, physical(c, 0.7, 0.1), 0.48, top + i * 0.037, zc - 0.04, 0.006);
    nb.rotation.y = (i - 1.5) * 0.12;
    g.add(nb);
  });
  const spoon = new THREE.Group();
  spoon.add(cyl(0.008, 0.008, 0.3, w.oak, 0, 0, 0, 8));
  spoon.add(sphere(0.035, w.oak, 0, 0.32, 0, 1, 1.3, 0.4));
  spoon.rotation.set(Math.PI / 2, 0, 0.9);
  spoon.position.set(0.28, top + 0.02, zc + 0.18);
  g.add(spoon);
  g.add(plaque(p, 0.72, 0.16, 0.55));
  return g;
}

// ---------------------------------------------------------------- screen kiosk
export function tasteKiosk(p: PlacedProp): THREE.Object3D {
  const ex = exhibitContent('mt-screen');
  const steps = ex?.steps ?? [];
  let own = -1;
  listen(p, (e) => {
    if (e.type === 'step' && e.step !== undefined) own = e.step;
    if (e.type === 'close') own = -1;
  });
  const screen = liveScreen(1.2, 0.62, [480, 248], (x, w, h, t) => {
    VISUALS.taste(x, w * 0.58, h, t, recon.item);
    x.fillStyle = '#2b1d14';
    x.fillRect(w * 0.58, 0, w * 0.42, h);
    const st = own >= 0 ? own : recon.step;
    steps.forEach((s, i) => {
      const y = 22 + i * 54;
      x.fillStyle = i === st ? '#ffb36b' : i < st ? '#8a5a34' : '#3a2a1e';
      x.fillRect(w * 0.6, y, w * 0.38, 44);
      x.fillStyle = i === st ? '#2b1d14' : '#ffe3c2';
      x.font = `600 ${fit(x, s.title, w * 0.36, 14, SANS, '600')}px ${SANS}`;
      x.fillText(s.title, w * 0.61, y + 27);
    });
  });
  const g = monitor(1.2, 0.62, 1.3, -0.22, screen.mesh);
  g.add(box(0.6, 0.05, 0.4, warm().walnut, 0, 0, -0.22));
  g.add(plaque(p, 0.78, 0.12, 0.55));
  g.userData.animate = (t: number) => screen.update(t);
  return g;
}
