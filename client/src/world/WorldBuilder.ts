/**
 * Builds the static environment from the map: floors (per room style), wall faces
 * (solid tile with floor below), wall tops ("caps") and contact shadows.
 * Wall geometry comes from the collision layer, so editing collisions in Tiled
 * automatically redraws the walls.
 */
import Phaser from 'phaser';
import { roomAt, type CollisionGrid, type RoomArea } from '@museum/shared';
import { MANIFEST, TEX } from '../assets/manifest';
import { DEPTH } from './depth';

/** Rows of solid tiles shown as a wall face above a floor. */
const FACE_ROWS = 2;
/** Wall tops are drawn up to this many tiles away from any walkable tile. */
const CAP_REACH = 2;

export function buildWorld(scene: Phaser.Scene, grid: CollisionGrid, rooms: RoomArea[]): void {
  const T = grid.tileSize;
  const W = grid.width;
  const H = grid.height;
  const solid = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || grid.solid[y * W + x] === 1;

  // ---------------------------------------------------------------- floors
  for (const r of rooms) {
    const style = MANIFEST.floors[r.floor] ? r.floor : Object.keys(MANIFEST.floors)[0];
    const a = MANIFEST.floors[style];
    const key = TEX.floor(style);
    const ts = scene.add.tileSprite(r.x, r.y, r.width, r.height, key).setOrigin(0).setDepth(DEPTH.floor);
    const tex = scene.textures.getFrame(key);
    ts.setTileScale(a.width / tex.width, a.height / tex.height);
  }

  // ---------------------------------------------------------------- faces
  /** faceBottom[i] = row index of the face bottom covering tile i, or -1. */
  const faceBottom = new Int32Array(W * H).fill(-1);
  const faceStyle: string[] = new Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!solid(x, y) || solid(x, y + 1)) continue;
      const below = roomAt(rooms, x * T + T / 2, (y + 1) * T + T / 2);
      const style = below && MANIFEST.walls.faces[below.wall] ? below.wall : Object.keys(MANIFEST.walls.faces)[0];
      for (let k = 0; k < FACE_ROWS; k++) {
        const yy = y - k;
        if (yy < 0 || !solid(x, yy)) break;
        faceBottom[yy * W + x] = y;
        faceStyle[yy * W + x] = style;
      }
    }

  // runs of faces with same bottom row, same height and same style
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const i = y * W + x;
      if (faceBottom[i] !== y) {
        x++;
        continue;
      }
      const style = faceStyle[i];
      const height = faceHeight(x, y);
      let x2 = x + 1;
      while (x2 < W && faceBottom[y * W + x2] === y && faceStyle[y * W + x2] === style && faceHeight(x2, y) === height) x2++;
      const top = (y + 1 - height) * T;
      const key = TEX.face_(style);
      const tex = scene.textures.getFrame(key);
      const a = MANIFEST.walls.faces[style];
      scene.add
        .tileSprite(x * T, top, (x2 - x) * T, height * T, key)
        .setOrigin(0)
        .setTileScale(a.width / tex.width, a.height / tex.height)
        .setDepth((y + 1) * T);
      // soft shadow on the floor at the foot of the wall
      const cs = MANIFEST.walls.contactShadow;
      const csTex = scene.textures.getFrame(TEX.contactShadow);
      scene.add
        .tileSprite(x * T, (y + 1) * T, (x2 - x) * T, cs.height, TEX.contactShadow)
        .setOrigin(0)
        .setTileScale(cs.width / csTex.width, cs.height / csTex.height)
        .setDepth(DEPTH.contactShadow);
      x = x2;
    }
  }
  function faceHeight(x: number, yb: number): number {
    let h = 0;
    for (let k = 0; k < FACE_ROWS; k++) if (yb - k >= 0 && faceBottom[(yb - k) * W + x] === yb) h++;
    return h;
  }

  // ---------------------------------------------------------------- caps (wall tops)
  const near = (x: number, y: number) => {
    for (let dy = -CAP_REACH; dy <= CAP_REACH; dy++)
      for (let dx = -CAP_REACH; dx <= CAP_REACH; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        if (!solid(xx, yy) || faceBottom[yy * W + xx] >= 0) return true;
      }
    return false;
  };
  const capDepth = new Float64Array(W * H).fill(NaN);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!solid(x, y) || faceBottom[y * W + x] >= 0 || !near(x, y)) continue;
      // a cap directly above a face belongs to that wall: same depth as the face
      let d = y * T + 1;
      for (let yy = y + 1; yy < H && solid(x, yy); yy++) {
        const fb = faceBottom[yy * W + x];
        if (fb >= 0) {
          d = (fb + 1) * T;
          break;
        }
      }
      capDepth[y * W + x] = d;
    }
  const capTex = scene.textures.getFrame(TEX.cap);
  const ca = MANIFEST.walls.cap;
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const d = capDepth[y * W + x];
      if (Number.isNaN(d)) {
        x++;
        continue;
      }
      let x2 = x + 1;
      while (x2 < W && capDepth[y * W + x2] === d) x2++;
      scene.add
        .tileSprite(x * T, y * T, (x2 - x) * T, T, TEX.cap)
        .setOrigin(0)
        .setTileScale(ca.width / capTex.width, ca.height / capTex.height)
        .setDepth(d);
      x = x2;
    }
  }
}
