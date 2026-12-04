import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  MAX_PLAYERS,
  SERVER_PORT,
  TICK_RATE,
  CONTENT,
  mapFingerprint,
  sanitizeNickname,
  sanitizeWaypoint,
  validateContent,
  type ClientToServerEvents,
  type ServerToClientEvents,
  type TiledMap,
} from '@museum/shared';
import { GameWorld } from './game';
import { log } from './logger';
import { createStaticHandler } from './static';
import { VisitorStore } from './visitors';
import { ShareService } from './share';
import { corsEnabled, corsHeaders, isAllowedOrigin } from './cors';

// Optional .env (Node 22+ built-in loader; missing file is fine)
try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch {
  /* no .env */
}

process.on('uncaughtException', (err) => log.error('uncaughtException', { err }));
process.on('unhandledRejection', (reason) => log.error('unhandledRejection', { reason: String(reason) }));

const PORT = Number(process.env.PORT) || SERVER_PORT;
const MAP_PATH = fileURLToPath(new URL('../../shared/maps/museum.tmj', import.meta.url));
const CLIENT_DIST = process.env.CLIENT_DIST ?? fileURLToPath(new URL('../../client/dist', import.meta.url));

const DATA_DIR = process.env.DATA_DIR ?? fileURLToPath(new URL('../data', import.meta.url));

const map = JSON.parse(readFileSync(MAP_PATH, 'utf8')) as TiledMap;
const world = new GameWorld(map);
/** Sent on join: pages built from another map version are asked to reload. */
const MAP_VERSION = mapFingerprint(map);
const visitors = new VisitorStore(DATA_DIR);

// Content edited by the narrative team: report problems loudly, but keep serving.
const contentErrors = validateContent();
if (contentErrors.length > 0) log.error('content has problems (npm run content:check)', { errors: contentErrors });
else log.info('content ok', { rooms: CONTENT.rooms.length, timeline: CONTENT.timeline.length });
const serveStatic = createStaticHandler(CLIENT_DIST);
const shares = new ShareService(DATA_DIR, visitors);

const http = createServer((req, res) => {
  // a page hosted elsewhere (CORS_ORIGINS) may use /health and /api/*
  for (const [k, v] of Object.entries(corsHeaders(req))) res.setHeader(k, v);
  if (req.method === 'OPTIONS' && (req.url?.startsWith('/api/') || req.url === '/health')) {
    res.writeHead(204);
    res.end();
    return;
  }
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, players: world.players.size, tick: world.tick, visitors: visitors.size }));
    return;
  }
  if (req.url?.startsWith('/api/share') && shares.handle(req, res)) return;
  serveStatic(req, res);
});

const io = new Server<ClientToServerEvents, ServerToClientEvents>(http, {
  serveClient: false,
  // polling fallback from a page hosted elsewhere (websocket itself is not subject to CORS)
  ...(corsEnabled() ? { cors: { origin: (o: string | undefined, cb: (e: Error | null, ok?: boolean) => void) => cb(null, isAllowedOrigin(o)) } } : {}),
  maxHttpBufferSize: 16 * 1024, // inputs are tiny; reject big payloads
  pingInterval: 10_000,
  pingTimeout: 8_000,
});

const ROOM = 'game';

io.on('connection', (socket) => {
  const addr = socket.handshake.address;
  log.info('socket connected', { sid: socket.id, addr });
  let joined = false;

  socket.on('join', (req, ack) => {
    try {
      if (typeof ack !== 'function') return;
      if (joined) return ack({ ok: false, error: 'Déjà connecté.' });
      if (world.players.size >= MAX_PLAYERS) return ack({ ok: false, error: 'Le musée est plein, réessaie plus tard.' });
      const nickname = sanitizeNickname((req as { nickname?: unknown } | undefined)?.nickname);
      if (!nickname) return ack({ ok: false, error: 'Pseudo invalide (2 à 16 lettres ou chiffres).' });

      const visitor = visitors.identify((req as { token?: unknown } | undefined)?.token, nickname);
      const player = world.addPlayer(socket.id, nickname);
      joined = true;
      socket.join(ROOM);
      socket.to(ROOM).emit('playerJoined', { id: player.id, nickname: player.nickname, color: player.color, look: player.look });
      ack({ ok: true, welcome: { id: socket.id, players: world.infos(), snapshot: world.snapshot(), visitor, mapVersion: MAP_VERSION } });
      log.info('player joined', { id: socket.id, visitor: visitor.id, returning: visitor.returning, nickname, addr, players: world.players.size });
    } catch (err) {
      log.error('join failed', { sid: socket.id, err });
    }
  });

  socket.on('input', (cmds) => {
    try {
      if (!world.receiveInputs(socket.id, cmds)) {
        log.warn('malformed input payload', { sid: socket.id, sample: JSON.stringify(cmds)?.slice(0, 120) });
      }
    } catch (err) {
      log.error('input handling failed', { sid: socket.id, err });
    }
  });

  socket.on('warp', (raw) => {
    try {
      const name = sanitizeWaypoint(raw);
      if (!name) return log.warn('malformed warp', { sid: socket.id, sample: String(raw).slice(0, 60) });
      const res = world.warp(socket.id, name);
      if (res === 'unknown') log.warn('warp to unknown waypoint', { sid: socket.id, waypoint: name });
      else if (res === 'ok') log.info('warp', { id: socket.id, waypoint: name });
    } catch (err) {
      log.error('warp failed', { sid: socket.id, err });
    }
  });

  socket.on('disconnect', (reason) => {
    const p = world.removePlayer(socket.id);
    if (p) {
      io.to(ROOM).emit('playerLeft', p.id);
      log.info('player left', { id: p.id, nickname: p.nickname, reason, players: world.players.size });
    } else {
      log.info('socket disconnected', { sid: socket.id, reason });
    }
  });

  socket.on('error', (err) => log.error('socket error', { sid: socket.id, err }));
});

// ---------------------------------------------------------------- game loop
const TICK_MS = 1000 / TICK_RATE;
let nextTick = Date.now();
function loop(): void {
  try {
    world.step();
    if (world.players.size > 0) io.to(ROOM).volatile.emit('snapshot', world.snapshot());
  } catch (err) {
    log.error('tick failed', { tick: world.tick, err });
  }
  nextTick += TICK_MS;
  const now = Date.now();
  if (now - nextTick > 1000) {
    log.warn('server lagging, skipping ticks', { behindMs: now - nextTick });
    nextTick = now;
  }
  setTimeout(loop, Math.max(0, nextTick - now));
}
loop();

http.on('error', (err) => {
  log.error('http server error', { err, port: PORT });
  process.exit(1);
});

http.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => `http://${i!.address}:${PORT}`);
  log.info('server listening', { port: PORT, tickRate: TICK_RATE, mapVersion: MAP_VERSION, local: `http://localhost:${PORT}`, network: ips, corsOrigins: process.env.CORS_ORIGINS || 'same origin only' });
});

function shutdown(signal: string): void {
  log.info('shutting down', { signal });
  visitors.saveNow();
  io.close();
  http.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
