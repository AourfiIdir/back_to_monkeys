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

export type InteractKind =
  | 'door'
  | 'painting'
  | 'statue'
  | 'display_case'
  | 'book'
  | 'terminal'
  /** Registration counter (guichet) of a visit mode. */
  | 'counter'
  /** The interactive timeline wall of the hall. */
  | 'timeline'
  /** Information point: desk, room sign, "en préparation" sign. */
  | 'info'
  /** Wall screen (leaderboard…). */
  | 'screen'
  /** Museum exhibit: Tiled property `exhibit` = id in shared/content/exhibits.json (optional `item`). */
  | 'exhibit'
  /** Room plan: zones of the room, back to the entrance, back to the hall. */
  | 'plan';

export const INTERACT_KINDS: readonly InteractKind[] = [
  'door',
  'painting',
  'statue',
  'display_case',
  'book',
  'terminal',
  'counter',
  'timeline',
  'info',
  'screen',
  'exhibit',
  'plan',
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
  /**
   * Extra collision in front (south) of the footprint, in px: keeps visitors (a round body
   * wider than their feet box) from sinking into the object and its museum label stand.
   */
  frontPad?: number;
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
  // ---- Musée 2046: contemporary hall
  /** Registration counters; Tiled property `mode` = "discovery" | "mission". */
  counter_discovery: { layer: 'object', footprint: [92, 22], interact: 'counter', interactOffset: [0, 20], interactRadius: 60 },
  counter_mission: { layer: 'object', footprint: [92, 22], interact: 'counter', interactOffset: [0, 20], interactRadius: 60 },
  info_desk: { layer: 'object', footprint: [104, 24], interact: 'info', interactOffset: [0, 20], interactRadius: 62 },
  timeline_wall: { layer: 'wall', interact: 'timeline', interactOffset: [0, 40], interactRadius: 96, depthOffset: 12 },
  leaderboard_screen: { layer: 'wall', interact: 'screen', interactOffset: [0, 40], interactRadius: 60, depthOffset: 12 },
  leaderboard_kiosk: { layer: 'object', footprint: [72, 14], interact: 'screen', interactOffset: [0, 20], interactRadius: 56 },
  /** The big fresco of humanity (image provided by the team), on the hall's north wall. */
  hall_fresco: { layer: 'wall', interact: 'painting', interactOffset: [0, 40], interactRadius: 110, depthOffset: 12 },
  hall_sculpture: { layer: 'object', footprint: [58, 24], interact: 'statue', interactRadius: 66 },
  slogan_floor: { layer: 'decal' },
  meeting_point: { layer: 'decal' },
  bench_modern: { layer: 'object', footprint: [62, 14] },
  planter_modern: { layer: 'object', footprint: [26, 14] },
  /** Frame over the 4-tile opening towards a room (wall-mounted). */
  portal_nature: { layer: 'wall', depthOffset: 1 },
  /** Standing room signs; Tiled property `room` = room id. */
  totem_tech: { layer: 'object', footprint: [20, 10], interact: 'info', interactRadius: 52 },
  totem_nature: { layer: 'object', footprint: [20, 10], interact: 'info', interactRadius: 52 },
  totem_culture: { layer: 'object', footprint: [20, 10], interact: 'info', interactRadius: 52 },
  totem_garden: { layer: 'object', footprint: [20, 10], interact: 'info', interactRadius: 52 },
  /** "Salle en préparation" easel (honest placeholder until the room is furnished). */
  sign_preparation: { layer: 'object', footprint: [34, 10], interact: 'info', interactRadius: 54 },

  // ---- Musée 2046: Technologie & Progrès humain (salle 1). Every exhibit prop carries a Tiled
  // property `exhibit` (id in shared/content/exhibits.json) and optionally `item` (preselected item).
  /** Room plan lectern at the room's entrance. */
  tech_plan: { layer: 'object', frontPad: 14, footprint: [40, 12], interact: 'plan', interactOffset: [0, 18], interactRadius: 52 },
  // ---- Nature & Grandes Découvertes (forest / station / ocean); `exhibit` = nat-…
  /** Dodo enclosure: low fence, stream, tambalacoque tree, nest, two adults and a chick. */
  nat_dodo: { layer: 'object', frontPad: 10, footprint: [176, 80], interact: 'exhibit', interactOffset: [0, 24], interactRadius: 92 },
  /** Mud slab with dodo tracks (walkable). */
  nat_tracks: { layer: 'decal', interact: 'exhibit', interactOffset: [0, -10], interactRadius: 50 },
  /** Small field display case: feathers. */
  nat_feather: { layer: 'object', frontPad: 14, footprint: [30, 18], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 48 },
  /** Small field display case: tambalacoque seeds. */
  nat_seeds: { layer: 'object', frontPad: 14, footprint: [30, 18], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 48 },
  /** Ornithologists' camp: field table, notebooks, binoculars, small tent. */
  nat_camp: { layer: 'object', frontPad: 14, footprint: [96, 36], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 64 },
  /** Wooden information board (`accent` = zone colour). */
  nat_board: { layer: 'object', frontPad: 14, footprint: [60, 12], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 54 },
  /** Forest tree (collision = trunk only); `variant` 0-2 = shape. */
  nat_tree: { layer: 'object', footprint: [24, 14] },
  /** Compatibility map: wall screen. */
  nat_compat: { layer: 'wall', interact: 'exhibit', interactOffset: [0, 46], interactRadius: 70, depthOffset: 12 },
  /** Specimen tank with a small hybrid model; `item` = specimen. */
  nat_tank: { layer: 'object', frontPad: 14, footprint: [36, 24], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 44 },
  /** Identification desk: microscope + terminal. */
  nat_idlab: { layer: 'object', frontPad: 14, footprint: [84, 32], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 60 },
  /** Ethics board: three panels (trade / military / protection). */
  nat_ethics: { layer: 'object', frontPad: 14, footprint: [100, 14], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 64 },
  /** Big underwater window on the north wall, the creature's silhouette passing behind. */
  nat_window: { layer: 'wall', interact: 'exhibit', interactOffset: [0, 56], interactRadius: 110, depthOffset: 12 },
  /** Ship's sonar console. */
  nat_sonar: { layer: 'object', frontPad: 14, footprint: [92, 34], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 64 },
  /** Hydrophone listening post (headphones). */
  nat_hydro: { layer: 'object', frontPad: 14, footprint: [56, 30], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 54 },
  /** Map table of the Bermuda triangle. */
  nat_bmap: { layer: 'object', frontPad: 14, footprint: [112, 56], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 72 },
  /** Expedition archive cabinet with the open logbook. */
  nat_archive: { layer: 'object', frontPad: 14, footprint: [52, 22], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 52 },
  // ---- memorial garden « L'héritage des vies »
  /** Memorial stele with a screen (portrait + story), against the north wall; `exhibit` = garden-…. */
  garden_stele: { layer: 'object', frontPad: 14, footprint: [46, 26], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 50 },
  /** The garden's message, engraved in a flat stone set in the lawn (walkable). */
  garden_message: { layer: 'decal', interact: 'exhibit', interactOffset: [0, -14], interactRadius: 46 },
  /** Lectern with the consent charter. */
  garden_charter: { layer: 'object', frontPad: 14, footprint: [34, 12], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 48 },
  /** Reflecting pool with water lilies and floating lights. */
  garden_pond: { layer: 'object', footprint: [160, 60] },
  /** Small tree (olive-like) in a stone ring. */
  garden_tree: { layer: 'object', footprint: [30, 16] },
  /** Low stone lantern (evening light). */
  garden_lantern: { layer: 'object', footprint: [14, 10] },
  /** Frame + sign over a lab doorway (x, y = bottom-centre of the doorway); `zone` = zone id. */
  lab_portal: { layer: 'object', interact: 'info', interactOffset: [0, -16], interactRadius: 34 },
  /** Glass panes on a low partition wall (decorative); `tiles` = length. */
  glass_partition: { layer: 'object' },
  // BioPrint 24
  bp_printer: { layer: 'object', frontPad: 14, footprint: [84, 48], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 74 },
  bp_screen: { layer: 'wall', interact: 'exhibit', interactOffset: [0, 46], interactRadius: 62, depthOffset: 12 },
  bp_cells: { layer: 'object', frontPad: 14, footprint: [70, 22], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 56 },
  bp_archive: { layer: 'object', frontPad: 14, footprint: [40, 20], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 52 },
  bp_limits: { layer: 'object', frontPad: 14, footprint: [40, 10], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 50 },
  bp_organ: { layer: 'object', frontPad: 14, footprint: [30, 22], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 42 },
  // DreamVision
  dv_bed: { layer: 'object', frontPad: 14, footprint: [96, 44], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 74 },
  dv_library: { layer: 'wall', interact: 'exhibit', interactOffset: [0, 46], interactRadius: 62, depthOffset: 12 },
  dv_station: { layer: 'object', frontPad: 14, footprint: [64, 22], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 56 },
  dv_brain: { layer: 'object', frontPad: 14, footprint: [30, 20], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 50 },
  dv_safe: { layer: 'object', frontPad: 14, footprint: [36, 24], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 50 },
  dv_notebook: { layer: 'object', frontPad: 14, footprint: [56, 22], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 52 },
  // Animalink
  al_implant: { layer: 'object', frontPad: 14, footprint: [44, 30], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 60 },
  al_station: { layer: 'object', frontPad: 14, footprint: [64, 22], interact: 'exhibit', interactOffset: [0, 20], interactRadius: 56 },
  al_cat: { layer: 'object', frontPad: 14, footprint: [32, 24], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 52 },
  al_dog: { layer: 'object', frontPad: 14, footprint: [44, 26], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 56 },
  al_archive: { layer: 'object', frontPad: 14, footprint: [36, 16], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 50 },
  al_vetfile: { layer: 'object', frontPad: 14, footprint: [52, 22], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 52 },
  al_charter: { layer: 'object', frontPad: 14, footprint: [36, 10], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 50 },
  // MemoTaste
  mt_machine: { layer: 'object', frontPad: 14, footprint: [80, 40], interact: 'exhibit', interactOffset: [0, 22], interactRadius: 70 },
  mt_helmet: { layer: 'object', frontPad: 14, footprint: [26, 18], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 48 },
  mt_screen: { layer: 'object', frontPad: 14, footprint: [48, 14], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 52 },
  mt_library: { layer: 'object', frontPad: 14, footprint: [80, 18], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 56 },
  mt_dishes: { layer: 'object', frontPad: 14, footprint: [86, 26], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 60 },
  mt_notebooks: { layer: 'object', frontPad: 14, footprint: [56, 22], interact: 'exhibit', interactOffset: [0, 18], interactRadius: 52 },

  // ---- entrance hall (classic set, kept for reuse)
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
