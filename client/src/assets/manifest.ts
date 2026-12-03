/**
 * ART MANIFEST — the only file artists need to edit (see ART_GUIDE.md).
 *
 * Drop files in client/public/assets/ and point to them here.
 * Paths are relative to client/public/.
 */
import type { Facing } from '@museum/shared';

export interface SpriteSheetAsset {
  key: string;
  url: string;
  frameWidth: number;
  frameHeight: number;
}

export interface CharacterAsset extends SpriteSheetAsset {
  /** Row order in the sheet, top to bottom. */
  directions: readonly Facing[];
  /** Number of walk frames per row (columns). Column 0 is also used as the idle pose. */
  walkFrames: number;
  /** Walk animation speed, frames per second. */
  frameRate: number;
}

export const MANIFEST = {
  /** Tileset used by the Tiled map. `tiledName` must equal the tileset name inside the .tmj. */
  tileset: {
    key: 'tiles',
    url: 'assets/tiles/tileset.png',
    tiledName: 'museum',
  },

  /** Player character sprite sheet (frames are tinted per player in multiplayer). */
  player: {
    key: 'player',
    url: 'assets/sprites/player.png',
    frameWidth: 16,
    frameHeight: 16,
    directions: ['down', 'left', 'right', 'up'],
    walkFrames: 4,
    frameRate: 8,
  } satisfies CharacterAsset,

  /** Default exhibit sprite, used when an exhibit has no image of its own. */
  exhibitDefault: {
    key: 'exhibit-default',
    url: 'assets/sprites/exhibit.png',
    frameWidth: 16,
    frameHeight: 16,
  } satisfies SpriteSheetAsset,

  /**
   * Per-exhibit sprites, keyed by exhibit id (same ids as shared/data/exhibits.json).
   * Example: 'solar-paint': { key: 'ex-solar-paint', url: 'assets/exhibits/solar-paint.png', frameWidth: 16, frameHeight: 16 },
   */
  exhibits: {} as Record<string, SpriteSheetAsset>,
} as const;
