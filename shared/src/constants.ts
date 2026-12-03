/** Size of one map tile in pixels (must match the Tiled map + tileset). */
export const TILE_SIZE = 16;

/** Player walking speed, pixels per second. The server rejects anything faster. */
export const PLAYER_SPEED = 80;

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
export const PLAYER_HITBOX = { width: 10, height: 8 } as const;

/** Allow diagonal movement (speed is normalised). Facing is always 1 of 4 directions. */
export const ALLOW_DIAGONAL = true;

/** Map loaded by default (file in shared/maps/). */
export const DEFAULT_MAP = 'museum';
