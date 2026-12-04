/**
 * SOCIAL AGENT — a small visitor bot that shares the museum on Instagram.
 *
 * It joins the museum like any visitor (headless Chromium), picks the next exhibit of the
 * open rooms (rotation saved in server/data/social-agent.json), goes there (warp to the nearest
 * waypoint, then walks), switches to high quality, takes a "photo souvenir" with the same camera
 * button as visitors, and presses "Publier sur Instagram". Everything goes through the game
 * server's /api/share: same checks, same rate limits, same daily cap, and the caption is
 * written by the server from the exhibit's texts.
 *
 *   npm run social-agent                       one photo, then exit
 *   npm run social-agent -- --every 60         one photo every 60 minutes (min 10)
 *   npm run social-agent -- --exhibit nat-dodo choose the exhibit
 *   npm run social-agent -- --dry              take the photo, save it, do NOT publish
 *   npm run social-agent -- --url http://host:3000
 *
 * Needs the game server running (npm run host) with Zernio configured in .env, and Playwright's
 * Chromium (npx playwright install chromium). Photos: server/data/social-agent/.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from 'playwright';
import {
  CONTENT,
  areaAt,
  boxCollides,
  buildCollisionGrid,
  getPlacedProps,
  getRooms,
  getWaypoints,
  roomContent,
  zoneContent,
  type PlacedProp,
  type TiledMap,
} from '../shared/src/index.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = process.env.DATA_DIR ?? join(ROOT, 'server', 'data');
const STATE_FILE = join(DATA, 'social-agent.json');
const PHOTO_DIR = join(DATA, 'social-agent');

// ------------------------------------------------------------ options
const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? '') : undefined;
};
const URL_BASE = (opt('url') ?? process.env.MUSEUM_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const DRY = args.includes('--dry');
const EVERY_MIN = opt('every') !== undefined ? Math.max(10, Number(opt('every')) || 60) : 0;
const FORCED = opt('exhibit');
const NICKNAME = 'Guide-bot 2046';

const log = (msg: string, ctx?: Record<string, unknown>) =>
  console.log(`${new Date().toISOString()} [social-agent] ${msg}${ctx ? ' ' + JSON.stringify(ctx) : ''}`);

// ------------------------------------------------------------ museum data
const map = JSON.parse(readFileSync(join(ROOT, 'shared', 'maps', 'museum.tmj'), 'utf8')) as TiledMap;
const grid = buildCollisionGrid(map);
const rooms = getRooms(map);
const waypoints = getWaypoints(map);
const free = (x: number, y: number) => !boxCollides(grid, x, y, 20, 14);

/** One prop per exhibit (the first placed), in the open rooms, in map order. */
function exhibitSpots(): PlacedProp[] {
  const seen = new Set<string>();
  const out: PlacedProp[] = [];
  for (const p of getPlacedProps(map)) {
    const id = p.props.exhibit !== undefined ? String(p.props.exhibit) : '';
    if (!id || seen.has(id)) continue;
    const room = areaAt(rooms, p.x, p.y + 20, 'room');
    if (roomContent(room?.roomId ?? '')?.status !== 'open') continue;
    seen.add(id);
    out.push(p);
  }
  return out;
}

interface State {
  next: number;
  token?: string;
  history: { at: string; exhibit: string; result: string; url?: string; photo?: string }[];
}
function loadState(): State {
  try {
    return JSON.parse(readFileSync(STATE_FILE, 'utf8')) as State;
  } catch {
    return { next: 0, history: [] };
  }
}
function saveState(s: State): void {
  mkdirSync(DATA, { recursive: true });
  s.history = s.history.slice(-200);
  writeFileSync(STATE_FILE, JSON.stringify(s, null, 1));
}

/** Grid path (8 px steps, diagonals without corner cutting). */
function findPath(fx: number, fy: number, tx: number, ty: number): [number, number][] | null {
  const S = 8;
  const snap = (v: number) => Math.round(v / S) * S;
  const goal = `${snap(tx)},${snap(ty)}`;
  const prev = new Map<string, string | null>([[`${snap(fx)},${snap(fy)}`, null]]);
  const q: [number, number][] = [[snap(fx), snap(fy)]];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (`${x},${y}` === goal) break;
    for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S], [S, S], [S, -S], [-S, S], [-S, -S]]) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (prev.has(k) || !free(nx, ny)) continue;
      if (dx && dy && (!free(x + dx, y) || !free(x, y + dy))) continue;
      prev.set(k, `${x},${y}`);
      q.push([nx, ny]);
    }
  }
  if (!prev.has(goal)) return null;
  const pts: [number, number][] = [];
  for (let k: string | null = goal; k; k = prev.get(k) ?? null) pts.unshift(k.split(',').map(Number) as [number, number]);
  return pts.slice(1);
}

/** A free spot near (x, y) (the exhibit's interaction point). */
function standPoint(p: PlacedProp): [number, number] {
  const off = p.def.interactOffset ?? [0, 0];
  const tx = p.x + off[0];
  const ty = p.y + off[1];
  for (let r = 0; r <= 32; r += 4)
    for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0], [r, r], [-r, r]]) if (free(tx + dx, ty + dy)) return [tx + dx, ty + dy];
  return [tx, ty];
}

async function walk(page: Page, tx: number, ty: number): Promise<boolean> {
  const [x, y] = (await page.evaluate('[window.game3d.state.x, window.game3d.state.y]')) as [number, number];
  const path = findPath(x, y, tx, ty);
  if (!path) return false;
  await page.evaluate(`(() => {
    const wps = ${JSON.stringify(path)};
    const s = window.game3d; let i = 0; window.__walkDone = wps.length === 0;
    s.controls.read = () => {
      const idle = { up: false, down: false, left: false, right: false };
      if (!s.controls.enabled || i >= wps.length) return idle;
      const dx = wps[i][0] - s.state.x, dy = wps[i][1] - s.state.y;
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) { i++; if (i >= wps.length) window.__walkDone = true; return idle; }
      return { up: dy < -3, down: dy > 3, left: dx < -3, right: dx > 3 };
    };
  })()`);
  const t0 = Date.now();
  while (!(await page.evaluate('window.__walkDone === true'))) {
    if (Date.now() - t0 > 120_000) return false;
    await page.waitForTimeout(250);
  }
  return true;
}

// ------------------------------------------------------------ one photo
async function runOnce(): Promise<void> {
  const state = loadState();
  const spots = exhibitSpots();
  if (!spots.length) throw new Error('no exhibit in an open room');
  const target = FORCED ? spots.find((p) => String(p.props.exhibit) === FORCED) : spots[state.next % spots.length];
  if (!target) throw new Error(`unknown exhibit ${FORCED}`);
  const exhibitId = String(target.props.exhibit);
  const [sx, sy] = standPoint(target);
  const wp = waypoints.reduce((a, b) => ((b.x - sx) ** 2 + (b.y - sy) ** 2 < (a.x - sx) ** 2 + (a.y - sy) ** 2 ? b : a));
  const zone = zoneContent(areaAt(rooms, sx, sy, 'zone')?.zone);
  log('photo of', { exhibit: exhibitId, zone: zone?.title, waypoint: wp.id, dry: DRY });

  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  let result = 'failed';
  let url: string | undefined;
  let photo: string | undefined;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, acceptDownloads: true });
    await ctx.addInitScript(
      ([token]) => {
        localStorage.setItem('musee.quality', 'low');
        localStorage.setItem('musee.motion', 'full');
        if (token) localStorage.setItem('musee.visitor', token);
      },
      [state.token ?? ''],
    );
    const page = await ctx.newPage();
    page.on('pageerror', (e) => log('page error', { message: e.message }));
    await page.goto(URL_BASE);
    await page.fill('#nickname', NICKNAME);
    await page.click('button[type=submit]');
    await page.waitForFunction('window.game3d?.me', null, { timeout: 90_000 });
    await page.waitForTimeout(2500);
    await page.keyboard.press('Escape'); // intro (first visit)
    state.token = (await page.evaluate(`localStorage.getItem('musee.visitor')`)) as string;
    await page.evaluate(`window.net.warp(${JSON.stringify(wp.id)})`);
    await page.waitForTimeout(2500);
    if (!(await walk(page, sx, sy))) log('could not reach the exact spot, taking the photo from here');
    // high quality for the picture (G), give it a moment to settle
    await page.keyboard.press('g');
    await page.waitForTimeout(3000);
    await page.click('.hud-photo');
    await page.waitForSelector('.exhibit.share', { timeout: 20_000 });
    await page.waitForTimeout(1000);
    mkdirSync(PHOTO_DIR, { recursive: true });
    const dl = page.waitForEvent('download');
    await page.click('.share-download');
    photo = join(PHOTO_DIR, `${new Date().toISOString().replace(/[:.]/g, '-')}-${exhibitId}.jpg`);
    await (await dl).saveAs(photo);
    if (DRY) {
      result = 'dry-run (not published)';
    } else if (await page.evaluate(`document.querySelector('.share-publish')?.hidden !== false`)) {
      result = `sharing unavailable: ${await page.evaluate(`document.querySelector('.share-status')?.textContent`)}`;
    } else {
      await page.click('.share-publish');
      await page.waitForFunction(`!/en cours/.test(document.querySelector('.share-status')?.textContent ?? '')`, null, { timeout: 150_000 });
      result = String(await page.evaluate(`document.querySelector('.share-status')?.textContent ?? ''`));
      url = ((await page.evaluate(`document.querySelector('.share-link')?.href ?? ''`)) as string) || undefined;
    }
    await ctx.close();
  } finally {
    await browser.close();
  }
  if (!FORCED) state.next = (state.next + 1) % spots.length;
  state.history.push({ at: new Date().toISOString(), exhibit: exhibitId, result, url, photo });
  saveState(state);
  log('done', { exhibit: exhibitId, result, url, photo });
}

async function main(): Promise<void> {
  log('start', { museum: URL_BASE, every: EVERY_MIN || 'once', dry: DRY, exhibits: exhibitSpots().length, room: CONTENT.museum.name });
  for (;;) {
    try {
      await runOnce();
    } catch (e) {
      log('error', { message: (e as Error).message });
      if (!EVERY_MIN) process.exitCode = 1;
    }
    if (!EVERY_MIN) return;
    log('next photo', { inMinutes: EVERY_MIN });
    await new Promise((r) => setTimeout(r, EVERY_MIN * 60_000));
  }
}

void main();
