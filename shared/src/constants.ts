/** Size of one map tile in world pixels (must match the Tiled map). */
export const TILE_SIZE = 32;

/** Player walking speed, world pixels per second. The server rejects anything faster. */
export const PLAYER_SPEED = 140;

/**
 * Movement is simulated in fixed steps of SIM_DT seconds, identically on the
 * client (prediction) and the server (truth). One input command = one step.
 */
export const SIM_RATE = 60;
export const SIM_DT = 1 / SIM_RATE;

/** Server simulation/broadcast rate (snapshots per second). */
export const TICK_RATE = 20;

/**
 * Collision box around the player's position (x, y = centre of the box).
 * Kept small and at the feet, like classic top-down games, so the head can
 * overlap walls drawn above.
 */
export const PLAYER_HITBOX = { width: 18, height: 12 } as const;

/** Allow diagonal movement (speed is normalised). Facing is always 1 of 4 directions. */
export const ALLOW_DIAGONAL = true;

/** Map loaded by default (file in shared/maps/). */
export const DEFAULT_MAP = 'museum';

// ---------------------------------------------------------------- networking
/** Port of the game server (dev and prod). The PORT env var overrides it on the server. */
export const SERVER_PORT = 3000;

/** Max players at once. */
export const MAX_PLAYERS = 64;

/** Nickname rules (enforced server-side; client only pre-checks). */
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 16;

/** Max input commands accepted in one "input" message. */
export const MAX_INPUTS_PER_MESSAGE = 20;

/** Remote players are drawn this far in the past, to interpolate between two snapshots. */
export const INTERP_DELAY_MS = 100;

/** Number of character accessories ("looks"); the server picks one per player. */
export const PLAYER_LOOKS = 6;

/** Colours given to players (tints of the light body sprite). */
export const PLAYER_COLORS = [
  0xff6b6b, 0x4dabf7, 0x69db7c, 0xffd43b, 0xda77f2, 0xff922b,
  0x38d9a9, 0xf783ac, 0x74c0fc, 0xa9e34b, 0xe599f7, 0xffa94d,
] as const;
