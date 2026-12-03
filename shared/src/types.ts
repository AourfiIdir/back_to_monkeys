export type Facing = 'down' | 'left' | 'right' | 'up';

/** Order of directions = row order in character sprite sheets (see ART_GUIDE.md). */
export const FACINGS: readonly Facing[] = ['down', 'left', 'right', 'up'];

/** What the player is pressing during one simulation step. */
export interface PlayerInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

/** The part of a player's state that the movement simulation owns. */
export interface PlayerMoveState {
  x: number;
  y: number;
  facing: Facing;
  moving: boolean;
}

export const NO_INPUT: Readonly<PlayerInput> = Object.freeze({
  up: false,
  down: false,
  left: false,
  right: false,
});
