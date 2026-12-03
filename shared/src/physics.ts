/**
 * Deterministic movement shared by the server (authoritative) and the client
 * (prediction). Keep it pure: same inputs => same outputs on both sides.
 */
import { ALLOW_DIAGONAL, PLAYER_HITBOX, PLAYER_SPEED } from './constants';
import type { CollisionGrid } from './tiled';
import type { Facing, PlayerInput, PlayerMoveState } from './types';

const EPS = 1e-4;
const HALF_W = PLAYER_HITBOX.width / 2;
const HALF_H = PLAYER_HITBOX.height / 2;

export function isSolidTile(grid: CollisionGrid, tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= grid.width || ty >= grid.height) return true; // outside = wall
  return grid.solid[ty * grid.width + tx] === 1;
}

/** Does a box centred on (x, y) overlap any solid tile? */
export function boxCollides(grid: CollisionGrid, x: number, y: number, hw = HALF_W, hh = HALF_H): boolean {
  const ts = grid.tileSize;
  const x0 = Math.floor((x - hw) / ts);
  const x1 = Math.floor((x + hw - EPS) / ts);
  const y0 = Math.floor((y - hh) / ts);
  const y1 = Math.floor((y + hh - EPS) / ts);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isSolidTile(grid, tx, ty)) return true;
    }
  }
  return false;
}

/** Move along X then Y; on contact, snap flush against the wall. */
export function moveWithCollisions(
  grid: CollisionGrid,
  x: number,
  y: number,
  dx: number,
  dy: number,
): { x: number; y: number } {
  const ts = grid.tileSize;

  if (dx !== 0) {
    const nx = x + dx;
    if (!boxCollides(grid, nx, y)) {
      x = nx;
    } else if (dx > 0) {
      const col = Math.floor((nx + HALF_W - EPS) / ts);
      x = Math.max(x, col * ts - HALF_W);
    } else {
      const col = Math.floor((nx - HALF_W) / ts);
      x = Math.min(x, (col + 1) * ts + HALF_W);
    }
  }

  if (dy !== 0) {
    const ny = y + dy;
    if (!boxCollides(grid, x, ny)) {
      y = ny;
    } else if (dy > 0) {
      const row = Math.floor((ny + HALF_H - EPS) / ts);
      y = Math.max(y, row * ts - HALF_H);
    } else {
      const row = Math.floor((ny - HALF_H) / ts);
      y = Math.min(y, (row + 1) * ts + HALF_H);
    }
  }

  return { x, y };
}

function facingFor(input: PlayerInput, dirX: number, dirY: number, current: Facing): Facing {
  // Keep current facing if it's still one of the pressed directions (feels better on diagonals).
  if (current === 'up' && input.up && !input.down) return current;
  if (current === 'down' && input.down && !input.up) return current;
  if (current === 'left' && input.left && !input.right) return current;
  if (current === 'right' && input.right && !input.left) return current;
  if (dirY < 0) return 'up';
  if (dirY > 0) return 'down';
  if (dirX < 0) return 'left';
  if (dirX > 0) return 'right';
  return current;
}

/** Advance one player by one fixed step of `dt` seconds. Mutates and returns `state`. */
export function applyInput(
  state: PlayerMoveState,
  input: PlayerInput,
  dt: number,
  grid: CollisionGrid,
): PlayerMoveState {
  let dirX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dirY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  if (!ALLOW_DIAGONAL && dirX !== 0 && dirY !== 0) dirY = 0;

  if (dirX === 0 && dirY === 0) {
    state.moving = false;
    return state;
  }

  state.facing = facingFor(input, dirX, dirY, state.facing);

  const len = Math.hypot(dirX, dirY);
  dirX /= len;
  dirY /= len;
  const step = PLAYER_SPEED * dt;
  const res = moveWithCollisions(grid, state.x, state.y, dirX * step, dirY * step);
  state.moving = res.x !== state.x || res.y !== state.y;
  state.x = res.x;
  state.y = res.y;
  return state;
}
