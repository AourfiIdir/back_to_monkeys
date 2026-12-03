#!/usr/bin/env node
/**
 * Generates:
 *   shared/maps/museum.tmj                      (Tiled JSON map, only if missing or --force)
 *   client/public/assets/tiles/tileset.png      (placeholder, only if missing or --force)
 *   client/public/assets/sprites/player.png     (placeholder, only if missing or --force)
 *   client/public/assets/sprites/exhibit.png    (placeholder, only if missing or --force)
 *
 * No dependencies: PNGs are encoded by hand with node:zlib.
 * Usage: node tools/generate-assets.mjs [--force] [--no-map]
 */
import { deflateSync } from 'node:zlib';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FORCE = process.argv.includes('--force');
const NO_MAP = process.argv.includes('--no-map');
const T = 16; // tile size

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(img) {
  const { w, h, px } = img;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- tiny canvas
const hex = (s, a = 255) => [
  parseInt(s.slice(1, 3), 16),
  parseInt(s.slice(3, 5), 16),
  parseInt(s.slice(5, 7), 16),
  a,
];
function image(w, h) {
  return { w, h, px: Buffer.alloc(w * h * 4) };
}
function set(img, x, y, c) {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  img.px[i] = c[0];
  img.px[i + 1] = c[1];
  img.px[i + 2] = c[2];
  img.px[i + 3] = c[3];
}
function rect(img, x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(img, x + i, y + j, c);
}
function writeAsset(rel, img) {
  const out = join(ROOT, rel);
  if (existsSync(out) && !FORCE) {
    console.log(`skip  ${rel} (exists, use --force to overwrite)`);
    return;
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, encodePNG(img));
  console.log(`write ${rel}`);
}

// ---------------------------------------------------------------- tileset
// 8 columns x 4 rows of 16px tiles. Index (0-based) -> Tiled gid = index + 1.
export const TILE = {
  FLOOR_LOBBY: 0,
  FLOOR_ENERGY: 1,
  FLOOR_HEALTH: 2,
  FLOOR_SPACE: 3,
  FLOOR_CRAZY: 4,
  DOOR: 5,
  WALL_FRONT: 6,
  WALL_TOP: 7,
  PEDESTAL: 8,
  CARPET: 9,
  COLLISION: 15,
};
const COLS = 8;
const ROWS = 4;

function drawTileset() {
  const img = image(COLS * T, ROWS * T);
  const at = (idx) => [(idx % COLS) * T, Math.floor(idx / COLS) * T];

  const checker = (idx, a, b) => {
    const [ox, oy] = at(idx);
    for (let y = 0; y < T; y++)
      for (let x = 0; x < T; x++) set(img, ox + x, oy + y, ((x >> 3) + (y >> 3)) % 2 ? a : b);
    // subtle grout lines
    rect(img, ox, oy, T, 1, hex('#000000', 40));
    rect(img, ox, oy, 1, T, hex('#000000', 40));
  };
  checker(TILE.FLOOR_LOBBY, hex('#d8cfc0'), hex('#cbbfae'));
  checker(TILE.FLOOR_ENERGY, hex('#f2d27a'), hex('#e6c266'));
  checker(TILE.FLOOR_HEALTH, hex('#a8e0c4'), hex('#96d3b5'));
  checker(TILE.FLOOR_CRAZY, hex('#c9a6e8'), hex('#b893db'));

  { // space floor: dark with a few "stars"
    const [ox, oy] = at(TILE.FLOOR_SPACE);
    rect(img, ox, oy, T, T, hex('#1e2347'));
    for (const [x, y] of [[3, 2], [11, 5], [6, 10], [13, 13], [1, 14]]) set(img, ox + x, oy + y, hex('#e8ecff'));
  }
  { // door threshold
    const [ox, oy] = at(TILE.DOOR);
    rect(img, ox, oy, T, T, hex('#8a5a3b'));
    for (let y = 2; y < T; y += 4) rect(img, ox + 1, oy + y, T - 2, 1, hex('#6e452b'));
  }
  { // wall front: bricks
    const [ox, oy] = at(TILE.WALL_FRONT);
    rect(img, ox, oy, T, T, hex('#6b6f86'));
    for (let row = 0; row < 4; row++) {
      rect(img, ox, oy + row * 4 + 3, T, 1, hex('#4a4d60'));
      const off = row % 2 ? 4 : 0;
      for (let x = off; x < T; x += 8) rect(img, ox + x, oy + row * 4, 1, 3, hex('#4a4d60'));
    }
    rect(img, ox, oy, T, 1, hex('#9a9fb8'));
  }
  { // wall top
    const [ox, oy] = at(TILE.WALL_TOP);
    rect(img, ox, oy, T, T, hex('#3a3d52'));
    rect(img, ox + 1, oy + 1, T - 2, T - 2, hex('#454962'));
  }
  { // pedestal
    const [ox, oy] = at(TILE.PEDESTAL);
    rect(img, ox, oy, T, T, hex('#d8cfc0'));
    rect(img, ox + 2, oy + 3, 12, 12, hex('#5c4a3a'));
    rect(img, ox + 2, oy + 3, 12, 3, hex('#8b7058'));
    rect(img, ox + 3, oy + 14, 10, 1, hex('#000000', 60));
  }
  { // carpet
    const [ox, oy] = at(TILE.CARPET);
    rect(img, ox, oy, T, T, hex('#a33a3a'));
    rect(img, ox, oy + 7, T, 2, hex('#c9a227'));
  }
  { // collision marker (only visible in Tiled, hidden in game)
    const [ox, oy] = at(TILE.COLLISION);
    rect(img, ox, oy, T, T, hex('#ff0000', 90));
    for (let i = 0; i < T; i++) {
      set(img, ox + i, oy + i, hex('#ff0000', 220));
      set(img, ox + T - 1 - i, oy + i, hex('#ff0000', 220));
    }
  }
  return img;
}

// ---------------------------------------------------------------- player sheet
// 4 columns (walk frames) x 4 rows (down, left, right, up), 16x16 frames.
// Drawn in light greys so Phaser's setTint() can colour each player.
function drawPlayer() {
  const F = 16;
  const img = image(4 * F, 4 * F);
  const outline = hex('#1a1a1a');
  const body = hex('#f0f0f0');
  const shade = hex('#bdbdbd');
  const skin = hex('#ffe2c4');
  const eye = hex('#1a1a1a');
  const dirs = ['down', 'left', 'right', 'up'];
  dirs.forEach((dir, row) => {
    for (let f = 0; f < 4; f++) {
      const ox = f * F;
      const oy = row * F;
      const bob = f % 2 === 1 ? 1 : 0; // body bobs on frames 1 & 3
      // legs
      const legA = f === 1 ? 2 : 0;
      const legB = f === 3 ? 2 : 0;
      rect(img, ox + 5, oy + 12, 2, 3 - (legA ? 1 : 0), outline);
      rect(img, ox + 9, oy + 12, 2, 3 - (legB ? 1 : 0), outline);
      // body
      rect(img, ox + 3, oy + 6 + bob, 10, 7, outline);
      rect(img, ox + 4, oy + 7 + bob, 8, 5, body);
      rect(img, ox + 4, oy + 10 + bob, 8, 2, shade);
      // head
      rect(img, ox + 4, oy + 1 + bob, 8, 6, outline);
      rect(img, ox + 5, oy + 2 + bob, 6, 4, dir === 'up' ? shade : skin);
      // eyes show facing
      if (dir === 'down') { set(img, ox + 6, oy + 4 + bob, eye); set(img, ox + 9, oy + 4 + bob, eye); }
      if (dir === 'left') { set(img, ox + 5, oy + 4 + bob, eye); }
      if (dir === 'right') { set(img, ox + 10, oy + 4 + bob, eye); }
      // scarf/arm hint toward facing side
      if (dir === 'left') rect(img, ox + 2, oy + 9 + bob, 2, 2, outline);
      if (dir === 'right') rect(img, ox + 12, oy + 9 + bob, 2, 2, outline);
    }
  });
  return img;
}

// ---------------------------------------------------------------- exhibit
function drawExhibit() {
  const img = image(16, 16);
  const c1 = hex('#7fe7ff');
  const c2 = hex('#2bb3d9');
  const o = hex('#0b3a4a');
  // a crystal-like "memory" object
  const rows = [
    [7, 2], [6, 4], [5, 6], [4, 8], [4, 8], [5, 6], [6, 4], [7, 2],
  ];
  rows.forEach(([x, w], i) => {
    rect(img, x - 1, 3 + i, w + 2, 1, o);
  });
  rows.forEach(([x, w], i) => {
    rect(img, x, 3 + i, w, 1, i < 4 ? c1 : c2);
  });
  set(img, 6, 5, hex('#ffffff'));
  return img;
}

// ---------------------------------------------------------------- map
const W = 40;
const H = 30;

function buildMap() {
  const floor = new Array(W * H).fill(0);
  const walls = new Array(W * H).fill(0);
  const collision = new Array(W * H).fill(0);
  const gid = (t) => t + 1;
  const idx = (x, y) => y * W + x;
  const solid = new Array(W * H).fill(false);

  const rooms = [
    { roomId: 'lobby', title: 'Hall des Souvenirs', x: 1, y: 12, w: 38, h: 6, floor: TILE.FLOOR_LOBBY },
    { roomId: 'energy', title: 'Salle Énergie', x: 1, y: 1, w: 19, h: 10, floor: TILE.FLOOR_ENERGY },
    { roomId: 'health', title: 'Salle Santé', x: 21, y: 1, w: 18, h: 10, floor: TILE.FLOOR_HEALTH },
    { roomId: 'space', title: 'Salle Espace', x: 1, y: 19, w: 19, h: 10, floor: TILE.FLOOR_SPACE },
    { roomId: 'crazy', title: 'Inventions Folles', x: 21, y: 19, w: 18, h: 10, floor: TILE.FLOOR_CRAZY },
  ];

  // everything starts as wall
  for (let i = 0; i < W * H; i++) solid[i] = true;
  // carve rooms
  for (const r of rooms)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        solid[idx(x, y)] = false;
        floor[idx(x, y)] = gid(r.floor);
      }
  // carpet down the middle of the lobby
  for (let x = 3; x < 37; x++) for (const y of [14, 15]) floor[idx(x, y)] = gid(TILE.CARPET);

  // doors (2 tiles wide)
  const doors = [
    [9, 11], [10, 11], [29, 11], [30, 11], // lobby <-> top rooms
    [9, 18], [10, 18], [29, 18], [30, 18], // lobby <-> bottom rooms
    [20, 5], [20, 6], // energy <-> health
    [20, 23], [20, 24], // space <-> crazy
  ];
  for (const [x, y] of doors) {
    solid[idx(x, y)] = false;
    floor[idx(x, y)] = gid(TILE.DOOR);
  }

  // exhibits on pedestals (pedestal tile is solid)
  const exhibits = [
    { id: 'solar-paint', x: 5, y: 4 },
    { id: 'fusion-spark', x: 14, y: 4 },
    { id: 'crispr-cure', x: 30, y: 5 },
    { id: 'mars-landing', x: 6, y: 24 },
    { id: 'orbital-garden', x: 14, y: 24 },
    { id: 'memory-hat', x: 30, y: 24 },
  ];
  for (const e of exhibits) {
    walls[idx(e.x, e.y)] = gid(TILE.PEDESTAL);
    solid[idx(e.x, e.y)] = true;
  }

  // wall tiles: "front" if the tile below is walkable (gives a bit of depth), else "top"
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = idx(x, y);
      if (!solid[i] || walls[i]) continue;
      const below = y + 1 < H ? !solid[idx(x, y + 1)] : false;
      walls[i] = gid(below ? TILE.WALL_FRONT : TILE.WALL_TOP);
    }
  for (let i = 0; i < W * H; i++) collision[i] = solid[i] ? gid(TILE.COLLISION) : 0;

  let nextObjectId = 1;
  const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'int' : 'string', value });
  const point = (type, name, px, py, properties = []) => ({
    id: nextObjectId++, name, type, x: px, y: py, width: 0, height: 0,
    point: true, rotation: 0, visible: true, properties,
  });

  const objects = [];
  // spawns spread over the lobby
  [[17, 13], [19, 13], [21, 13], [23, 13], [17, 16], [19, 16], [21, 16], [23, 16]].forEach(([x, y], i) =>
    objects.push(point('spawn', `spawn-${i + 1}`, x * T + T / 2, y * T + T / 2)),
  );
  for (const e of exhibits)
    objects.push(point('exhibit', e.id, e.x * T + T / 2, e.y * T + T / 2, [prop('exhibitId', e.id)]));

  const roomObjects = rooms.map((r) => ({
    id: nextObjectId++, name: r.roomId, type: 'room',
    x: r.x * T, y: r.y * T, width: r.w * T, height: r.h * T,
    rotation: 0, visible: true,
    properties: [prop('roomId', r.roomId), prop('title', r.title)],
  }));

  const tileLayer = (id, name, data, visible = true) => ({
    id, name, type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible, data,
  });

  return {
    compressionlevel: -1,
    type: 'map',
    version: '1.10',
    tiledversion: '1.10.2',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: W,
    height: H,
    tilewidth: T,
    tileheight: T,
    nextlayerid: 6,
    nextobjectid: nextObjectId,
    layers: [
      tileLayer(1, 'floor', floor),
      tileLayer(2, 'walls', walls),
      tileLayer(3, 'collision', collision, false),
      { id: 4, name: 'objects', type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects },
      { id: 5, name: 'rooms', type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects: roomObjects },
    ],
    tilesets: [
      {
        firstgid: 1,
        name: 'museum',
        image: '../../client/public/assets/tiles/tileset.png',
        imagewidth: COLS * T,
        imageheight: ROWS * T,
        tilewidth: T,
        tileheight: T,
        columns: COLS,
        tilecount: COLS * ROWS,
        margin: 0,
        spacing: 0,
      },
    ],
  };
}

// ---------------------------------------------------------------- run
writeAsset('client/public/assets/tiles/tileset.png', drawTileset());
writeAsset('client/public/assets/sprites/player.png', drawPlayer());
writeAsset('client/public/assets/sprites/exhibit.png', drawExhibit());

if (!NO_MAP) {
  const rel = 'shared/maps/museum.tmj';
  const out = join(ROOT, rel);
  if (existsSync(out) && !FORCE) {
    console.log(`skip  ${rel} (exists, use --force to overwrite — this erases Tiled edits!)`);
  } else {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(buildMap(), null, 1));
    console.log(`write ${rel}`);
  }
}
