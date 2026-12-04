/**
 * Builds the museum's architecture in 3D from the same Tiled map as the server:
 *  - floors: one quad per walkable tile, textured with its area's `floor` style;
 *  - walls: every solid tile near a floor becomes a block. Walls whose face looks
 *    towards the camera's side (a floor lies just north of them) are cut low, like
 *    a dollhouse, so they never hide the visitors; the others are full height and
 *    show the `wall` style of the area they face.
 * 1 world unit = 1 tile (32 map px). x = east, z = south, y = up.
 * Edit the walls in Tiled (collision layer): the 3D follows.
 */
import * as THREE from 'three';
import { roomAt, type CollisionGrid, type RoomArea } from '@museum/shared';
import { FLOOR_REP, WALL_H, type Surface, type SurfaceLib } from './textures';

/** Height of the cut walls on the camera side. */
export const LOW_WALL_H = 0.3;
/** Solid tiles farther than this from any floor are not drawn (the dark outside). */
const WALL_REACH = 2;
/** A wall is cut low when a floor lies this many tiles (or fewer) north of it. */
const CUT_REACH = 3;

class QuadBatch {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  idx: number[] = [];

  /** Quad from origin o, along r (right) and u (up), normal = r x u. uvOf gives each corner's uv. */
  add(o: THREE.Vector3, r: THREE.Vector3, u: THREE.Vector3, uvOf: (p: THREE.Vector3) => [number, number]): void {
    const n = new THREE.Vector3().crossVectors(r, u).normalize();
    const base = this.pos.length / 3;
    const corners = [o.clone(), o.clone().add(r), o.clone().add(r).add(u), o.clone().add(u)];
    for (const p of corners) {
      this.pos.push(p.x, p.y, p.z);
      this.nrm.push(n.x, n.y, n.z);
      this.uv.push(...uvOf(p));
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export function surfaceMaterial(s: Surface): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map: s.map,
    normalMap: s.normalMap ?? null,
    roughness: s.roughness,
    metalness: s.metalness,
  });
  if (s.normalMap) m.normalScale.setScalar(s.normalScale ?? 1);
  if (s.emissiveMap) {
    m.emissiveMap = s.emissiveMap;
    m.emissive = new THREE.Color(s.emissive ?? 0xffffff);
    m.emissiveIntensity = s.emissiveIntensity ?? 1;
  }
  return m;
}

export interface World3D {
  group: THREE.Group;
  /** Animated surfaces (ocean caustics…). */
  update(timeSec: number): void;
}

export function buildWorld3D(grid: CollisionGrid, rooms: RoomArea[], lib: SurfaceLib): World3D {
  const T = grid.tileSize;
  const W = grid.width;
  const H = grid.height;
  const group = new THREE.Group();
  group.name = 'architecture';

  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;
  const solid = (x: number, y: number) => !inside(x, y) || grid.solid[y * W + x] === 1;
  const areaOf = (x: number, y: number) => roomAt(rooms, x * T + T / 2, y * T + T / 2);

  // ---------------------------------------------------------------- which solid tiles are walls, and how tall
  const isWall = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!solid(x, y)) continue;
      let near = false;
      for (let dy = -WALL_REACH; dy <= WALL_REACH && !near; dy++)
        for (let dx = -WALL_REACH; dx <= WALL_REACH; dx++)
          if (inside(x + dx, y + dy) && !solid(x + dx, y + dy)) {
            near = true;
            break;
          }
      if (near) isWall[y * W + x] = 1;
    }
  const touchesFloor = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) if (inside(x + dx, y + dy) && !solid(x + dx, y + dy)) return true;
    return false;
  };
  const height = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!isWall[y * W + x]) continue;
      let cut = false;
      for (let k = 1; k <= CUT_REACH; k++) {
        if (!inside(x, y - k)) break;
        if (!solid(x, y - k)) {
          cut = true;
          break;
        }
      }
      height[y * W + x] = cut ? LOW_WALL_H : WALL_H;
      // a cut wall not touching any floor would only be a dark slab: leave it outside
      if (cut && !touchesFloor(x, y)) isWall[y * W + x] = 0;
    }
  const wallH = (x: number, y: number) => (inside(x, y) && isWall[y * W + x] ? height[y * W + x] : 0);

  // ---------------------------------------------------------------- floors (one batch per style)
  const floorBatches = new Map<string, QuadBatch>();
  const planar = (rep: number) => (p: THREE.Vector3): [number, number] => [p.x / rep, -p.z / rep];
  const R = new THREE.Vector3(1, 0, 0);
  const UP_N = new THREE.Vector3(0, 0, -1);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (solid(x, y)) continue;
      const style = areaOf(x, y)?.floor ?? 'terrazzo';
      let b = floorBatches.get(style);
      if (!b) floorBatches.set(style, (b = new QuadBatch()));
      b.add(new THREE.Vector3(x, 0, y + 1), R, UP_N, planar(FLOOR_REP));
    }
  const animated: THREE.Texture[] = [];
  for (const [style, b] of floorBatches) {
    const s = lib.floor(style);
    const mesh = new THREE.Mesh(b.geometry(), surfaceMaterial(s));
    mesh.receiveShadow = true;
    mesh.name = `floor-${style}`;
    group.add(mesh);
    if (s.emissiveMap) animated.push(s.emissiveMap);
  }

  // ---------------------------------------------------------------- walls
  const wallBatches = new Map<string, QuadBatch>();
  const batch = (key: string) => {
    let b = wallBatches.get(key);
    if (!b) wallBatches.set(key, (b = new QuadBatch()));
    return b;
  };
  /** Side faces: u runs along the face (world units / rep), v = height / WALL_H. */
  const sideUv = (rHat: THREE.Vector3, rep: number) => (p: THREE.Vector3): [number, number] => [
    p.dot(rHat) / rep,
    p.y / WALL_H,
  ];
  const RIM = 0.07;
  const noUv = (): [number, number] => [0, 0];
  /** Thin strip on the top face of wall tile (x, y), along its edge towards (dx, dy). */
  function addRim(x: number, y: number, h: number, dx: number, dy: number): void {
    const yy = h + 0.004;
    const b = batch('rim');
    if (dy === 1) b.add(new THREE.Vector3(x, yy, y + 1), R, new THREE.Vector3(0, 0, -RIM), noUv);
    else if (dy === -1) b.add(new THREE.Vector3(x, yy, y + RIM), R, new THREE.Vector3(0, 0, -RIM), noUv);
    else if (dx === 1) b.add(new THREE.Vector3(x + 1 - RIM, yy, y + 1), new THREE.Vector3(RIM, 0, 0), UP_N, noUv);
    else b.add(new THREE.Vector3(x, yy, y + 1), new THREE.Vector3(RIM, 0, 0), UP_N, noUv);
  }
  const DIRS = [
    // neighbour offset, face origin offset (from tile x,y), right vector
    { dx: 0, dy: 1, o: [0, 1], r: [1, 0, 0] }, // south face (towards the camera)
    { dx: 0, dy: -1, o: [1, 0], r: [-1, 0, 0] }, // north face
    { dx: 1, dy: 0, o: [1, 1], r: [0, 0, -1] }, // east face
    { dx: -1, dy: 0, o: [0, 0], r: [0, 0, 1] }, // west face
  ] as const;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!isWall[y * W + x]) continue;
      const h = height[y * W + x];
      batch('cap').add(new THREE.Vector3(x, h, y + 1), R, UP_N, planar(lib.cap.rep));
      for (const d of DIRS) {
        // outline: a light edge on top of the wall wherever a face shows below it
        if (wallH(x + d.dx, y + d.dy) < h) addRim(x, y, h, d.dx, d.dy);
        const nx = x + d.dx;
        const ny = y + d.dy;
        let from = 0;
        let style: string;
        if (inside(nx, ny) && !solid(nx, ny)) {
          style = areaOf(nx, ny)?.wall ?? 'exterior';
        } else {
          const nh = wallH(nx, ny);
          if (nh >= h) continue;
          from = nh;
          style = nh > 0 ? 'cap' : 'exterior';
        }
        const rHat = new THREE.Vector3(...d.r);
        const surf = style === 'cap' ? lib.cap : lib.wall(style);
        batch(style).add(
          new THREE.Vector3(x + d.o[0], from, y + d.o[1]),
          rHat,
          new THREE.Vector3(0, h - from, 0),
          style === 'cap' ? (p) => [p.dot(rHat) / surf.rep, p.y / surf.rep] : sideUv(rHat, surf.rep),
        );
      }
    }
  for (const [style, b] of wallBatches) {
    if (style === 'rim') {
      const mesh = new THREE.Mesh(b.geometry(), lib.rim);
      mesh.receiveShadow = true;
      mesh.name = 'wall-rims';
      group.add(mesh);
      continue;
    }
    const s = style === 'cap' ? lib.cap : lib.wall(style);
    const mesh = new THREE.Mesh(b.geometry(), surfaceMaterial(s));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = `wall-${style}`;
    group.add(mesh);
    if (s.emissiveMap && style !== 'aquarium' && style !== 'sas') animated.push(s.emissiveMap);
  }

  // ---------------------------------------------------------------- the dark outside
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(W + 80, H + 80),
    new THREE.MeshBasicMaterial({ color: 0x0b1620 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(W / 2, -0.02, H / 2);
  ground.name = 'outside';
  group.add(ground);

  return {
    group,
    update(t: number) {
      // slow drifting caustics under the glass floor
      for (const tx of animated) tx.offset.set(Math.sin(t * 0.21) * 0.05 + t * 0.012, Math.cos(t * 0.17) * 0.05 + t * 0.008);
    },
  };
}
