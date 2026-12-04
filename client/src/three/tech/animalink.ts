/**
 * Zone 3 — Animalink (veterinary and behaviour lab, a comfortable lab, not a forest):
 * the enlarged implant in its case (with a grain of rice for scale), the translation
 * station, Pixel the cat and Biscuit the dog (animated, each with its own behaviour, they
 * "speak" when the visitor activates the translation), the communication archives kiosk,
 * the veterinary desk with an X-ray panel, and the animal welfare charter.
 */
import * as THREE from 'three';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { VISUALS } from '../../exhibits/visuals';
import { SANS, fit } from '../props';
import {
  bench,
  box,
  bubble,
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

// ---------------------------------------------------------------- implant
export function implantCase(p: PlacedProp): THREE.Object3D {
  const g = glassCase(1.25, 0.82, 0.62, 0.78);
  const zc = -0.41;
  const implant = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.085, 0.36, 8, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xdff7f0, roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1, depthWrite: false }),
  );
  shell.rotation.z = Math.PI / 2;
  implant.add(shell);
  const core = glowMat(0x5ff0c8, 0.8, 0x0d3a30);
  const coreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.24, 6, 16), core);
  coreMesh.rotation.z = Math.PI / 2;
  implant.add(coreMesh);
  const gold = physical(0xd4b06a, 0.25, 0.6, { metalness: 0.9 });
  for (const x of [-0.17, 0.17]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), gold);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = x;
    implant.add(ring);
  }
  implant.add(box(0.08, 0.02, 0.05, lab().darkSteel, 0, 0.04, 0));
  implant.position.set(0, 1.12, zc);
  g.add(implant);
  // acrylic cradle and the grain of rice (real size)
  g.add(box(0.36, 0.12, 0.16, lab().glass, 0, 0.81, zc));
  g.add(sphere(0.02, physical(0xfaf6ec, 0.6, 0.2), 0.42, 0.83, zc + 0.12, 1.8, 0.8, 0.8));
  g.add(plaque(p, 0.5, 0.16));
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    implant.rotation.y = ti * 0.5;
    implant.rotation.x = Math.sin(ti * 0.7) * 0.25;
    core.emissiveIntensity = 0.7 + Math.sin(ti * 2.4) * 0.25;
  };
  return g;
}

// ---------------------------------------------------------------- translation station
export function translationStation(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = bench(1.9, 0.62);
  const items = exhibitContent('al-station')?.items ?? [];
  let cur = items[0];
  const screen = liveScreen(0.95, 0.56, [380, 224], (x, w, h, t) => VISUALS.signal(x, w, h, t, cur?.id, cur?.quote));
  const mon = monitor(0.95, 0.56, 1.3, -0.36, screen.mesh);
  mon.position.x = -0.2;
  g.add(mon);
  // sensor dish (directional microphone) and a paw-shaped pad
  g.add(cyl(0.05, 0.07, 0.03, m.darkSteel, 0.62, 0.82, -0.3, 16));
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), m.labWhite);
  dish.rotation.x = -1.1;
  dish.position.set(0.62, 0.98, -0.3);
  g.add(dish);
  g.add(cyl(0.012, 0.012, 0.14, m.darkSteel, 0.62, 0.84, -0.3, 8));
  g.add(plaque(p, 0.86, 0.16));
  listen(p, (e) => {
    if (e.type === 'select') cur = items.find((i) => i.id === e.item) ?? cur;
  });
  let k = 0;
  g.userData.animate = (t: number) => {
    // cycles through the signals on its own when nobody is choosing
    const auto = Math.floor(idle(t) / 6) % Math.max(1, items.length);
    if (auto !== k) {
      k = auto;
      if (!document.querySelector('.exhibit')) cur = items[k];
    }
    screen.update(t);
  };
  return g;
}

// ---------------------------------------------------------------- the animals
interface Animal {
  group: THREE.Group;
  head: THREE.Group;
  tail: THREE.Group;
  eyes: THREE.Mesh[];
  ears: THREE.Mesh[];
}

function eye(x: number, y: number, z: number, r: number): THREE.Mesh {
  const e = sphere(r, physical(0x1a1a1a, 0.15, 1), x, y, z, 1, 1.15, 0.6);
  e.add(sphere(r * 0.35, new THREE.MeshBasicMaterial({ color: 0xffffff }), r * 0.3, r * 0.35, r * 0.75));
  return e;
}

function cat(): Animal {
  const fur = physical(0xe0904a, 0.7, 0.1);
  const white = physical(0xf5ecdc, 0.75, 0.1);
  const pink = physical(0xf2a0a8, 0.5, 0.2);
  const group = new THREE.Group();
  group.add(sphere(0.2, fur, 0, 0.2, 0, 0.95, 1.05, 1.15));
  group.add(sphere(0.12, white, 0, 0.18, 0.15, 1, 1.2, 0.7));
  for (const sx of [-1, 1]) group.add(sphere(0.06, white, sx * 0.07, 0.03, 0.18, 1, 0.7, 1.3));
  const head = new THREE.Group();
  head.add(sphere(0.145, fur, 0, 0, 0, 1.08, 0.95, 1));
  head.add(sphere(0.07, white, 0, -0.05, 0.1, 1.3, 0.8, 0.8));
  head.add(sphere(0.018, pink, 0, -0.02, 0.15));
  const ears: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), fur);
    ear.position.set(sx * 0.085, 0.13, 0);
    ear.rotation.z = -sx * 0.25;
    head.add(ear);
    ears.push(ear);
  }
  // tabby stripes
  for (let i = 0; i < 3; i++) head.add(box(0.012, 0.01, 0.06, physical(0xb5652a, 0.8, 0), (i - 1) * 0.03, 0.12, 0.02));
  const eyes = [eye(-0.055, 0.025, 0.115, 0.026), eye(0.055, 0.025, 0.115, 0.026)];
  eyes.forEach((e) => head.add(e));
  for (const sx of [-1, 1])
    for (const dy of [-0.01, 0.015]) {
      const wh = box(0.12, 0.003, 0.003, white, sx * 0.1, -0.04 + dy, 0.12);
      wh.rotation.z = sx * dy * 6;
      head.add(wh);
    }
  head.position.set(0, 0.45, 0.08);
  group.add(head);
  const tail = new THREE.Group();
  tail.add(tube([[0, 0, 0], [0.12, 0.02, -0.05], [0.24, 0.1, 0.02], [0.28, 0.24, 0.1]], 0.03, fur, 20));
  tail.position.set(0.12, 0.08, -0.12);
  group.add(tail);
  return { group, head, tail, eyes, ears };
}

function dog(): Animal {
  const fur = physical(0xa8703f, 0.75, 0.1);
  const cream = physical(0xf0dcc0, 0.8, 0.1);
  const dark = physical(0x5a3a22, 0.7, 0.1);
  const group = new THREE.Group();
  group.add(sphere(0.22, fur, 0.08, 0.24, 0, 1.55, 0.85, 0.9));
  group.add(sphere(0.12, cream, -0.16, 0.2, 0.12, 1, 0.9, 0.8));
  // legs: front paws stretched forward, back legs folded
  for (const sz of [-1, 1]) {
    group.add(sphere(0.07, cream, -0.36, 0.06, sz * 0.1 + 0.05, 1.8, 0.6, 0.8));
    group.add(sphere(0.11, fur, 0.32, 0.12, sz * 0.14, 1.2, 0.8, 0.7));
  }
  const head = new THREE.Group();
  head.add(sphere(0.15, fur, 0, 0, 0, 1, 0.95, 1));
  head.add(sphere(0.08, cream, -0.02, -0.05, 0.12, 1, 0.75, 1.2));
  head.add(sphere(0.03, physical(0x1a1a1a, 0.2, 1), -0.02, -0.02, 0.22));
  const ears: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const ear = sphere(0.07, dark, sx * 0.13, -0.02, -0.01, 0.45, 1.3, 0.8);
    ear.rotation.z = sx * 0.25;
    head.add(ear);
    ears.push(ear);
  }
  const eyes = [eye(-0.06, 0.04, 0.12, 0.026), eye(0.05, 0.04, 0.125, 0.026)];
  eyes.forEach((e) => head.add(e));
  head.position.set(-0.3, 0.45, 0.06);
  group.add(head);
  const tail = new THREE.Group();
  tail.add(tube([[0, 0, 0], [0.12, 0.08, 0], [0.2, 0.18, 0.02]], 0.03, fur, 16));
  tail.position.set(0.4, 0.26, 0);
  group.add(tail);
  return { group, head, tail, eyes, ears };
}

function animalBuilder(kind: 'cat' | 'dog') {
  return (p: PlacedProp): THREE.Object3D => {
    const m = lab();
    const g = new THREE.Group();
    const zc = kind === 'cat' ? -0.38 : -0.42;
    if (kind === 'cat') {
      // a low wooden cat platform with a cushion
      g.add(box(0.9, 0.28, 0.66, m.wood, 0, 0, zc, 0.04));
      g.add(cyl(0.3, 0.32, 0.1, m.fabric, 0, 0.28, zc, 28));
    } else {
      g.add(box(1.3, 0.06, 0.78, physical(0x7d8fb0, 0.95, 0), 0, 0, zc, 0.03));
      g.add(box(0.2, 0.08, 0.08, physical(0xd94f4f, 0.6, 0.2), 0.52, 0.06, zc + 0.26, 0.03));
    }
    const a = kind === 'cat' ? cat() : dog();
    a.group.position.set(0, kind === 'cat' ? 0.38 : 0.06, zc);
    if (kind === 'cat') a.group.rotation.y = -0.35;
    g.add(a.group);
    const say = bubble();
    say.sprite.position.set(0, kind === 'cat' ? 1.55 : 1.25, zc);
    g.add(say.sprite);
    g.add(plaque(p, kind === 'cat' ? 0.55 : 0.6, 0.16, 0.5));
    const item = exhibitContent('al-animals')?.items?.find((i) => i.id === kind);
    let excited = 0;
    let lookAt = 0;
    listen(p, (e) => {
      if (e.type === 'select') lookAt = e.item === kind ? 6 : 0;
      if (e.type === 'action' && e.item === kind && item?.quote) {
        say.say(item.quote, 7);
        excited = 7;
      }
    });
    let last = 0;
    g.userData.animate = (t: number) => {
      const dt = Math.min(0.1, t - last);
      last = t;
      excited = Math.max(0, excited - dt);
      lookAt = Math.max(0, lookAt - dt);
      const ti = idle(t);
      const ex = excited > 0;
      a.group.scale.y = 1 + Math.sin(ti * 2.2) * 0.015; // breathing
      if (kind === 'cat') {
        a.tail.rotation.y = Math.sin(ti * (ex ? 3 : 1.1)) * (ex ? 0.5 : 0.25);
        a.head.rotation.y = lookAt > 0 || ex ? 0.35 : Math.sin(ti * 0.35) * 0.6;
        a.ears.forEach((e, i) => (e.rotation.x = ex ? -0.2 : Math.sin(ti * 0.9 + i) * 0.08));
        // slow blink: trust
        const blink = (ti % 4.5) > 4.2 ? 0.15 : 1;
        a.eyes.forEach((e) => (e.scale.y = 1.15 * blink));
      } else {
        a.tail.rotation.x = Math.sin(ti * (ex ? 18 : 5)) * (ex ? 0.6 : 0.25);
        a.head.rotation.z = ex ? Math.sin(t * 3) * 0.15 : Math.sin(ti * 0.5) * 0.08;
        a.head.position.y = 0.45 + (ex ? 0.08 + Math.abs(Math.sin(t * 4)) * 0.03 : 0);
        a.head.rotation.y = lookAt > 0 || ex ? 0.5 : 0.2;
        a.ears.forEach((e, i) => (e.rotation.x = ex ? Math.sin(t * 8 + i) * 0.2 : 0));
      }
      say.update(t);
    };
    return g;
  };
}
export const catPlatform = animalBuilder('cat');
export const dogMat = animalBuilder('dog');

// ---------------------------------------------------------------- archives kiosk
export function archiveKiosk(p: PlacedProp): THREE.Object3D {
  const ex = exhibitContent('al-archive');
  const items = ex?.items ?? [];
  let selected = '';
  listen(p, (e) => {
    if (e.type === 'select' && e.item) selected = e.item;
    if (e.type === 'close') selected = '';
  });
  const screen = liveScreen(0.92, 0.6, [368, 240], (x, w, h, t) => {
    x.fillStyle = '#142a26';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#9fe8c8';
    x.font = `800 ${fit(x, (ex?.name ?? '').toUpperCase(), w - 24, 22, SANS, '800')}px ${SANS}`;
    x.fillText((ex?.name ?? '').toUpperCase(), 12, 30);
    items.forEach((it, i) => {
      const y = 62 + i * 56;
      const on = it.id === selected || (!selected && Math.floor(t / 4) % items.length === i);
      x.fillStyle = on ? '#3fae98' : '#1e3a35';
      x.fillRect(12, y, w - 24, 46);
      x.fillStyle = on ? '#06201b' : '#d6efe6';
      x.font = `600 ${fit(x, it.name, w - 70, 17, SANS, '600')}px ${SANS}`;
      x.fillText(it.name, 50, y + 29);
      x.beginPath();
      x.moveTo(24, y + 14);
      x.lineTo(40, y + 23);
      x.lineTo(24, y + 32);
      x.fill();
    });
  });
  const g = monitor(0.92, 0.6, 1.25, -0.2, screen.mesh);
  g.add(box(0.5, 0.05, 0.36, lab().darkSteel, 0, 0, -0.2));
  g.add(plaque(p, 0.5, 0.1, 0.5));
  g.userData.animate = (t: number) => screen.update(t);
  return g;
}

// ---------------------------------------------------------------- veterinary desk
export function vetDesk(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = bench(1.62, 0.66);
  const top = 0.82;
  // clipboard with the file
  g.add(box(0.3, 0.015, 0.4, physical(0x8a6a4a, 0.7, 0), -0.4, top, -0.32, 0.01));
  g.add(box(0.26, 0.006, 0.34, m.paper, -0.4, top + 0.015, -0.3));
  g.add(box(0.1, 0.03, 0.03, m.steel, -0.4, top + 0.015, -0.49));
  // stethoscope
  const steth = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.01, 8, 30, Math.PI * 1.5), m.rubber);
  steth.rotation.x = -Math.PI / 2;
  steth.position.set(0.05, top + 0.012, -0.25);
  g.add(steth);
  g.add(cyl(0.03, 0.03, 0.015, m.steel, 0.14, top, -0.18, 16));
  // X-ray light panel (a paw)
  const xray = liveScreen(0.62, 0.48, [248, 192], (x, w, h) => {
    x.fillStyle = '#0d1a22';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(220,240,255,0.85)';
    x.fillStyle = 'rgba(220,240,255,0.75)';
    x.lineWidth = 7;
    x.lineCap = 'round';
    const cx = w / 2;
    for (const [dx, a] of [[-42, -0.3], [-14, -0.1], [14, 0.1], [42, 0.3]] as const) {
      x.beginPath();
      x.moveTo(cx + dx * 0.4, 150);
      x.lineTo(cx + dx, 92);
      x.lineTo(cx + dx + Math.sin(a) * 30, 52);
      x.stroke();
    }
    x.beginPath();
    x.ellipse(cx, 165, 34, 16, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#ff8fa3';
    x.beginPath();
    x.arc(cx - 42 + Math.sin(-0.3) * 30, 52, 9, 0, Math.PI * 2);
    x.fill();
  }, 1.3);
  const panel = monitor(0.62, 0.48, 1.28, -0.5, xray.mesh);
  panel.position.x = 0.45;
  g.add(panel);
  g.add(plaque(p, 0.82, 0.16));
  return g;
}

// ---------------------------------------------------------------- charter
export function animalCharter(p: PlacedProp): THREE.Object3D {
  const ex = exhibitContent('al-charter');
  const rules = (ex?.document?.paragraphs ?? []).slice(0, 3).map((r) => r.replace(/\s*\(.*?\)/g, ''));
  const g = infoBoard(1.15, 1.25, (x, w) => {
    textBlock(x, w, (ex?.name ?? '').toUpperCase(), rules, '#4f8a3c', 66);
    // paw
    x.fillStyle = '#7fb36a';
    const cx = w - 70;
    x.beginPath();
    x.ellipse(cx, 40, 16, 13, 0, 0, Math.PI * 2);
    x.fill();
    for (const [dx, dy] of [[-18, -16], [-6, -24], [6, -24], [18, -16]])
      x.beginPath(), x.arc(cx + dx, 40 + dy, 6, 0, Math.PI * 2), x.fill();
  }, '#7fb36a');
  g.add(plaque(p, 0.5, 0.1, 0.5));
  return g;
}
