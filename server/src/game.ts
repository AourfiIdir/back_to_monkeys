/**
 * Authoritative world: players, input queues, fixed-rate simulation.
 * Movement uses the exact same applyInput() as client prediction.
 */
import {
  FACINGS,
  MAX_INPUTS_PER_MESSAGE,
  PLAYER_COLORS,
  PLAYER_LOOKS,
  SIM_DT,
  SIM_RATE,
  TICK_RATE,
  applyInput,
  decodeInput,
  getSpawnPoints,
  buildCollisionGrid,
  type CollisionGrid,
  type InputCommand,
  type PlayerInfo,
  type PlayerMoveState,
  type Snapshot,
  type SpawnPoint,
  type TiledMap,
} from '@museum/shared';
import { boxCollides, getWaypoints, type Waypoint } from '@museum/shared';
import { log } from './logger';

/** Normal = SIM_RATE / TICK_RATE (3) steps per tick; allow catching up after network jitter. */
const MAX_STEPS_PER_TICK = Math.ceil(SIM_RATE / TICK_RATE) * 2;
/** Drop oldest inputs beyond this backlog (~0.5 s). */
const MAX_QUEUE = SIM_RATE / 2;
/**
 * Token bucket on input commands: refills at 110 % of the sim rate, so a client
 * can never move faster than PLAYER_SPEED × 1.1 even if it spams inputs.
 */
const BUCKET_CAPACITY = SIM_RATE / 2;
const BUCKET_REFILL_PER_SEC = SIM_RATE * 1.1;
/** Max "input" messages per second (each may carry several commands). */
const MAX_MESSAGES_PER_SEC = SIM_RATE * 2;

export interface ServerPlayer extends PlayerInfo {
  state: PlayerMoveState;
  queue: InputCommand[];
  /** Highest seq received (to reject replays / out-of-order). */
  lastReceivedSeq: number;
  /** Highest seq applied (sent back for reconciliation). */
  lastAppliedSeq: number;
  tokens: number;
  lastRefill: number;
  msgWindowStart: number;
  msgCount: number;
  droppedInputs: number;
}

export class GameWorld {
  readonly grid: CollisionGrid;
  private readonly spawns: SpawnPoint[];
  /** Named places for the room plan ("back to the entrance"…), checked at startup. */
  readonly waypoints = new Map<string, Waypoint>();
  private lastWarp = new Map<string, number>();
  readonly players = new Map<string, ServerPlayer>();
  tick = 0;

  constructor(map: TiledMap) {
    this.grid = buildCollisionGrid(map);
    this.spawns = getSpawnPoints(map);
    for (const w of getWaypoints(map)) {
      if (boxCollides(this.grid, w.x, w.y)) log.warn('waypoint inside a wall, ignored', { waypoint: w.id, x: w.x, y: w.y });
      else this.waypoints.set(w.id, w);
    }
  }

  /**
   * Moves a player to a named waypoint (room plan). At most one warp per second per player.
   * Inputs already queued are applied from the new position, exactly as the client replays them.
   */
  warp(id: string, name: string): 'ok' | 'unknown' | 'limited' {
    const p = this.players.get(id);
    const w = this.waypoints.get(name);
    if (!p || !w) return 'unknown';
    const now = Date.now();
    if (now - (this.lastWarp.get(id) ?? 0) < 1000) return 'limited';
    this.lastWarp.set(id, now);
    p.state.x = w.x;
    p.state.y = w.y;
    p.state.facing = 'down';
    return 'ok';
  }

  addPlayer(id: string, nickname: string): ServerPlayer {
    const spawn = this.pickSpawn();
    const now = Date.now();
    const p: ServerPlayer = {
      id,
      nickname,
      color: this.pickColor(),
      look: this.pickLook(),
      state: { x: spawn.x, y: spawn.y, facing: 'down', moving: false },
      queue: [],
      lastReceivedSeq: 0,
      lastAppliedSeq: 0,
      tokens: BUCKET_CAPACITY,
      lastRefill: now,
      msgWindowStart: now,
      msgCount: 0,
      droppedInputs: 0,
    };
    this.players.set(id, p);
    return p;
  }

  removePlayer(id: string): ServerPlayer | undefined {
    const p = this.players.get(id);
    this.lastWarp.delete(id);
    this.players.delete(id);
    return p;
  }

  /** Validate and queue an "input" message. Returns false if the payload was malformed. */
  receiveInputs(id: string, payload: unknown): boolean {
    const p = this.players.get(id);
    if (!p) return true; // not joined yet: ignore silently
    if (!Array.isArray(payload) || payload.length === 0 || payload.length > MAX_INPUTS_PER_MESSAGE) return false;

    const now = Date.now();
    // message rate limit (per 1 s window)
    if (now - p.msgWindowStart >= 1000) {
      if (p.droppedInputs > 0) {
        log.warn('input rate limited', { id, nickname: p.nickname, dropped: p.droppedInputs });
        p.droppedInputs = 0;
      }
      p.msgWindowStart = now;
      p.msgCount = 0;
    }
    if (++p.msgCount > MAX_MESSAGES_PER_SEC) {
      p.droppedInputs += payload.length;
      return true;
    }
    // refill token bucket
    p.tokens = Math.min(BUCKET_CAPACITY, p.tokens + ((now - p.lastRefill) / 1000) * BUCKET_REFILL_PER_SEC);
    p.lastRefill = now;

    for (const raw of payload) {
      if (typeof raw !== 'object' || raw === null) return false;
      const { seq, k } = raw as Partial<InputCommand>;
      if (!Number.isSafeInteger(seq) || !Number.isInteger(k) || (k as number) < 0 || (k as number) > 15) return false;
      if ((seq as number) <= p.lastReceivedSeq) continue; // duplicate / out of order
      p.lastReceivedSeq = seq as number;
      if (p.tokens < 1) {
        p.droppedInputs++;
        continue;
      }
      p.tokens -= 1;
      p.queue.push({ seq: seq as number, k: k as number });
    }
    if (p.queue.length > MAX_QUEUE) {
      p.droppedInputs += p.queue.length - MAX_QUEUE;
      p.queue.splice(0, p.queue.length - MAX_QUEUE);
    }
    return true;
  }

  step(): void {
    this.tick++;
    for (const p of this.players.values()) {
      const n = Math.min(p.queue.length, MAX_STEPS_PER_TICK);
      if (n === 0) {
        p.state.moving = false;
        continue;
      }
      let moved = false;
      for (let i = 0; i < n; i++) {
        const cmd = p.queue.shift()!;
        applyInput(p.state, decodeInput(cmd.k), SIM_DT, this.grid);
        moved ||= p.state.moving;
        p.lastAppliedSeq = cmd.seq;
      }
      p.state.moving = moved;
    }
  }

  snapshot(): Snapshot {
    const players = [];
    for (const p of this.players.values()) {
      players.push({
        id: p.id,
        x: Math.round(p.state.x * 100) / 100,
        y: Math.round(p.state.y * 100) / 100,
        f: FACINGS.indexOf(p.state.facing),
        m: (p.state.moving ? 1 : 0) as 0 | 1,
        seq: p.lastAppliedSeq,
      });
    }
    return { t: Date.now(), tick: this.tick, players };
  }

  infos(): PlayerInfo[] {
    return [...this.players.values()].map(({ id, nickname, color, look }) => ({ id, nickname, color, look }));
  }

  private pickSpawn(): SpawnPoint {
    // the spawn point furthest from other players, so people don't stack
    let best = this.spawns[0];
    let bestDist = -1;
    for (const s of this.spawns) {
      let d = Infinity;
      for (const p of this.players.values()) d = Math.min(d, Math.hypot(p.state.x - s.x, p.state.y - s.y));
      if (d > bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return { x: best.x, y: best.y };
  }

  /** Least-used accessory, so players look different. */
  private pickLook(): number {
    const used = new Array<number>(PLAYER_LOOKS).fill(0);
    for (const p of this.players.values()) used[p.look]++;
    const min = Math.min(...used);
    const candidates = used.map((n, i) => (n === min ? i : -1)).filter((i) => i >= 0);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  private pickColor(): number {
    const used = new Map<number, number>();
    for (const p of this.players.values()) used.set(p.color, (used.get(p.color) ?? 0) + 1);
    let best: number = PLAYER_COLORS[0];
    let bestCount = Infinity;
    for (const c of PLAYER_COLORS) {
      const n = used.get(c) ?? 0;
      if (n < bestCount) {
        bestCount = n;
        best = c;
      }
    }
    return best;
  }
}
