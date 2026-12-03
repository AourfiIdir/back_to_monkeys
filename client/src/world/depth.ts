/**
 * Draw order. Everything standing in the world (players, props, wall faces)
 * is sorted by the y of its base line (0 .. map height). Flat things sit below,
 * lighting and markers above.
 */
export const DEPTH = {
  floor: -100_000,
  decal: -90_000,
  contactShadow: -80_000,
  characterShadow: -70_000,
  // 0 .. mapHeight: y-sorted objects
  glow: 100_000,
  lighting: 110_000,
  marker: 115_000,
  label: 120_000,
} as const;
