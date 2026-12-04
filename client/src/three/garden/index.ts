/**
 * Memorial garden « L'héritage des vies »: 3D models (all procedural, except the portraits,
 * which are the SVG files the exhibits point at: shared/content/exhibits.json → image.src).
 *
 * Mood (plan doc): calm, vegetation, water, evening light, no macabre symbol. Stelae are pale
 * rounded stones with a soft screen, flowers at their foot; the pool has water lilies and small
 * floating lights.
 *
 * Local frame: origin = the prop's map point (bottom-centre of the footprint), +z = south/front,
 * 1 unit = 1 tile. Animations are time-based (see three/tech/common.ts).
 */
import * as THREE from 'three';
import { exhibitContent, type PlacedProp } from '@museum/shared';
import { SANS, SERIF, box, canvasTexture, cyl, fit, panel, wrapLines, type Builder } from '../props';
import { approach, clock, glowMat, idle, listen } from '../tech/common';

let M: ReturnType<typeof makeMaterials> | null = null;
function makeMaterials() {
  const std = (color: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  return {
    stone: std(0xe6ddcc, 0.78),
    stoneD: std(0xb9ad98, 0.85),
    moss: std(0x6f8f55, 0.95),
    bark: std(0x6b4d36, 0.9),
    leaf: new THREE.MeshStandardMaterial({ color: 0x7f9c68, roughness: 0.85, flatShading: true }),
    leafD: new THREE.MeshStandardMaterial({ color: 0x5f7f4f, roughness: 0.85, flatShading: true }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x2f5f73, roughness: 0.08, metalness: 0.1, clearcoat: 0.2, envMapIntensity: 0.6 }),
    pad: std(0x4f8a4a, 0.7),
    wood: std(0x8a6446, 0.7),
    bronze: std(0x9a7a4a, 0.45, 0.6),
  };
}
const mats = () => (M ??= makeMaterials());

const FLOWERS = [0xb7a3ea, 0xf3efe6, 0xe9b8c8, 0xf2d27a];

/** A small bed of flowers (stems + coloured heads) centred on (x, z). */
function flowerBed(w: number, d: number, x: number, z: number, seed: number): THREE.Group {
  const g = new THREE.Group();
  const stem = mats().leafD;
  const heads = FLOWERS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 14; i++) {
    const fx = x + (rnd() - 0.5) * w;
    const fz = z + (rnd() - 0.5) * d;
    const h = 0.12 + rnd() * 0.14;
    g.add(cyl(0.008, 0.008, h, stem, fx, 0, fz, 4));
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035 + rnd() * 0.02, 0), heads[i % heads.length]);
    head.position.set(fx, h + 0.02, fz);
    g.add(head);
  }
  return g;
}

/** Stone slab with a rounded top, w wide, h tall, d deep, standing on y = 0, centred on z. */
function roundedSlab(w: number, h: number, d: number, mat: THREE.Material, z: number): THREE.Mesh {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 24 });
  geo.translate(0, 0, -d / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = z;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Loads a picture (SVG/PNG/JPG under client/public) into a material once it is ready. */
function loadInto(mat: THREE.MeshStandardMaterial, url: string): void {
  new THREE.TextureLoader().load(
    url,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      mat.map = tex;
      mat.emissiveMap = tex;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
    },
    undefined,
    () => console.warn('[3d] missing garden picture', url),
  );
}

/** Memorial stele: rounded stone, a soft screen with the portrait, the name engraved below. */
const stele: Builder = (p: PlacedProp) => {
  const m = mats();
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const [name, years] = (ex?.name ?? p.title ?? '').split(' · ');
  const g = new THREE.Group();
  const zc = -0.5;
  // plinth with moss and flowers
  g.add(box(1.36, 0.14, 0.74, m.stoneD, 0, 0, zc + 0.05, 0.04));
  g.add(box(1.3, 0.02, 0.2, m.moss, 0, 0.14, zc + 0.3));
  g.add(flowerBed(1.1, 0.16, 0, zc + 0.31, name.length));
  // stone
  const W = 1.08;
  const H = 1.72;
  const slab = roundedSlab(W, H, 0.2, m.stone, zc - 0.1);
  slab.position.y = 0.14;
  g.add(slab);
  // screen: portrait (4:5), glowing softly
  const sw = 0.62;
  const sh = sw * 1.25;
  const sy = 0.14 + 0.62;
  g.add(box(sw + 0.06, sh + 0.06, 0.03, m.bronze, 0, sy - 0.03, zc + 0.005, 0.01));
  const screen = new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.28 });
  screen.userData.keep = true;
  if (ex?.image?.src) loadInto(screen, ex.image.src);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screen);
  face.position.set(0, sy + sh / 2, zc + 0.024);
  g.add(face);
  // engraved name + years
  const tex = canvasTexture(512, 150, (x, w, h) => {
    x.fillStyle = '#e6ddcc';
    x.fillRect(0, 0, w, h);
    x.textAlign = 'center';
    x.fillStyle = '#5a4b3a';
    x.font = `700 ${fit(x, name, w - 30, 54, SERIF, '700')}px ${SERIF}`;
    x.fillText(name, w / 2, 66);
    x.fillStyle = '#7d6c56';
    x.font = `400 36px ${SERIF}`;
    x.fillText(years ?? '', w / 2, 118);
  });
  const plate = panel(0.7, 0.2, tex, 0, { roughness: 0.9 });
  plate.position.set(0, 0.14 + 0.38, zc + 0.005);
  g.add(plate);
  // a thin warm line of light at the foot of the stone (brighter while its panel is open)
  const glow = glowMat(0xffd9a0, 0.5, 0x5a4630);
  const line = box(0.9, 0.015, 0.015, glow, 0, 0.15, zc + 0.02);
  g.add(line);
  let open = false;
  let lvl = 0;
  const tick = clock();
  listen(p, (e) => {
    open = e.type !== 'close';
  });
  g.userData.animate = (t: number) => {
    lvl = approach(lvl, open ? 1 : 0, 3, tick(t));
    screen.emissiveIntensity = 0.28 + lvl * 0.3;
    glow.emissiveIntensity = 0.5 + lvl * 0.8 + Math.sin(idle(t) * 1.2) * 0.08;
  };
  return g;
};

/** The garden's message, engraved in a flat stone set in the lawn (visitors walk over it). */
const messageStone: Builder = (p: PlacedProp) => {
  const m = mats();
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const quote = /«([^»]+)»/.exec(ex?.label ?? '')?.[1]?.trim() ?? ex?.name ?? '';
  const g = new THREE.Group();
  const zc = -0.1;
  const slab = cyl(1, 1, 0.05, m.stone, 0, 0, 0, 48);
  slab.scale.set(1.9, 1, 0.62);
  slab.position.z = zc;
  slab.receiveShadow = true;
  g.add(slab);
  const tex = canvasTexture(1024, 330, (x, w, h) => {
    x.fillStyle = '#e6ddcc';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#3f3224';
    x.textAlign = 'center';
    x.font = `italic 600 46px ${SERIF}`;
    const lines = wrapLines(x, `« ${quote} »`, w - 150);
    lines.forEach((l, i) => x.fillText(l, w / 2, h / 2 - ((lines.length - 1) * 56) / 2 + i * 56 + 14));
  });
  const top = panel(3.1, 1.0, tex, 0, { roughness: 0.95, transparent: true, alphaMap: ellipseMask() });
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, 0.052, zc);
  g.add(top);
  return g;
};

let mask: THREE.Texture | null = null;
/** Soft elliptical mask, so the engraved text fades into the stone's edge. */
function ellipseMask(): THREE.Texture {
  return (mask ??= canvasTexture(256, 128, (x, w, h) => {
    const grd = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, '#fff');
    grd.addColorStop(0.75, '#fff');
    grd.addColorStop(1, '#000');
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    x.save();
    x.scale(1, h / w);
    x.fillStyle = grd;
    x.fillRect(0, 0, w, w);
    x.restore();
  }));
}

/** Wooden lectern with the consent charter. */
const charter: Builder = (p: PlacedProp) => {
  const m = mats();
  const ex = exhibitContent(String(p.props.exhibit ?? ''));
  const g = new THREE.Group();
  const zc = -0.2;
  g.add(box(0.5, 0.06, 0.32, m.stoneD, 0, 0, zc, 0.02));
  g.add(box(0.1, 0.8, 0.1, m.wood, 0, 0.06, zc, 0.02));
  const top = new THREE.Group();
  top.position.set(0, 0.9, zc);
  top.rotation.x = -0.55;
  top.add(box(0.98, 0.05, 0.62, m.wood, 0, -0.05, 0, 0.02));
  const lines = (ex?.document?.paragraphs ?? []).map((s) => s.replace(/^\d+\.\s*/, ''));
  const tex = canvasTexture(640, 400, (x, w, h) => {
    x.fillStyle = '#f2ead8';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#4b3b2a';
    x.textAlign = 'center';
    x.font = `700 40px ${SERIF}`;
    x.fillText(ex?.document?.title ?? ex?.name ?? '', w / 2, 56);
    x.textAlign = 'left';
    x.font = `400 21px ${SANS}`;
    let y = 100;
    lines.forEach((l, i) => {
      for (const [j, row] of wrapLines(x, l, w - 90).slice(0, 2).entries()) {
        x.fillText(j === 0 ? `${i + 1}.` : '', 26, y);
        x.fillText(row, 60, y);
        y += 26;
      }
      y += 8;
    });
  });
  const face = panel(0.9, 0.56, tex, 0, { roughness: 0.9 });
  face.rotation.x = -Math.PI / 2;
  face.position.set(0, 0.002, 0);
  top.add(face);
  g.add(top);
  return g;
};

/** Reflecting pool: stone rim, dark water, water lilies and small floating lights. */
const pond: Builder = () => {
  const m = mats();
  const g = new THREE.Group();
  const rx = 2.45;
  const rz = 0.9;
  const zc = -0.94;
  const rim = cyl(1, 1.04, 0.2, m.stone, 0, 0, zc, 64);
  rim.scale.set(rx, 1, rz);
  rim.castShadow = true;
  g.add(rim);
  const water = cyl(1, 1, 0.02, m.water, 0, 0.19, zc, 64);
  water.scale.set(rx - 0.12, 1, rz - 0.1);
  g.add(water);
  // lilies
  const flower = new THREE.MeshStandardMaterial({ color: 0xf1d9ea, roughness: 0.6 });
  const pads: [number, number, number][] = [
    [-1.5, -0.2, 0.22],
    [-1.1, 0.25, 0.16],
    [0.9, -0.3, 0.2],
    [1.6, 0.15, 0.18],
    [0.2, 0.42, 0.14],
  ];
  for (const [x, z, r] of pads) {
    const pad = cyl(r, r, 0.012, m.pad, x, 0.205, zc + z, 16);
    g.add(pad);
    if (r > 0.17) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), flower);
      f.position.set(x + 0.03, 0.25, zc + z);
      g.add(f);
    }
  }
  // floating lights, drifting slowly
  const lights: THREE.Mesh[] = [];
  const glow = glowMat(0xffd28a, 0.55, 0x5a4020);
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glow);
    lights.push(l);
    g.add(l);
  }
  g.userData.animate = (t: number) => {
    const ti = idle(t);
    lights.forEach((l, i) => {
      const a = ti * 0.06 + (i / lights.length) * Math.PI * 2;
      l.position.set(Math.cos(a) * (rx - 0.6) * (0.55 + 0.1 * (i % 2)), 0.25 + Math.sin(ti * 1.3 + i) * 0.015, zc + Math.sin(a) * (rz - 0.3) * 0.8);
    });
  };
  return g;
};

/** Olive-like tree in a stone ring; `variant: 'shrub'` = a low bush (south side: never hides visitors). */
const tree: Builder = (p: PlacedProp) => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.25;
  const shrub = p.props.variant === 'shrub';
  g.add(cyl(0.42, 0.46, 0.14, m.stoneD, 0, 0, zc, 20));
  g.add(cyl(0.36, 0.36, 0.02, m.moss, 0, 0.14, zc, 20));
  const seed = Math.round(p.x + p.y);
  const blobs: [number, number, number, number][] = shrub
    ? [
        [0, 0.36, 0, 0.36],
        [0.22, 0.3, 0.05, 0.26],
        [-0.22, 0.3, -0.04, 0.26],
      ]
    : [
        [0, 1.9, 0, 0.62],
        [0.42, 1.7, 0.1, 0.45],
        [-0.4, 1.75, -0.08, 0.48],
        [0.1, 2.25, -0.05, 0.42],
      ];
  if (!shrub) {
    const trunk = cyl(0.07, 0.11, 1.5, m.bark, 0, 0.14, zc, 8);
    trunk.rotation.z = 0.08;
    g.add(trunk);
    const branch = cyl(0.04, 0.06, 0.6, m.bark, 0.18, 1.2, zc, 6);
    branch.rotation.z = -0.6;
    g.add(branch);
  }
  blobs.forEach(([x, y, z, r], i) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), (i + seed) % 2 ? m.leaf : m.leafD);
    b.position.set(x, y, zc + z);
    b.castShadow = true;
    g.add(b);
  });
  if (shrub) g.add(flowerBed(0.7, 0.4, 0, zc + 0.3, seed));
  return g;
};

/** Low stone lantern with a warm frosted light. */
const lantern: Builder = () => {
  const m = mats();
  const g = new THREE.Group();
  const zc = -0.15;
  g.add(cyl(0.14, 0.17, 0.08, m.stoneD, 0, 0, zc, 12));
  g.add(cyl(0.07, 0.08, 0.36, m.stone, 0, 0.08, zc, 12));
  g.add(box(0.2, 0.18, 0.2, glowMat(0xffc878, 0.9, 0x6a5030), 0, 0.44, zc, 0.02));
  g.add(box(0.28, 0.05, 0.28, m.stoneD, 0, 0.62, zc, 0.02));
  return g;
};

export const GARDEN_MODELS: Record<string, Builder> = {
  garden_stele: stele,
  garden_message: messageStone,
  garden_charter: charter,
  garden_pond: pond,
  garden_tree: tree,
  garden_lantern: lantern,
};
