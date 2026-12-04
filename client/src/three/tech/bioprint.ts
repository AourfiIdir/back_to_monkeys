/**
 * Zone 1 — BioPrint 24 (regenerative medicine lab): the printer and its glass enclosure
 * where a heart is printed layer by layer, the organ cases, the stem-cell bench, the
 * control screen, the medical archives and the panel on the technology's limits.
 * The printer follows the exhibit panel: "Lancer un cycle d'impression" and the steps.
 */
import * as THREE from 'three';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { SANS, fit } from '../props';
import {
  bench,
  box,
  cyl,
  glassCase,
  glowMat,
  idle,
  infoBoard,
  lab,
  listen,
  liveScreen,
  monitor,
  physical,
  plaque,
  sphere,
  textBlock,
  tube,
} from './common';

/** Shared by the printer and the control screen: the current step (-1 = idle). */
const cycle = { step: -1, at: 0 };

// ---------------------------------------------------------------- organs
interface Organ {
  group: THREE.Group;
  /** Materials that receive the clipping plane while printing. */
  mats: THREE.Material[];
  vessels?: THREE.MeshStandardMaterial;
}

export function heart(): Organ {
  const g = new THREE.Group();
  const flesh = physical(0xb7413e, 0.38, 1);
  const fat = physical(0xe8c9a0, 0.55, 0.3);
  const vesselMat = physical(0x8c1d2c, 0.3, 0.8, { emissive: 0xff2a3a, emissiveIntensity: 0 });
  vesselMat.userData.keep = true;
  const blue = physical(0x4b5f9e, 0.35, 0.8);
  g.add(sphere(0.2, flesh, 0, 0, 0, 1, 1.12, 0.88));
  g.add(sphere(0.13, flesh, 0.1, 0.12, 0.02));
  g.add(sphere(0.12, flesh, -0.1, 0.1, -0.02));
  const apex = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.26, 24), flesh);
  apex.rotation.z = Math.PI + 0.35;
  apex.position.set(0.05, -0.2, 0);
  g.add(apex);
  g.add(sphere(0.06, fat, 0.0, 0.17, 0.12, 1.6, 0.6, 0.6));
  g.add(tube([[0.02, 0.18, 0], [0.04, 0.36, 0], [-0.08, 0.42, 0], [-0.17, 0.34, 0], [-0.18, 0.24, 0]], 0.045, flesh));
  g.add(tube([[-0.06, 0.16, 0.08], [-0.03, 0.32, 0.1], [0.08, 0.36, 0.06], [0.16, 0.3, 0.04]], 0.038, blue));
  g.add(tube([[0.12, 0.16, 0.1], [0.06, 0.02, 0.17], [0.0, -0.14, 0.13], [-0.02, -0.26, 0.04]], 0.012, vesselMat));
  g.add(tube([[-0.1, 0.12, 0.12], [-0.14, -0.02, 0.1], [-0.08, -0.16, 0.06]], 0.011, vesselMat));
  return { group: g, mats: [flesh, fat, vesselMat, blue], vessels: vesselMat };
}

function kidney(): Organ {
  const g = new THREE.Group();
  const flesh = physical(0x9c3a34, 0.4, 0.9);
  const bean = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.1, 18, 32, Math.PI * 1.35), flesh);
  bean.rotation.z = Math.PI * 0.82;
  bean.scale.set(1, 1.25, 0.75);
  g.add(bean);
  g.add(tube([[-0.05, 0.02, 0.02], [-0.14, 0.0, 0.04], [-0.2, -0.2, 0.02], [-0.18, -0.34, 0]], 0.018, physical(0xe2c58f, 0.5, 0.3)));
  g.add(tube([[-0.05, 0.06, 0.0], [-0.22, 0.1, 0.0]], 0.025, physical(0xb5303a, 0.35, 0.8)));
  g.add(tube([[-0.05, -0.02, -0.02], [-0.22, -0.04, -0.02]], 0.025, physical(0x4b5f9e, 0.35, 0.8)));
  return { group: g, mats: [flesh] };
}

function liver(): Organ {
  const g = new THREE.Group();
  const flesh = physical(0x8a3324, 0.36, 0.9);
  g.add(sphere(0.2, flesh, 0.06, 0, 0, 1.35, 0.55, 0.75));
  g.add(sphere(0.15, flesh, -0.18, 0.03, 0.02, 1.1, 0.42, 0.65));
  g.add(sphere(0.05, physical(0x5f8a3a, 0.3, 0.9), 0.1, -0.1, 0.1, 1, 1.4, 1));
  return { group: g, mats: [flesh] };
}

function lungs(): Organ {
  const g = new THREE.Group();
  const flesh = physical(0xe08c93, 0.45, 0.7);
  const cart = physical(0xf2e6e0, 0.5, 0.4);
  g.add(sphere(0.15, flesh, 0.12, -0.04, 0, 0.75, 1.35, 0.7));
  g.add(sphere(0.14, flesh, -0.12, -0.06, 0, 0.68, 1.25, 0.66));
  g.add(cyl(0.032, 0.032, 0.18, cart, 0, 0.14, 0, 12));
  g.add(tube([[0, 0.15, 0], [0.04, 0.1, 0], [0.1, 0.06, 0]], 0.025, cart));
  g.add(tube([[0, 0.15, 0], [-0.04, 0.1, 0], [-0.1, 0.05, 0]], 0.025, cart));
  return { group: g, mats: [flesh] };
}

const ORGANS: Record<string, () => Organ> = { heart, kidney, liver, lungs };

// ---------------------------------------------------------------- the printer
export function printer(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const D = 1.45;
  const zc = -D / 2;
  // base cabinet
  g.add(box(2.5, 0.74, D, m.labWhite, 0, 0, zc, 0.06));
  g.add(box(2.52, 0.05, D + 0.02, m.rubber, 0, 0, zc, 0.02));
  g.add(box(2.3, 0.04, 0.02, m.mint, 0, 0.62, -0.005));
  // enclosure
  const ex = -0.3;
  const W = 1.55;
  const ED = 1.1;
  const H = 1.45;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(W, H, ED), m.glass);
  glass.position.set(ex, 0.76 + H / 2, zc);
  glass.castShadow = false;
  g.add(glass);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) g.add(box(0.05, H, 0.05, m.steel, ex + (sx * W) / 2, 0.76, zc + (sz * ED) / 2));
  // open roof frame (a solid slab hid the visitors standing behind the printer)
  for (const sz of [-1, 1]) g.add(box(W + 0.06, 0.06, 0.06, m.labWhite, ex, 0.74 + H, zc + (sz * ED) / 2, 0.02));
  for (const sx of [-1, 1]) g.add(box(0.06, 0.06, ED + 0.06, m.labWhite, ex + (sx * W) / 2, 0.74 + H, zc, 0.02));
  g.add(box(W, 0.04, 0.05, m.labWhite, ex, 0.74 + H, zc, 0.02));
  g.add(box(0.05, 0.04, ED, m.labWhite, ex, 0.74 + H, zc, 0.02));
  const ringLight = glowMat(0x9fe8ff, 0.6, 0xdff6ff);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.015, 8, 48), ringLight);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(ex, 0.74 + H - 0.03, zc);
  g.add(ring);
  // build plate + organ
  g.add(cyl(0.34, 0.36, 0.05, m.steel, ex, 0.76, zc, 40));
  const organ = heart();
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
  for (const mat of organ.mats) {
    mat.clippingPlanes = [clip];
    // not cloned for the focus highlight: the clone would get its own (frozen) copy of the
    // plane, and the gold glow would hide the colour of the organ
    mat.userData.keep = true;
  }
  const organY = 1.26;
  const S = 1.15;
  organ.group.position.set(ex, organY, zc);
  organ.group.scale.setScalar(S);
  g.add(organ.group);
  // gantry and print head
  const railY = 0.74 + H - 0.16;
  for (const sz of [-0.35, 0.35]) g.add(box(W - 0.1, 0.04, 0.04, m.darkSteel, ex, railY, zc + sz));
  const carriage = new THREE.Group();
  carriage.add(box(0.06, 0.05, 0.74, m.steel, 0, railY - 0.01, 0));
  const head = new THREE.Group();
  head.add(box(0.14, 0.12, 0.14, m.labWhite, 0, railY - 0.12, 0, 0.02));
  const nozzleGlow = glowMat(0xff8a9a, 0.4, 0x441018);
  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 12), nozzleGlow);
  nozzle.rotation.x = Math.PI;
  nozzle.position.y = railY - 0.18;
  head.add(nozzle);
  carriage.add(head);
  carriage.position.set(ex, 0, zc);
  g.add(carriage);
  // bio-ink cartridges (right) with tubes to the enclosure
  const inkGlow = [glowMat(0xff7f8f, 0.25, 0x7a1d2a), glowMat(0xffb3a0, 0.25, 0x7a3d2a), glowMat(0xf2e3c0, 0.25, 0x6a5a3a)];
  inkGlow.forEach((mat, i) => {
    const x = 0.62 + i * 0.22;
    g.add(cyl(0.085, 0.085, 0.52, m.glass, x, 0.75, zc - 0.25, 20));
    g.add(cyl(0.065, 0.065, 0.42, mat, x, 0.77, zc - 0.25, 16));
    g.add(cyl(0.09, 0.09, 0.05, m.steel, x, 1.27, zc - 0.25, 20));
    g.add(tube([[x, 1.31, zc - 0.25], [x - 0.1, 1.55, zc - 0.2], [ex + W / 2 - 0.05, 1.7, zc - 0.1]], 0.014, m.rubber, 16));
  });
  // status screen on the base
  const steps = exhibitContent('bp-printer')?.steps ?? [];
  const progress = { p: 1, target: 1 };
  const screen = liveScreen(0.9, 0.34, [360, 136], (x, w, h) => {
    x.fillStyle = '#0d1b24';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#9fe8ff';
    x.font = `700 20px ${SANS}`;
    x.fillText('BIOPRINT 24', 14, 30);
    const hours = Math.round(progress.p * 24 * 60);
    x.fillStyle = '#f3efe4';
    x.font = `600 18px ${SANS}`;
    x.fillText(`${String(Math.floor(hours / 60)).padStart(2, '0')}:${String(hours % 60).padStart(2, '0')} / 24:00`, w - 150, 30);
    const name = cycle.step >= 0 ? (steps[cycle.step]?.title ?? '').split('·')[0].trim() : 'Organe prêt · en contrôle';
    x.fillStyle = '#c8d6dc';
    x.font = `500 ${fit(x, name, w - 28, 18, SANS, '500')}px ${SANS}`;
    x.fillText(name, 14, 70);
    x.fillStyle = '#20343f';
    x.fillRect(14, 92, w - 28, 18);
    x.fillStyle = cycle.step === 3 || cycle.step < 0 ? '#58d68d' : '#3fae98';
    x.fillRect(14, 92, (w - 28) * progress.p, 18);
  });
  screen.mesh.position.set(0.55, 0.36, 0.006);
  g.add(screen.mesh);
  g.add(plaque(p, 1.08, 0.18));

  listen(p, (e) => {
    if (e.type === 'action') {
      cycle.step = 0;
      progress.p = 0;
    }
    if (e.type === 'step' && e.step !== undefined) cycle.step = e.step;
    if (e.type === 'close') cycle.step = -1;
  });

  let last = 0;
  g.userData.animate = (t: number) => {
    const dt = Math.min(0.5, Math.max(0, t - last));
    last = t;
    const s = cycle.step;
    progress.target = s < 0 ? 1 : [0.06, 0.7, 0.86, 1][s] ?? 1;
    // time-based (not per frame): a step lasts ~3.6 s whatever the frame rate
    progress.p += (progress.target - progress.p) * (1 - Math.exp(-dt * 1.1));
    if (Math.abs(progress.target - progress.p) < 0.002) progress.p = progress.target;
    // layer-by-layer: the clipping plane rises with the progress of the tissues
    const tissue = s < 0 ? 1 : Math.min(1, Math.max(0, (progress.p - 0.06) / 0.64));
    // (world space; the prop stands on the floor, y = 0): only y < constant is drawn
    const bottom = organY - 0.34 * S;
    const top = organY + 0.48 * S;
    clip.constant = bottom + (top - bottom) * tissue;
    organ.group.visible = tissue > 0.01;
    // print head sweeps while printing, its nozzle on the layer being printed
    const printing = s === 1 || s === 2;
    const ti = idle(t);
    head.position.z = printing ? Math.sin(t * 5.3) * 0.28 : 0;
    head.position.y = printing ? Math.min(0, clip.constant + 0.03 - (railY - 0.24)) : 0;
    carriage.position.x = ex + (printing ? Math.sin(t * 1.7) * 0.4 : 0.55);
    nozzleGlow.emissiveIntensity = printing ? 2.2 + Math.sin(t * 20) * 0.5 : 0.3;
    // cartridges glow while cells are prepared; vessels light up during vascularisation
    inkGlow.forEach((mat, i) => (mat.emissiveIntensity = s === 0 ? 1.4 + Math.sin(t * 4 + i) * 0.5 : 0.25));
    if (organ.vessels) organ.vessels.emissiveIntensity = s === 2 ? 2 + Math.sin(t * 6) * 0.8 : 0;
    // the finished heart beats (gently when idle)
    const beat = s === 3 || s < 0 ? Math.pow(Math.max(0, Math.sin(ti * (s === 3 ? 7 : 4))), 6) : 0;
    organ.group.scale.setScalar(S * (1 + beat * (s === 3 ? 0.06 : 0.025)));
    organ.group.rotation.y = s < 0 ? ti * 0.25 : 0;
    ringLight.emissiveIntensity = s === 3 ? 1.6 + Math.sin(t * 3) * 0.4 : s >= 0 ? 1.2 : 0.6;
    ringLight.emissive.setHex(s === 3 ? 0x8dffb0 : 0x9fe8ff);
    screen.update(t);
  };
  return g;
}

// ---------------------------------------------------------------- organ case
export function organCase(p: PlacedProp): THREE.Object3D {
  const g = new THREE.Group();
  const m = lab();
  const d = 0.66;
  g.add(box(0.82, 0.74, d, m.labWhite, 0, 0, -d / 2, 0.04));
  g.add(cyl(0.3, 0.3, 0.04, m.darkSteel, 0, 0.74, -d / 2, 32));
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.66, 32, 1, true), m.fluid);
  fluid.position.set(0, 1.1, -d / 2);
  g.add(fluid);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.7, 32, 1, true), m.glass);
  glass.position.set(0, 1.12, -d / 2);
  g.add(glass);
  const capLight = glowMat(0xbfefff, 0.35, 0xe6f7ff);
  g.add(cyl(0.31, 0.31, 0.06, m.darkSteel, 0, 1.47, -d / 2, 32));
  const lamp = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 40), capLight);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 1.46, -d / 2);
  g.add(lamp);
  const kind = String(p.props.item ?? 'heart');
  const organ = (ORGANS[kind] ?? heart)();
  organ.group.position.set(0, 1.1, -d / 2);
  organ.group.scale.setScalar(0.95);
  g.add(organ.group);
  // name on the plinth's front
  g.add(plaque(p, 0.3, 0.12, 0.55));
  let selected = false;
  listen(p, (e) => {
    if (e.type === 'select') selected = e.item === kind;
    if (e.type === 'close') selected = false;
  });
  const phase = kind.length;
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    organ.group.rotation.y = ti * (selected ? 0.9 : 0.3) + phase;
    organ.group.position.y = 1.1 + Math.sin(ti * 0.8 + phase) * 0.02;
    capLight.emissiveIntensity = selected ? 1.5 + Math.sin(t * 4) * 0.4 : 0.35;
  };
  return g;
}

// ---------------------------------------------------------------- stem-cell bench
export function cellBench(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = bench(2.1, 0.62);
  const top = 0.82;
  const z = -0.31;
  // vial rack
  g.add(box(0.9, 0.08, 0.26, m.labGrey, -0.2, top, z, 0.01));
  const liquids = [glowMat(0xff9aa8, 0.35, 0x8a2a3a), glowMat(0xffc4b0, 0.35, 0x8a4a3a)];
  for (let i = 0; i < 12; i++) {
    const x = -0.6 + (i % 6) * 0.16;
    const zz = z - 0.06 + Math.floor(i / 6) * 0.12;
    g.add(cyl(0.035, 0.035, 0.2, m.glass, x, top + 0.04, zz, 12));
    g.add(cyl(0.028, 0.028, 0.11, liquids[i % 2], x, top + 0.05, zz, 12));
    g.add(cyl(0.038, 0.038, 0.035, i % 3 ? m.mint : m.labWhite, x, top + 0.24, zz, 12));
  }
  // microscope
  const mx = 0.62;
  g.add(box(0.26, 0.04, 0.3, m.labWhite, mx, top, z, 0.02));
  g.add(box(0.06, 0.34, 0.06, m.labWhite, mx, top + 0.04, z - 0.1, 0.02));
  const tubeM = cyl(0.04, 0.05, 0.26, m.darkSteel, mx, top + 0.22, z - 0.02, 16);
  tubeM.rotation.x = 0.35;
  g.add(tubeM);
  g.add(box(0.16, 0.02, 0.14, m.steel, mx, top + 0.16, z + 0.02));
  // small incubator
  g.add(box(0.36, 0.3, 0.3, m.labWhite, 0.92 - 1.65, top, z, 0.03));
  const incGlow = glowMat(0x9fe8ff, 0.8, 0x1a2a33);
  g.add(box(0.22, 0.14, 0.01, incGlow, 0.92 - 1.65, top + 0.08, z + 0.151));
  g.add(plaque(p, 0.95, 0.16));
  g.userData.animate = (t: number) => {
    liquids.forEach((l, i) => (l.emissiveIntensity = 0.3 + Math.sin(idle(t) * 1.5 + i * 2) * 0.12));
  };
  return g;
}

// ---------------------------------------------------------------- control screen (wall)
export function controlScreen(p: PlacedProp): THREE.Object3D {
  const g = new THREE.Group();
  const m = lab();
  const steps = (exhibitContent('bp-screen')?.steps ?? []).map((s) => s.title.replace(/^\d+\.\s*/, ''));
  let screenStep = -1;
  listen(p, (e) => {
    if (e.type === 'step' && e.step !== undefined) screenStep = e.step;
    if (e.type === 'close') screenStep = -1;
  });
  const screen = liveScreen(2.4, 1.2, [768, 384], (x, w, h, t) => {
    const step = cycle.step >= 0 ? cycle.step : screenStep;
    x.fillStyle = '#0c1a24';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#9fe8ff';
    x.font = `800 30px ${SANS}`;
    x.fillText('BIOPRINT 24 · SUIVI DE FABRICATION', 28, 50);
    x.fillStyle = '#c5a05b';
    x.font = `700 18px ${SANS}`;
    x.fillText('SIMULATION · MUSÉE 2046', w - 270, 50);
    const bw = (w - 56 - 3 * 14) / 4;
    steps.forEach((name, i) => {
      const bx = 28 + i * (bw + 14);
      const on = i === step;
      const done = step > i || step < 0;
      x.fillStyle = on ? '#3fae98' : done ? '#1f4a4a' : '#16303d';
      x.fillRect(bx, 84, bw, 120);
      x.fillStyle = on ? '#08201c' : '#cfe3e6';
      x.font = `800 34px ${SANS}`;
      x.fillText(String(i + 1), bx + 14, 126);
      x.font = `600 ${fit(x, name, bw - 24, 20, SANS, '600')}px ${SANS}`;
      const words = name.split(' ');
      const half = Math.ceil(words.length / 2);
      x.fillText(words.slice(0, half).join(' '), bx + 14, 160);
      x.fillText(words.slice(half).join(' '), bx + 14, 186);
    });
    // rhythm line
    x.strokeStyle = step === 3 || step < 0 ? '#58d68d' : '#3a6070';
    x.lineWidth = 3;
    x.beginPath();
    for (let px = 0; px <= w - 56; px += 3) {
      const ph = ((px + t * 160) % 180) / 180;
      const y = ph > 0.4 && ph < 0.46 ? -40 : ph > 0.46 && ph < 0.5 ? 24 : Math.sin(ph * 20) * 2;
      if (px === 0) x.moveTo(28 + px, 300 + y);
      else x.lineTo(28 + px, 300 + y);
    }
    x.stroke();
    x.fillStyle = '#7f98a3';
    x.font = `500 18px ${SANS}`;
    x.fillText(step < 0 ? 'Dernier organe : contrôle réussi' : `Étape ${step + 1} sur 4`, 28, h - 22);
  });
  g.add(monitor(2.4, 1.2, 1.45, 0.06, screen.mesh, false));
  g.add(box(0.5, 0.06, 0.12, m.darkSteel, 0, 0.78, 0.06));
  g.userData.animate = (t: number) => screen.update(t);
  return g;
}

// ---------------------------------------------------------------- archives cabinet
export function archiveCabinet(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const d = 0.6;
  g.add(box(1.0, 1.15, d, m.labGrey, 0, 0, -d / 2, 0.03));
  for (let i = 0; i < 3; i++) {
    g.add(box(0.92, 0.34, 0.02, m.labWhite, 0, 0.06 + i * 0.36, 0.0, 0.01));
    g.add(box(0.3, 0.035, 0.035, m.steel, 0, 0.2 + i * 0.36, 0.025, 0.01));
    g.add(box(0.16, 0.06, 0.01, lab().paper, 0.3, 0.26 + i * 0.36, 0.015));
  }
  // dossier on top
  g.add(box(0.42, 0.04, 0.3, new THREE.MeshStandardMaterial({ color: 0x5fb7d8, roughness: 0.7 }), -0.18, 1.15, -0.3));
  g.add(box(0.4, 0.012, 0.28, m.paper, -0.18, 1.19, -0.3));
  g.add(plaque(p, 0.62, 0.15, 0.62));
  return g;
}

// ---------------------------------------------------------------- limits panel
export function limitsPanel(p: PlacedProp): THREE.Object3D {
  const ex = exhibitContent('bp-limits');
  const items = ex?.items ?? [];
  const g = infoBoard(1.25, 1.05, (x, w, h) => {
    textBlock(x, w, (ex?.name ?? '').toUpperCase(), [], '#1d5f78', 66);
    items.forEach((it, i) => {
      const y = 140 + i * 82;
      x.strokeStyle = '#c0392b';
      x.lineWidth = 7;
      x.beginPath();
      x.arc(56, y, 26, 0, Math.PI * 2);
      x.moveTo(38, y - 18);
      x.lineTo(74, y + 18);
      x.stroke();
      x.fillStyle = '#142635';
      x.font = `700 ${fit(x, it.name, w - 120, 24, SANS)}px ${SANS}`;
      x.fillText(it.name, 98, y - 2);
      x.fillStyle = '#5a6a75';
      x.font = `500 ${fit(x, it.subtitle ?? '', w - 120, 18, SANS, '500')}px ${SANS}`;
      x.fillText(it.subtitle ?? '', 98, y + 24);
    });
    void h;
  }, '#5fb7d8');
  g.add(plaque(p, 0.5, 0.1, 0.5));
  return g;
}

export { glassCase };
