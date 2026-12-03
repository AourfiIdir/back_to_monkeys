/**
 * PROP CATALOGUE: gameplay data for every kind of object placed in the museum.
 * Shared by the server (collisions) and the client (depth, interaction).
 * The art for each prop lives in client/src/assets/manifest.ts under the same key.
 *
 * Placement: a Tiled object of type "prop" with property `prop` = a key below.
 * Its (x, y) is the BOTTOM-CENTRE of the prop's footprint (where it touches the floor),
 * or, for wall-mounted props, the bottom-centre of the art on the wall face.
 *
 * Each placed prop can override catalogue values with Tiled custom properties:
 *   id, interact (kind or "none"), title, description, locked (doors), variant.
 */

export type InteractKind = 'door' | 'painting' | 'statue' | 'display_case' | 'book' | 'terminal';

export const INTERACT_KINDS: readonly InteractKind[] = [
  'door',
  'painting',
  'statue',
  'display_case',
  'book',
  'terminal',
];

export interface PropDef {
  /**
   * How it is drawn and sorted:
   *  - "object": stands on the floor, depth-sorted with players by its base line
   *  - "wall":   hangs on a wall face (no collision), drawn just in front of that wall
   *  - "decal":  flat on the floor (rugs…), always under players
   */
  layer: 'object' | 'wall' | 'decal';
  /** Collision box [width, height] in px, centred on x, bottom on y. Omit for none. */
  footprint?: [number, number];
  /** Doors: collision box used only when the door is locked. */
  lockedFootprint?: [number, number];
  /** Default interaction kind (Tiled property `interact` can override). */
  interact?: InteractKind;
  /** Where the player must stand to interact, relative to (x, y). Default: [0, 0]. */
  interactOffset?: [number, number];
  /** Interaction distance in px (from interactOffset point to player). Default 44. */
  interactRadius?: number;
  /** Added to y for depth sorting ("wall" props: the wall face's bottom). */
  depthOffset?: number;
}

export const PROP_CATALOG: Record<string, PropDef> = {
  // ---- entrance hall
  column: { layer: 'object', footprint: [28, 14] },
  statue_central: { layer: 'object', footprint: [62, 30], interact: 'statue', interactRadius: 64 },
  reception_desk: { layer: 'object', footprint: [130, 26], interact: 'book', interactOffset: [0, 16], interactRadius: 60 },
  plant: { layer: 'object', footprint: [22, 12] },
  bench: { layer: 'object', footprint: [62, 14] },
  rug: { layer: 'decal' },

  // ---- ancient civilizations
  sarcophagus: { layer: 'object', footprint: [40, 80], interact: 'display_case', interactRadius: 56 },
  hieroglyph_panel: { layer: 'wall', interact: 'painting', interactOffset: [0, 40], depthOffset: 16 },
  obelisk: { layer: 'object', footprint: [24, 16] },
  urn: { layer: 'object', footprint: [20, 10] },
  guardian_statue: { layer: 'object', footprint: [30, 18], interact: 'statue' },

  // ---- display cases (one per variant)
  display_case_mask: { layer: 'object', footprint: [42, 20], interact: 'display_case' },
  display_case_vase: { layer: 'object', footprint: [42, 20], interact: 'display_case' },
  display_case_fossil: { layer: 'object', footprint: [42, 20], interact: 'display_case' },
  display_case_orb: { layer: 'object', footprint: [42, 20], interact: 'display_case' },

  // ---- fine art
  painting_sunset: { layer: 'wall', interact: 'painting', interactOffset: [0, 36], depthOffset: 12 },
  painting_sea: { layer: 'wall', interact: 'painting', interactOffset: [0, 36], depthOffset: 12 },
  painting_portrait: { layer: 'wall', interact: 'painting', interactOffset: [0, 36], depthOffset: 12 },
  painting_abstract: { layer: 'wall', interact: 'painting', interactOffset: [0, 36], depthOffset: 12 },
  painting_night: { layer: 'wall', interact: 'painting', interactOffset: [0, 36], depthOffset: 12 },
  painting_forest: { layer: 'wall', interact: 'painting', interactOffset: [0, 36], depthOffset: 12 },
  bust: { layer: 'object', footprint: [24, 16], interact: 'statue' },

  // ---- science & natural history
  dino_skeleton: { layer: 'object', footprint: [180, 56], interact: 'statue', interactRadius: 110 },
  globe: { layer: 'object', footprint: [22, 12] },
  telescope: { layer: 'object', footprint: [24, 14] },
  lab_table: { layer: 'object', footprint: [58, 20] },

  // ---- archive
  bookshelf: { layer: 'object', footprint: [60, 16], interact: 'book' },
  cabinet: { layer: 'object', footprint: [34, 16] },
  desk_book: { layer: 'object', footprint: [62, 22], interact: 'book' },
  terminal: { layer: 'object', footprint: [28, 14], interact: 'terminal' },

  // ---- architecture
  wall_lamp: { layer: 'wall', depthOffset: 30 },
  sign_archives: { layer: 'wall', depthOffset: 8 },
  /** Door arch over a 2-tile opening in a horizontal wall (x, y = bottom-centre of the opening). */
  arch_2: { layer: 'wall', interact: 'door', lockedFootprint: [64, 64], interactOffset: [0, 16], interactRadius: 56, depthOffset: 1 },
  /** Door arch over a 4-tile opening. */
  arch_4: { layer: 'wall', interact: 'door', lockedFootprint: [128, 64], interactOffset: [0, 16], interactRadius: 80, depthOffset: 1 },
  /** Invisible door in a vertical wall (side passage). x, y = centre-bottom of the passage. */
  door_v: { layer: 'wall', interact: 'door', lockedFootprint: [32, 64], interactRadius: 48, depthOffset: 0 },
};
