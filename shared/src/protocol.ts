/** Socket.IO message definitions shared by client and server. */
import { NICKNAME_MAX, NICKNAME_MIN } from './constants';
import type { PlayerInput } from './types';

// ------------------------------------------------------------ input encoding
export const KEY_UP = 1;
export const KEY_DOWN = 2;
export const KEY_LEFT = 4;
export const KEY_RIGHT = 8;

export function encodeInput(i: PlayerInput): number {
  return (i.up ? KEY_UP : 0) | (i.down ? KEY_DOWN : 0) | (i.left ? KEY_LEFT : 0) | (i.right ? KEY_RIGHT : 0);
}

export function decodeInput(k: number): PlayerInput {
  return { up: (k & KEY_UP) !== 0, down: (k & KEY_DOWN) !== 0, left: (k & KEY_LEFT) !== 0, right: (k & KEY_RIGHT) !== 0 };
}

/** One fixed simulation step (SIM_DT) of input. */
export interface InputCommand {
  /** Strictly increasing per client. */
  seq: number;
  /** Bitmask of KEY_*. */
  k: number;
}

// ------------------------------------------------------------ state
export interface PlayerInfo {
  id: string;
  nickname: string;
  color: number;
  /** Accessory index, 0..PLAYER_LOOKS-1. */
  look: number;
}

export interface PlayerSnap {
  id: string;
  x: number;
  y: number;
  /** Index into FACINGS. */
  f: number;
  /** 1 = walking. */
  m: 0 | 1;
  /** Last input seq the server applied for this player (for reconciliation). */
  seq: number;
}

export interface Snapshot {
  /** Server time (ms). */
  t: number;
  tick: number;
  players: PlayerSnap[];
}

/**
 * Anonymous visitor identity (no account). The browser keeps `token` in localStorage and
 * sends it back on join; the server knows the visitor again (later: XP, badges, groups).
 * `token` is a secret: only ever sent to its owner. `id` is public (leaderboards…).
 */
export interface VisitorInfo {
  id: string;
  token: string;
  /** True if this token was already known by the server. */
  returning: boolean;
  /** Number of joins with this token, this one included. */
  visits: number;
}

export interface Welcome {
  id: string;
  players: PlayerInfo[];
  snapshot: Snapshot;
  visitor: VisitorInfo;
  /** mapFingerprint() of the server's map: if the page's differs, it must be reloaded. */
  mapVersion?: string;
}

export interface JoinRequest {
  nickname: string;
  /** Visitor token from a previous visit (absent on the first one). */
  token?: string;
}

export type JoinResult = { ok: true; welcome: Welcome } | { ok: false; error: string };

// ------------------------------------------------------------ events
export interface ServerToClientEvents {
  snapshot: (s: Snapshot) => void;
  playerJoined: (p: PlayerInfo) => void;
  playerLeft: (id: string) => void;
}

export interface ClientToServerEvents {
  join: (req: JoinRequest, ack: (res: JoinResult) => void) => void;
  input: (cmds: InputCommand[]) => void;
  /**
   * Room plan: "take me to <waypoint>" (map object of type "waypoint", e.g. "hall", "tech",
   * "tech-bioprint"). The server checks the name and moves the player; the next snapshot
   * carries the new position. Rate-limited server-side.
   */
  warp: (waypoint: string) => void;
}

// ------------------------------------------------------------ validation
/**
 * Clean a nickname: letters (any language), digits, space, - _ ' .
 * Returns null if it is too short after cleaning.
 */
export function sanitizeNickname(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} _\-'.]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NICKNAME_MAX)
    .trim();
  return cleaned.length >= NICKNAME_MIN ? cleaned : null;
}

/** Waypoint names: 1 to 40 chars of [a-z0-9-]. Returns null for anything else. */
export function sanitizeWaypoint(raw: unknown): string | null {
  return typeof raw === 'string' && /^[a-z0-9-]{1,40}$/.test(raw) ? raw : null;
}

/** Visitor tokens: 16 to 64 chars of [A-Za-z0-9_-]. Returns null for anything else. */
export function sanitizeToken(raw: unknown): string | null {
  return typeof raw === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(raw) ? raw : null;
}
