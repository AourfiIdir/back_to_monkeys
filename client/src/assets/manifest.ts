/**
 * ART MANIFEST: the only file artists need to edit (see ART_GUIDE.md).
 *
 * Files live in client/public/assets/ (paths below are relative to client/public/).
 * SVG or PNG both work. Sizes are WORLD pixels (1 tile = 32 px), independent of the
 * file's own resolution, so a 3x PNG is fine as long as width/height here are right.
 */
import type { Facing } from '@museum/shared';
import {
  GENERATED_CHARACTER,
  GENERATED_FLOOR_STYLES,
  GENERATED_PROP_ART,
  GENERATED_WALL_STYLES,
} from './generated';
import type { ImageAsset, SheetAsset } from './types';

/** SVGs are rasterised at this multiple of their world size (higher = sharper, more memory). */
export const ART_SCALE = 3;

const C = GENERATED_CHARACTER;
const sheet = (url: string): SheetAsset => ({
  url,
  frameWidth: C.frameWidth,
  frameHeight: C.frameHeight,
  frames: C.frames,
  rows: C.directions.length,
});

export const MANIFEST = {
  /**
   * Characters are drawn in layers that share the same sheet layout:
   * columns = walk frames (column 0 = idle), rows = directions in `directions` order.
   */
  character: {
    directions: C.directions as readonly Facing[],
    /** Feet position inside a frame (0..1 from the top). */
    anchorY: C.anchorY,
    frameRate: 8,
    /** Light grey body, tinted with the player's colour. */
    body: sheet('assets/characters/body.svg'),
    /** Eyes, cheeks, mouth (not tinted). */
    face: sheet('assets/characters/face.svg'),
    /** One sheet per accessory; the server gives each player one (PLAYER_LOOKS). */
    accessories: Array.from({ length: C.accessories }, (_, i) => sheet(`assets/characters/acc-${i}.svg`)),
    shadow: { url: 'assets/characters/shadow.svg', width: 32, height: 12 } satisfies ImageAsset,
  },

  /** Floor patterns (64x64, tileable), by style name used in the map's rooms layer. */
  floors: Object.fromEntries(
    GENERATED_FLOOR_STYLES.map((s) => [s, { url: `assets/floors/${s}.svg`, width: 64, height: 64 }]),
  ) as Record<string, ImageAsset>,

  walls: {
    /** Wall FACE (front), 32x64, repeats horizontally, by style name. */
    faces: Object.fromEntries(
      GENERATED_WALL_STYLES.map((s) => [s, { url: `assets/walls/${s}.svg`, width: 32, height: 64 }]),
    ) as Record<string, ImageAsset>,
    /** Wall TOP seen from above, 32x32, repeats. */
    cap: { url: 'assets/walls/cap.svg', width: 32, height: 32 } satisfies ImageAsset,
    /** Shadow cast on the floor at the foot of wall faces, 32x24. */
    contactShadow: { url: 'assets/walls/contact-shadow.svg', width: 32, height: 24 } satisfies ImageAsset,
  },

  /**
   * Props, by catalogue key (shared/src/propCatalog.ts). "<key>_locked" is used for locked doors.
   * To replace one: drop a file and override its entry here, e.g.
   *   column: { url: 'assets/props/my-column.png', width: 40, height: 124, anchorY: 0.935 },
   */
  props: {
    ...GENERATED_PROP_ART,
    /** The fresco of humanity (image provided by the team), hall north wall. */
    hall_fresco: { url: 'assets/props/hall_fresco.jpg', width: 170, height: 56, anchorY: 1 },
    /** Free-standing leaderboard screen: same picture as the old wall screen. */
    leaderboard_kiosk: GENERATED_PROP_ART.leaderboard_screen,
  } as Record<string, ImageAsset>,
};

/** Texture keys (one place, so scenes never hard-code them). */
export const TEX = {
  body: 'char-body',
  face: 'char-face',
  acc: (i: number) => `char-acc-${i}`,
  shadow: 'char-shadow',
  floor: (s: string) => `floor-${s}`,
  face_: (s: string) => `wall-${s}`,
  cap: 'wall-cap',
  contactShadow: 'wall-contact-shadow',
  prop: (k: string) => `prop-${k}`,
  lightRadial: 'fx-light-radial',
  marker: 'fx-marker',
};
