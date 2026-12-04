/**
 * Ambient particles that give each space its own atmosphere (purely decorative: they
 * float in the air, so they need no collisions and do not change gameplay):
 * dust in the light of the hall, rising sparks in Technology, fireflies in the forest,
 * bubbles in the ocean, warm dust in Culture, petals drifting down in the garden.
 * Keyed by the area's floor style (rooms layer of the map), so a new room with a known
 * floor gets its atmosphere for free.
 */
import * as THREE from 'three';
import type { RoomArea } from '@museum/shared';
import { radialTexture } from './textures';

type Motion = 'dust' | 'rise' | 'firefly' | 'bubble' | 'fall';

interface Style {
  color: number;
  /** Particles per tile of floor. */
  density: number;
  size: number;
  motion: Motion;
  opacity: number;
}

/** By floor style. */
const STYLES: Record<string, Style> = {
  terrazzo: { color: 0xfff1d0, density: 0.3, size: 0.2, motion: 'dust', opacity: 0.45 },
  labtile: { color: 0x9ff5df, density: 0.2, size: 0.2, motion: 'rise', opacity: 0.7 },
  moss: { color: 0xe6ff8a, density: 0.16, size: 0.34, motion: 'firefly', opacity: 0.95 },
  deck: { color: 0xfff1d0, density: 0.16, size: 0.18, motion: 'dust', opacity: 0.4 },
  ocean: { color: 0xc9f3ff, density: 0.22, size: 0.24, motion: 'bubble', opacity: 0.55 },
  culture: { color: 0xffd7a8, density: 0.22, size: 0.2, motion: 'dust', opacity: 0.45 },
  garden: { color: 0xe3d6ff, density: 0.16, size: 0.26, motion: 'fall', opacity: 0.8 },
};
const TOP = 2.6;

interface Cloud {
  points: THREE.Points;
  base: Float32Array;
  seed: Float32Array;
  motion: Motion;
  area: { x: number; z: number; w: number; d: number };
  mat: THREE.PointsMaterial;
  opacity: number;
}

export class Ambience {
  readonly group = new THREE.Group();
  private clouds: Cloud[] = [];

  constructor(rooms: RoomArea[]) {
    this.group.name = 'ambience';
    const tex = radialTexture(64, 0, [[0, 1], [0.35, 0.6], [1, 0]]);
    // zones replace their room (the nature room is entirely made of zones)
    const zoned = new Set(rooms.filter((r) => r.kind === 'zone').map((r) => r.roomId));
    for (const r of rooms) {
      if (r.kind === 'passage' || (r.kind === 'room' && zoned.has(r.roomId))) continue;
      const style = STYLES[r.floor];
      if (!style) continue;
      const area = { x: r.x / 32, z: r.y / 32, w: r.width / 32, d: r.height / 32 };
      const n = Math.round(area.w * area.d * style.density);
      const base = new Float32Array(n * 3);
      const seed = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        base[i * 3] = area.x + Math.random() * area.w;
        base[i * 3 + 1] = 0.2 + Math.random() * (TOP - 0.2);
        base[i * 3 + 2] = area.z + Math.random() * area.d;
        seed[i] = Math.random() * 1000;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(base.slice(), 3));
      const mat = new THREE.PointsMaterial({
        map: tex,
        color: style.color,
        size: style.size,
        sizeAttenuation: true,
        transparent: true,
        opacity: style.opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      this.group.add(points);
      this.clouds.push({ points, base, seed, motion: style.motion, area, mat, opacity: style.opacity });
    }
  }

  /** Animates only the spaces near the camera focus (world units). */
  update(t: number, focus: THREE.Vector3): void {
    for (const c of this.clouds) {
      const near =
        focus.x > c.area.x - 14 && focus.x < c.area.x + c.area.w + 14 && focus.z > c.area.z - 12 && focus.z < c.area.z + c.area.d + 12;
      c.points.visible = near;
      if (!near) continue;
      const pos = c.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const a = pos.array as Float32Array;
      const n = c.seed.length;
      for (let i = 0; i < n; i++) {
        const s = c.seed[i];
        const bx = c.base[i * 3];
        const by = c.base[i * 3 + 1];
        const bz = c.base[i * 3 + 2];
        let x = bx;
        let y = by;
        let z = bz;
        switch (c.motion) {
          case 'dust':
            x += Math.sin(t * 0.13 + s) * 0.35;
            y += Math.sin(t * 0.21 + s * 1.7) * 0.25;
            z += Math.cos(t * 0.11 + s * 0.7) * 0.35;
            break;
          case 'rise': {
            const k = (t * 0.12 + s) % 1;
            y = 0.1 + k * TOP;
            x += Math.sin(t * 0.8 + s) * 0.05;
            break;
          }
          case 'firefly':
            x += Math.sin(t * 0.45 + s) * 0.8;
            y = 0.35 + (by / TOP) * 1.4 + Math.sin(t * 0.9 + s * 2.1) * 0.25;
            z += Math.cos(t * 0.37 + s * 1.3) * 0.8;
            break;
          case 'bubble': {
            const k = (t * 0.09 + s) % 1;
            y = k * TOP;
            x += Math.sin(t * 2 + s) * 0.06;
            z += Math.cos(t * 1.7 + s) * 0.06;
            break;
          }
          case 'fall': {
            const k = (t * 0.05 + s) % 1;
            y = TOP - k * (TOP - 0.05);
            x += Math.sin(t * 0.7 + s) * 0.45;
            z += Math.cos(t * 0.5 + s) * 0.25;
            break;
          }
        }
        a[i * 3] = x;
        a[i * 3 + 1] = y;
        a[i * 3 + 2] = z;
      }
      pos.needsUpdate = true;
      // fireflies breathe
      if (c.motion === 'firefly') c.mat.opacity = c.opacity * (0.75 + Math.sin(t * 2.2) * 0.25);
    }
  }
}

// ====================================================================== ground cover
/** Floor style -> tufts per tile and colours (base -> tip). Walk-through, like real grass. */
const COVER: Record<string, { perTile: number; base: number; tip: number; height: number }> = {
  moss: { perTile: 1.4, base: 0x2f5a2a, tip: 0x9ccc65, height: 0.42 },
  garden: { perTile: 0.9, base: 0x4f7a43, tip: 0xb7a3ea, height: 0.36 },
};

/** One tuft: a few thin tapered blades, coloured from base to tip. */
function tuftGeometry(base: THREE.Color, tip: THREE.Color): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + i * 0.7;
    const lean = 0.12 + (i % 3) * 0.06;
    const h = 0.7 + ((i * 37) % 10) / 30;
    const r = 0.05;
    const cx = Math.cos(a) * 0.04;
    const cz = Math.sin(a) * 0.04;
    const px = Math.cos(a + Math.PI / 2) * r;
    const pz = Math.sin(a + Math.PI / 2) * r;
    pos.push(cx - px, 0, cz - pz, cx + px, 0, cz + pz, cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean);
    col.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Instanced grass / lavender tufts on soft floors. `avoid` = points (world units) kept
 * clear, e.g. props, so nothing grows through furniture.
 */
export function buildGroundCover(rooms: RoomArea[], avoid: { x: number; z: number }[]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'ground-cover';
  let seed = 12345;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // a room made of zones (Nature) is covered by its zones' own floors
  const zoned = new Set(rooms.filter((r) => r.kind === 'zone').map((r) => r.roomId));
  for (const [floor, c] of Object.entries(COVER)) {
    const areas = rooms.filter(
      (r) => r.floor === floor && r.kind !== 'passage' && !(r.kind === 'room' && zoned.has(r.roomId)),
    );
    const spots: THREE.Matrix4[] = [];
    for (const r of areas) {
      const x0 = r.x / 32;
      const z0 = r.y / 32;
      const w = r.width / 32;
      const d = r.height / 32;
      const n = Math.round(w * d * c.perTile);
      for (let i = 0; i < n; i++) {
        const x = x0 + 0.35 + rnd() * (w - 0.7);
        const z = z0 + 0.35 + rnd() * (d - 0.7);
        if (avoid.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 1.6)) continue;
        const s = c.height * (0.6 + rnd() * 0.7);
        spots.push(
          new THREE.Matrix4().compose(
            new THREE.Vector3(x, 0, z),
            new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2),
            new THREE.Vector3(s, s, s),
          ),
        );
      }
    }
    if (!spots.length) continue;
    const mesh = new THREE.InstancedMesh(
      tuftGeometry(new THREE.Color(c.base), new THREE.Color(c.tip)),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }),
      spots.length,
    );
    spots.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `cover-${floor}`;
    group.add(mesh);
  }
  return group;
}
