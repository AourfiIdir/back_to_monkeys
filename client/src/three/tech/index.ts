/**
 * 3D models of the Technology & Human Progress room (Lot 3, room 1), merged into MODELS by
 * three/props.ts. All models are procedural (three.js primitives + canvas textures):
 * they are working stand-ins, to be replaced by real models when the artists have them.
 */
import * as THREE from 'three';
import { roomContent, zoneContent, type PlacedProp } from '@museum/shared';
import { SANS, SERIF, canvasTexture, fit, panel, wrapLines, type Builder } from '../props';
import { archiveCabinet, cellBench, controlScreen, limitsPanel, organCase, printer } from './bioprint';
import { brainModel, dreamBed, dreamLibrary, dreamSafe, recordingStation, researchDesk } from './dreamvision';
import { animalCharter, archiveKiosk, catPlatform, dogMat, implantCase, translationStation, vetDesk } from './animalink';
import { dishTable, flavourLibrary, memoMachine, notebookTable, sensoryHelmet, tasteKiosk } from './memotaste';
import { ZONE_ACCENT, approach, box, clock, glowMat, lab, viewer } from './common';

const ZONE_NUMBER: Record<string, number> = { bioprint: 1, dreamvision: 2, animalink: 3, memotaste: 4 };

/** Lab doorway: two posts and a lintel sign (zone number, name, year), in the zone's colour. */
function labPortal(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const zone = String(p.props.zone ?? '');
  const z = zoneContent(zone);
  const accent = ZONE_ACCENT[zone] ?? '#3fae98';
  const g = new THREE.Group();
  const zc = -0.5;
  const postH = 1.55;
  const accentMat = glowMat(new THREE.Color(accent).getHex(), 0.9, new THREE.Color(accent).getHex());
  for (const sx of [-1, 1]) {
    g.add(box(0.14, postH, 0.3, m.labWhite, sx * 1.56, 0, zc, 0.03));
    g.add(box(0.03, postH - 0.2, 0.31, accentMat, sx * 1.49, 0.1, zc));
  }
  const tex = canvasTexture(900, 128, (x, w, h) => {
    x.fillStyle = '#f4f7f6';
    x.fillRect(0, 0, w, h);
    x.fillStyle = accent;
    x.fillRect(0, 0, 120, h);
    x.fillStyle = '#ffffff';
    x.font = `800 74px ${SANS}`;
    x.textAlign = 'center';
    x.fillText(String(ZONE_NUMBER[zone] ?? ''), 60, 92);
    x.textAlign = 'start';
    x.fillStyle = '#142635';
    const title = z?.title ?? zone;
    x.font = `800 ${fit(x, title, w - 340, 52, SANS, '800')}px ${SANS}`;
    x.fillText(title, 146, 66);
    x.fillStyle = '#5b6b75';
    x.font = `600 26px ${SANS}`;
    x.fillText(z?.subtitle ?? '', 148, 106);
    x.fillStyle = accent;
    x.font = `800 44px ${SERIF}`;
    x.textAlign = 'right';
    x.fillText(String(z?.year ?? ''), w - 24, 80);
  });
  // The lintel sign fades out while the visitor stands in the doorway or just inside the lab,
  // where the elevated camera would see it in front of them.
  const lintelMat = m.labWhite.clone();
  lintelMat.transparent = true;
  lintelMat.userData.keep = true;
  g.add(box(3.3, 0.42, 0.24, lintelMat, 0, postH, zc, 0.03));
  const face = panel(3.12, 0.36, tex, 0.35, { transparent: true });
  (face.material as THREE.Material).userData.keep = true;
  face.position.set(0, postH + 0.21, zc + 0.125);
  g.add(face);
  const px = p.x / 32;
  const pz = p.y / 32 + zc;
  const tick = clock();
  let alpha = 1;
  g.userData.animate = (t: number) => {
    const dx = Math.abs(viewer.x - px);
    const dz = pz - viewer.z; // > 0: the visitor is north of the sign (inside the lab)
    const hidden = dx < 2.2 && dz > -0.6 && dz < 3.2;
    alpha = approach(alpha, hidden ? 0.22 : 1, 8, tick(t));
    lintelMat.opacity = alpha;
    (face.material as THREE.Material).opacity = alpha;
    lintelMat.depthWrite = (face.material as THREE.Material).depthWrite = alpha > 0.98;
  };
  return g;
}

/** Glass panes on the low lab partitions: a window into each lab from the gallery. */
function glassPartition(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const n = Math.max(1, Number(p.props.tiles ?? 1));
  const g = new THREE.Group();
  const zc = -0.5;
  const pane = new THREE.Mesh(new THREE.BoxGeometry(n, 1.3, 0.03), m.glass);
  pane.position.set(0, 0.3 + 0.65, zc);
  pane.castShadow = false;
  g.add(pane);
  g.add(box(n, 0.04, 0.08, m.labGrey, 0, 1.6, zc));
  for (let i = 0; i <= n; i++) g.add(box(0.05, 1.3, 0.07, m.labGrey, -n / 2 + i, 0.3, zc));
  return g;
}

/** Layout of the room for the plan lectern (tiles, mirrors tools/art/map.mjs). */
const TECH_PLAN = {
  room: { x: 2, y: 24, w: 20, h: 24 },
  zones: [
    { id: 'dreamvision', x: 2, y: 24, w: 9, h: 10 },
    { id: 'bioprint', x: 12, y: 24, w: 10, h: 10 },
    { id: 'animalink', x: 2, y: 38, w: 9, h: 10 },
    { id: 'memotaste', x: 12, y: 38, w: 10, h: 10 },
  ],
  gallery: { x: 2, y: 34, w: 20, h: 4 },
  exit: { x: 22, y: 34, h: 4 },
};

/** Lectern with the room plan (the full interactive plan opens with E or P). */
function techPlan(p: PlacedProp): THREE.Object3D {
  const m = lab();
  const g = new THREE.Group();
  const zc = -0.2;
  const room = roomContent(String(p.props.room ?? 'tech'));
  const tex = canvasTexture(520, 560, (x, w, h) => {
    x.fillStyle = '#f4f7f6';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#142635';
    x.font = `800 ${fit(x, (room?.title ?? '').toUpperCase(), w - 40, 26, SANS, '800')}px ${SANS}`;
    x.fillText((room?.title ?? '').toUpperCase(), 20, 38);
    const R = TECH_PLAN.room;
    const s = Math.min((w - 60) / R.w, (h - 110) / R.h);
    const ox = 20;
    const oy = 60;
    const rect = (r: { x: number; y: number; w: number; h: number }) => [ox + (r.x - R.x) * s, oy + (r.y - R.y) * s, r.w * s, r.h * s] as const;
    x.fillStyle = '#dfe8e6';
    x.fillRect(...rect(TECH_PLAN.gallery));
    for (const zn of TECH_PLAN.zones) {
      const [zx, zy, zw, zh] = rect(zn);
      x.fillStyle = ZONE_ACCENT[zn.id] ?? '#3fae98';
      x.globalAlpha = 0.85;
      x.fillRect(zx + 3, zy + 3, zw - 6, zh - 6);
      x.globalAlpha = 1;
      x.fillStyle = '#ffffff';
      x.font = `800 44px ${SANS}`;
      x.textAlign = 'center';
      x.fillText(String(ZONE_NUMBER[zn.id]), zx + zw / 2, zy + zh / 2 - 6);
      const name = zoneContent(zn.id)?.title ?? zn.id;
      x.font = `700 ${fit(x, name, zw - 14, 22, SANS)}px ${SANS}`;
      x.fillText(name, zx + zw / 2, zy + zh / 2 + 26);
      x.textAlign = 'start';
    }
    // exit to the hall
    const [, ey] = rect({ x: 0, y: TECH_PLAN.exit.y, w: 0, h: 0 });
    x.fillStyle = '#142635';
    x.font = `700 18px ${SANS}`;
    x.textAlign = 'right';
    x.fillText('Hall →', w - 8, ey + (TECH_PLAN.exit.h * s) / 2 + 6);
    x.textAlign = 'start';
    // you are here
    const yx = ox + (p.x / 32 - R.x) * s;
    const yy = oy + (p.y / 32 - R.y) * s;
    x.fillStyle = '#d94f4f';
    x.beginPath();
    x.arc(yx, yy, 9, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#142635';
    x.font = `700 18px ${SANS}`;
    const here = 'Vous êtes ici';
    x.fillText(here, Math.min(w - x.measureText(here).width - 6, yx - 50), yy + 30);
    x.fillStyle = '#5b6b75';
    x.font = `600 17px ${SANS}`;
    wrapLines(x, 'E ou P : plan détaillé et accès direct aux laboratoires', w - 40).forEach((l, i) => x.fillText(l, 20, h - 30 + i * 20));
  });
  // lectern: steel column, slanted plan board
  g.add(box(0.7, 0.04, 0.34, m.darkSteel, 0, 0, zc, 0.01));
  g.add(box(0.12, 0.92, 0.12, m.steel, 0, 0.04, zc));
  const board = new THREE.Group();
  board.add(box(0.92, 0.04, 0.98, m.labWhite, 0, -0.04, 0, 0.015));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.92), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.2 }));
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.002;
  board.add(face);
  board.position.set(0, 1.02, zc);
  board.rotation.x = 0.62;
  g.add(board);
  return g;
}

export const TECH_MODELS: Record<string, Builder> = {
  // shared
  lab_portal: labPortal,
  glass_partition: glassPartition,
  tech_plan: techPlan,
  // 1. BioPrint 24
  bp_printer: printer,
  bp_screen: controlScreen,
  bp_cells: cellBench,
  bp_archive: archiveCabinet,
  bp_limits: limitsPanel,
  bp_organ: organCase,
  // 2. DreamVision
  dv_bed: dreamBed,
  dv_library: dreamLibrary,
  dv_station: recordingStation,
  dv_brain: brainModel,
  dv_safe: dreamSafe,
  dv_notebook: researchDesk,
  // 3. Animalink
  al_implant: implantCase,
  al_station: translationStation,
  al_cat: catPlatform,
  al_dog: dogMat,
  al_archive: archiveKiosk,
  al_vetfile: vetDesk,
  al_charter: animalCharter,
  // 4. MemoTaste
  mt_machine: memoMachine,
  mt_helmet: sensoryHelmet,
  mt_screen: tasteKiosk,
  mt_library: flavourLibrary,
  mt_dishes: dishTable,
  mt_notebooks: notebookTable,
};
