import Phaser from 'phaser';
import { ART_SCALE, MANIFEST, TEX } from './manifest';
import type { ImageAsset, SheetAsset } from './types';

const isSvg = (url: string) => url.toLowerCase().split('?')[0].endsWith('.svg');

function loadImage(scene: Phaser.Scene, key: string, a: ImageAsset): void {
  if (isSvg(a.url)) scene.load.svg(key, a.url, { width: a.width * ART_SCALE, height: a.height * ART_SCALE });
  else scene.load.image(key, a.url);
}

function loadSheet(scene: Phaser.Scene, key: string, s: SheetAsset): void {
  const w = s.frameWidth * s.frames;
  const h = s.frameHeight * s.rows;
  if (isSvg(s.url)) scene.load.svg(key, s.url, { width: w * ART_SCALE, height: h * ART_SCALE });
  else scene.load.image(key, s.url);
}

/** Queue every manifest asset in the scene's loader. */
export function preloadManifest(scene: Phaser.Scene): void {
  const c = MANIFEST.character;
  loadSheet(scene, TEX.body, c.body);
  loadSheet(scene, TEX.face, c.face);
  c.accessories.forEach((a, i) => loadSheet(scene, TEX.acc(i), a));
  loadImage(scene, TEX.shadow, c.shadow);
  for (const [s, a] of Object.entries(MANIFEST.floors)) loadImage(scene, TEX.floor(s), a);
  for (const [s, a] of Object.entries(MANIFEST.walls.faces)) loadImage(scene, TEX.face_(s), a);
  loadImage(scene, TEX.cap, MANIFEST.walls.cap);
  loadImage(scene, TEX.contactShadow, MANIFEST.walls.contactShadow);
  for (const [k, a] of Object.entries(MANIFEST.props)) loadImage(scene, TEX.prop(k), a);
}

/** After loading: cut character sheets into numbered frames (0 .. frames*rows-1). */
export function sliceSheets(scene: Phaser.Scene): void {
  const c = MANIFEST.character;
  const sheets: [string, SheetAsset][] = [
    [TEX.body, c.body],
    [TEX.face, c.face],
    ...c.accessories.map((a, i): [string, SheetAsset] => [TEX.acc(i), a]),
  ];
  for (const [key, s] of sheets) {
    if (!scene.textures.exists(key)) continue;
    const tex = scene.textures.get(key);
    const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    const fw = src.width / s.frames;
    const fh = src.height / s.rows;
    for (let r = 0; r < s.rows; r++)
      for (let f = 0; f < s.frames; f++) tex.add(r * s.frames + f, 0, f * fw, r * fh, fw, fh);
  }
}

/** Scale that maps a texture frame to its world size. */
export function frameScale(scene: Phaser.Scene, key: string, worldWidth: number): number {
  const frame = scene.textures.getFrame(key, 0) ?? scene.textures.getFrame(key);
  return worldWidth / frame.width;
}

/** Runtime-generated FX textures (soft light, interaction marker). */
export function createFxTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(TEX.lightRadial)) {
    const size = 256;
    const tex = scene.textures.createCanvas(TEX.lightRadial, size, size)!;
    const ctx = tex.getContext();
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }
  if (!scene.textures.exists(TEX.marker)) {
    const s = 48;
    const tex = scene.textures.createCanvas(TEX.marker, s, s)!;
    const ctx = tex.getContext();
    const glow = ctx.createRadialGradient(24, 24, 2, 24, 24, 24);
    glow.addColorStop(0, 'rgba(255,225,150,0.7)');
    glow.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, s, s);
    ctx.beginPath();
    ctx.moveTo(24, 10);
    ctx.lineTo(34, 24);
    ctx.lineTo(24, 38);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fillStyle = '#C5A05B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#101d28';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, 14);
    ctx.lineTo(29, 22);
    ctx.lineTo(24, 22);
    ctx.closePath();
    ctx.fillStyle = '#f3dfae';
    ctx.fill();
    tex.refresh();
  }
}
