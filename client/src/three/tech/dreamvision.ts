/**
 * Zone 2 — DreamVision (sleep and brain lab, darker and bluer): the experimentation bed
 * with a mannequin wearing the neural helmet and a dream projected above it, the dream
 * library (wall of screens), the recording station, the brain model whose regions light
 * up, the confidentiality vault and the research desk.
 */
import * as THREE from 'three';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { paintDream, VISUALS } from '../../exhibits/visuals';
import { SANS, SERIF, fit, wrapLines } from '../props';
import { makeCanvas, radialTexture } from '../textures';
import {
  approach,
  bench,
  box,
  clock,
  cyl,
  glowMat,
  idle,
  lab,
  listen,
  liveScreen,
  monitor,
  neuralHelmet,
  physical,
  plaque,
  sphere,
  tube,
} from './common';

/** What is projected above the bed: a dream id, until when (seconds). */
const projection = { dream: 'city', until: 0, now: 0 };
const DREAM_IDS = () => (exhibitContent('dv-library')?.items ?? []).map((i) => i.id);

// ---------------------------------------------------------------- the bed, the sleeper, the dream
export function dreamBed(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const D = 1.3;
  const zc = -D / 2;
  // bed frame and mattress (head on the left, slightly raised)
  g.add(box(2.7, 0.42, 1.05, m.labWhite, 0, 0, zc, 0.06));
  g.add(box(2.6, 0.06, 0.95, m.darkSteel, 0, 0.06, zc));
  const mattress = box(2.5, 0.16, 0.92, physical(0x3d4a7a, 0.8, 0), 0, 0.42, zc, 0.07);
  g.add(mattress);
  g.add(box(0.5, 0.08, 0.6, physical(0xe8ecff, 0.9, 0), -1.0, 0.58, zc, 0.04));
  // the sleeper: mannequin lying down, under a blanket
  const body = new THREE.Group();
  body.add(sphere(0.19, m.mannequin, -1.02, 0.8, zc, 1.1, 1, 1));
  body.add(cyl(0.08, 0.09, 0.14, m.mannequin, -0.84, 0.72, zc, 14));
  body.children[body.children.length - 1].rotation.z = Math.PI / 2;
  body.add(sphere(0.3, m.mannequin, -0.62, 0.66, zc, 0.45, 0.32, 1.2));
  const blanket = box(1.7, 0.2, 0.86, physical(0xb9c4e8, 0.9, 0), 0.3, 0.55, zc, 0.09);
  body.add(blanket);
  body.add(sphere(0.12, physical(0xb9c4e8, 0.9, 0), 1.15, 0.68, zc - 0.18, 1, 0.8, 1));
  body.add(sphere(0.12, physical(0xb9c4e8, 0.9, 0), 1.15, 0.68, zc + 0.18, 1, 0.8, 1));
  g.add(body);
  const helmet = neuralHelmet(0xeef2ff, 0x7fb2ff);
  helmet.group.position.set(-1.05, 0.8, zc);
  helmet.group.rotation.z = Math.PI / 2;
  g.add(helmet.group);
  // cable to the stand, stand with a small monitor
  g.add(cyl(0.03, 0.03, 1.7, m.steel, -1.55, 0, zc - 0.35, 10));
  g.add(cyl(0.22, 0.22, 0.03, m.darkSteel, -1.55, 0, zc - 0.35, 20));
  g.add(tube([[-1.2, 0.95, zc - 0.1], [-1.4, 1.4, zc - 0.25], [-1.55, 1.55, zc - 0.35]], 0.02, m.rubber, 16));
  const vital = liveScreen(0.4, 0.26, [160, 104], (x, w, h, t) => {
    x.fillStyle = '#0b1530';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#7fb2ff';
    x.lineWidth = 2;
    x.beginPath();
    for (let px = 0; px < w; px += 2) {
      const y = h / 2 + Math.sin(px / 9 + t * 4) * 12 * Math.sin(px / 40 + t);
      if (px === 0) x.moveTo(px, y);
      else x.lineTo(px, y);
    }
    x.stroke();
    x.fillStyle = '#c3b4ff';
    x.font = `700 16px ${SANS}`;
    x.fillText('REM', 8, 20);
  });
  g.add(monitor(0.4, 0.26, 1.62, zc - 0.3, vital.mesh, false));
  g.children[g.children.length - 1].position.x = -1.55;

  // the dream, projected above the sleeper (round, soft edges)
  const [c, x] = makeCanvas(384, 216);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dreamMat = new THREE.MeshBasicMaterial({
    map: tex,
    alphaMap: radialTexture(128, 0, [[0, 1], [0.62, 0.95], [1, 0]]),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  dreamMat.userData.keep = true;
  const dream = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.2), dreamMat);
  dream.position.set(0.1, 2.25, zc + 0.1);
  dream.rotation.x = -0.35;
  dream.renderOrder = 5;
  g.add(dream);
  g.add(plaque(p, 1.2, 0.2));

  listen(p, (e) => {
    if (e.type === 'action') {
      const ids = DREAM_IDS();
      projection.dream = ids[Math.floor(Math.random() * ids.length)] ?? 'city';
      projection.until = projection.now + 16;
    }
  });
  let last = -1;
  const tick = clock();
  g.userData.animate = (t: number) => {
    projection.now = t;
    const dt = tick(t);
    const ti = idle(t);
    const on = t < projection.until;
    helmet.sensors.emissiveIntensity = on ? 2 + Math.sin(t * 6) * 0.8 : 0.8 + Math.sin(ti * 1.3) * 0.4;
    body.position.y = Math.sin(ti * 0.9) * 0.008; // breathing
    dreamMat.opacity = approach(dreamMat.opacity, on ? 0.92 : 0, 2.4, dt);
    dream.visible = dreamMat.opacity > 0.01;
    dream.position.y = 2.25 + Math.sin(ti * 0.7) * 0.05;
    if (dream.visible && t - last > 0.08) {
      last = t;
      paintDream(x, 384, 216, t, projection.dream);
      tex.needsUpdate = true;
    }
    vital.update(t);
  };
  return g;
}

// ---------------------------------------------------------------- dream library (wall)
export function dreamLibrary(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const ex = exhibitContent('dv-library');
  const items = ex?.items ?? [];
  // dark acoustic back panel
  g.add(box(3.0, 1.55, 0.08, physical(0x1c2448, 0.85, 0), 0, 0.62, 0.04, 0.03));
  const title = liveScreen(2.6, 0.22, [780, 66], (x, w, h) => {
    x.fillStyle = '#101634';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#c3b4ff';
    x.font = `800 ${fit(x, (ex?.name ?? '').toUpperCase(), w - 40, 34, SANS, '800')}px ${SANS}`;
    x.fillText((ex?.name ?? '').toUpperCase(), 20, 46);
  }, 0.7);
  title.mesh.position.set(0, 2.0, 0.085);
  g.add(title.mesh);
  let selected = '';
  const screens = items.map((it, i) => {
    const sx = -1.08 + i * 0.72;
    const s = liveScreen(0.62, 0.4, [192, 124], (x, w, h, t) => {
      paintDream(x, w, h, t, it.id);
      if (it.id === selected) {
        x.strokeStyle = '#ffe6a0';
        x.lineWidth = 8;
        x.strokeRect(4, 4, w - 8, h - 8);
      }
    }, 0.9);
    s.mesh.position.set(sx, 1.42, 0.09);
    g.add(box(0.68, 0.46, 0.03, m.darkSteel, sx, 1.19, 0.07));
    const name = liveScreen(0.62, 0.13, [240, 50], (x, w, h) => {
      x.fillStyle = '#0d1330';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#dfe3ff';
      x.font = `italic ${fit(x, it.name, w - 16, 26, SERIF, '400')}px ${SERIF}`;
      x.fillText(it.name, 8, 34);
    }, 0.6);
    name.mesh.position.set(sx, 1.08, 0.09);
    g.add(s.mesh, name.mesh);
    return s;
  });
  listen(p, (e) => {
    if (e.type === 'select' && e.item) selected = e.item;
    if (e.type === 'action' && e.item) {
      projection.dream = e.item;
      projection.until = projection.now + 20;
    }
    if (e.type === 'close') selected = '';
  });
  g.userData.animate = (t: number) => {
    projection.now = t;
    const ti = idle(t);
    // the screens take turns (cheap): one repaint per frame
    const i = Math.floor(t * 12) % Math.max(1, screens.length);
    screens[i]?.update(ti + i);
  };
  return g;
}

// ---------------------------------------------------------------- recording station
export function recordingStation(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = bench(1.9, 0.62);
  const z = -0.36;
  const left = liveScreen(0.78, 0.46, [312, 184], (x, w, h, t) => VISUALS.brainwave(x, w, h, t));
  const right = liveScreen(0.62, 0.42, [248, 168], (x, w, h, t) => {
    x.fillStyle = '#0b1530';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#c3b4ff';
    x.font = `700 16px ${SANS}`;
    x.fillText('PHASES DU SOMMEIL', 12, 24);
    const stages = [3, 2, 1, 0, 1, 2, 1, 0, 0, 1];
    x.strokeStyle = '#7fb2ff';
    x.lineWidth = 3;
    x.beginPath();
    stages.forEach((s, i) => {
      const px = 14 + (i / (stages.length - 1)) * (w - 28);
      const py = 50 + s * 30;
      if (i === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    });
    x.stroke();
    const k = (t * 0.1) % 1;
    x.fillStyle = '#ffe6a0';
    x.fillRect(14 + k * (w - 28), 40, 3, h - 50);
  });
  const mon1 = monitor(0.78, 0.46, 1.22, z, left.mesh);
  mon1.position.x = -0.42;
  mon1.children.forEach((c) => (c.position.y += 0));
  g.add(mon1);
  const mon2 = monitor(0.62, 0.42, 1.2, z, right.mesh);
  mon2.position.x = 0.46;
  mon2.rotation.y = -0.25;
  g.add(mon2);
  g.add(box(0.5, 0.02, 0.16, m.darkSteel, -0.3, 0.82, -0.14, 0.01));
  g.add(box(0.08, 0.02, 0.12, m.darkSteel, 0.1, 0.82, -0.12, 0.01));
  g.add(plaque(p, 0.82, 0.16));
  g.userData.animate = (t: number) => {
    left.update(idle(t));
    right.update(idle(t));
  };
  return g;
}

// ---------------------------------------------------------------- brain model
const REGIONS: Record<string, { pos: [number, number, number]; r: number; color: number }> = {
  prefrontal: { pos: [0, 0.12, 0.26], r: 0.12, color: 0x7fd8ff },
  visual: { pos: [0, 0.06, -0.3], r: 0.12, color: 0xffd166 },
  hippocampus: { pos: [0.2, -0.08, -0.02], r: 0.07, color: 0x9dffb0 },
  amygdala: { pos: [0.19, -0.1, 0.1], r: 0.05, color: 0xff8fa3 },
  brainstem: { pos: [0, -0.3, -0.08], r: 0.08, color: 0xc3b4ff },
};

function wrinkled(r: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(r, 64, 48);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const k = Math.sin(v.x * 38 + Math.sin(v.y * 22) * 2) * Math.sin(v.y * 34 + v.z * 18) * Math.sin(v.z * 30 + v.x * 10);
    v.addScaledVector(n, k * r * 0.045);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function brainModel(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const zc = -0.34;
  g.add(cyl(0.3, 0.36, 0.9, m.labWhite, 0, 0, zc, 32));
  g.add(cyl(0.34, 0.34, 0.03, m.darkSteel, 0, 0.9, zc, 32));
  const brain = new THREE.Group();
  const tissue = physical(0xd9a7a6, 0.45, 0.35);
  const geo = wrinkled(0.3);
  for (const sx of [-1, 1]) {
    const h = new THREE.Mesh(geo, tissue);
    h.scale.set(0.47, 0.78, 1.0);
    h.position.x = sx * 0.145;
    brain.add(h);
  }
  brain.add(sphere(0.15, physical(0xc98f90, 0.5, 0.3), 0, -0.17, -0.2, 1.3, 0.7, 0.9));
  brain.add(cyl(0.06, 0.05, 0.28, physical(0xc98f90, 0.5, 0.3), 0, -0.42, -0.08, 16));
  const regionMats: Record<string, THREE.MeshStandardMaterial> = {};
  for (const [id, r] of Object.entries(REGIONS)) {
    const mat = glowMat(r.color, 0, 0x000000);
    mat.transparent = true;
    mat.opacity = 0.0;
    mat.depthWrite = false;
    regionMats[id] = mat;
    const s = sphere(r.r, mat, ...r.pos);
    brain.add(s);
  }
  brain.position.set(0, 1.42, zc);
  brain.rotation.y = -0.6;
  g.add(brain);
  // a slim support
  g.add(cyl(0.02, 0.02, 0.3, m.steel, 0, 0.92, zc, 8));
  g.add(plaque(p, 0.42, 0.12, 0.55));
  let selected = '';
  listen(p, (e) => {
    if (e.type === 'select' && e.item) selected = e.item;
    if (e.type === 'close') selected = '';
  });
  const tick = clock();
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    const dt = tick(t);
    brain.rotation.y = -0.6 + Math.sin(ti * 0.3) * 0.5;
    for (const [id, mat] of Object.entries(regionMats)) {
      const on = id === selected;
      const target = on ? 0.85 : selected ? 0 : 0.25 + 0.15 * Math.sin(ti * 1.5 + id.length);
      mat.opacity = approach(mat.opacity, target, 6, dt);
      mat.emissiveIntensity = on ? 2.6 + Math.sin(t * 5) * 0.6 : 1.2;
    }
  };
  return g;
}

// ---------------------------------------------------------------- confidentiality vault
export function dreamSafe(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const d = 0.72;
  const steelDark = physical(0x2a3550, 0.35, 0.3, { metalness: 0.7 });
  g.add(box(1.08, 1.05, d, steelDark, 0, 0.08, -d / 2, 0.06));
  g.add(box(1.12, 0.08, d + 0.04, m.darkSteel, 0, 0, -d / 2, 0.02));
  const door = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 48), physical(0x9aa6c0, 0.25, 0.6, { metalness: 0.85 }));
  door.rotation.x = Math.PI / 2;
  door.position.set(-0.08, 0.62, 0.02);
  g.add(door);
  const wheel = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const spoke = box(0.5, 0.04, 0.04, m.steel, 0, -0.02, 0);
    spoke.rotation.z = (i * Math.PI) / 3;
    wheel.add(spoke);
  }
  wheel.add(cyl(0.07, 0.07, 0.06, m.steel, 0, -0.03, 0, 20));
  wheel.children[wheel.children.length - 1].rotation.x = Math.PI / 2;
  wheel.position.set(-0.08, 0.62, 0.09);
  g.add(wheel);
  const keypad = glowMat(0x9fd8ff, 0.8, 0x0b1530);
  g.add(box(0.16, 0.24, 0.02, keypad, 0.4, 0.55, 0.005, 0.01));
  const led = glowMat(0x58d68d, 1.5);
  g.add(box(0.05, 0.05, 0.02, led, 0.4, 0.82, 0.005, 0.01));
  g.add(plaque(p, 0.62, 0.15, 0.6));
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    wheel.rotation.z = Math.sin(ti * 0.4) * 0.3;
    led.emissiveIntensity = Math.sin(t * 2) > 0.7 ? 2.5 : 0.8;
  };
  return g;
}

// ---------------------------------------------------------------- research desk + notebook
export function researchDesk(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const d = 0.66;
  const top = 0.78;
  g.add(box(1.7, 0.06, d, m.wood, 0, top - 0.06, -d / 2, 0.02));
  for (const sx of [-1, 1]) g.add(box(0.06, top - 0.06, d - 0.1, m.labWhite, sx * 0.78, 0, -d / 2));
  const doc = exhibitContent('dv-notebook')?.document;
  const pageTex = (side: number) => {
    const [c, x] = makeCanvas(256, 320);
    x.fillStyle = '#f3ead2';
    x.fillRect(0, 0, 256, 320);
    x.strokeStyle = 'rgba(80,110,160,0.35)';
    for (let y = 40; y < 320; y += 22) {
      x.beginPath();
      x.moveTo(14, y);
      x.lineTo(242, y);
      x.stroke();
    }
    x.fillStyle = '#2b3a6a';
    x.font = `italic 15px ${SERIF}`;
    const text = doc?.paragraphs[side] ?? '';
    wrapLines(x, text, 220)
      .slice(0, 12)
      .forEach((l, i) => x.fillText(l, 16, 36 + i * 22));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  for (const [side, sx, rz] of [[0, -0.19, 0.06], [1, 0.19, -0.06]] as const) {
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.46), new THREE.MeshStandardMaterial({ map: pageTex(side), roughness: 0.9 }));
    page.rotation.x = -Math.PI / 2;
    page.rotation.y = rz;
    page.position.set(sx - 0.15, top + 0.012, -0.34);
    g.add(page);
  }
  g.add(box(0.78, 0.012, 0.5, physical(0x3a2a5a, 0.7, 0), -0.15, top, -0.34, 0.005));
  const pen = cyl(0.01, 0.01, 0.2, m.darkSteel, 0.35, top + 0.01, -0.25, 8);
  pen.rotation.z = Math.PI / 2;
  pen.rotation.y = 0.4;
  g.add(pen);
  // stack of printed sleep charts
  for (let i = 0; i < 4; i++) g.add(box(0.3, 0.012, 0.22, m.paper, 0.5, top + i * 0.013, -0.42, 0.002));
  // desk lamp
  g.add(cyl(0.08, 0.09, 0.03, m.darkSteel, 0.62, top, -0.5, 16));
  const arm = cyl(0.012, 0.012, 0.42, m.darkSteel, 0.62, top + 0.02, -0.5, 8);
  arm.rotation.z = 0.35;
  g.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 16, 1, true), m.darkSteel);
  shade.position.set(0.5, top + 0.42, -0.5);
  shade.rotation.z = 0.8;
  g.add(shade);
  const bulb = glowMat(0xffe0a0, 2.2, 0xfff3d0);
  g.add(sphere(0.035, bulb, 0.48, top + 0.39, -0.5));
  g.add(plaque(p, -0.62, 0.15, 0.6));
  return g;
}
