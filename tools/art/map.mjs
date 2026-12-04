/**
 * Musée 2046 layout -> Tiled JSON. Everything here can be edited afterwards in Tiled:
 * the collision layer (walls), the "rooms" layer (areas + art styles) and the
 * "objects" layer (spawns, props, lights).
 *
 *            ┌──────────── Nature & Grandes Découvertes ────────────┐
 *            │  forêt (moss)  │ station (deck) │  océan (ocean)     │
 *            └────────────────────┬──sas──┬───────────────────────────┘
 *   ┌── Technologie ──┐       ┌───┴───────┴───┐       ┌── Culture ──┐
 *   │   (labtile)     ├─sas───┤ Hall d'accueil ├───sas─┤ (terracotta)│
 *   │                 │       │  (terrazzo)    │       ├────sas──────┤
 *   │                 │       │                │       │ Jardin de   │
 *   └─────────────────┘       └────────────────┘       │ mémoire     │
 *                                                       └─────────────┘
 * Technology is furnished (four labs around a gallery); the other rooms still show their
 * honest "en préparation" signs.
 */
const T = 32;
export const W = 70;
export const H = 50;

/**
 * Interior areas in tiles. `wall` = style of the wall faces seen FROM this area.
 * Zones are parts of a room with their own look: their roomId is the room's.
 */
const AREAS = [
  { roomId: 'nature', name: 'nature', title: 'Nature & Grandes Découvertes', kind: 'room', x: 12, y: 3, w: 46, h: 17, floor: 'moss', wall: 'foliage' },
  { roomId: 'nature', zone: 'forest', title: "Forêt de l'île", kind: 'zone', x: 12, y: 3, w: 16, h: 17, floor: 'moss', wall: 'foliage' },
  { roomId: 'nature', zone: 'station', title: "Station d'observation", kind: 'zone', x: 28, y: 3, w: 14, h: 17, floor: 'deck', wall: 'station' },
  { roomId: 'nature', zone: 'ocean', title: 'Océan', kind: 'zone', x: 42, y: 3, w: 16, h: 17, floor: 'ocean', wall: 'aquarium' },
  { roomId: 'hall', title: "Hall d'accueil", kind: 'room', x: 25, y: 24, w: 20, h: 20, floor: 'terrazzo', wall: 'modern' },
  // Technology: a research centre. Four labs (zones) around a central gallery; the inner
  // partitions are carved back in buildMap() (TECH_WALLS) with one doorway per lab.
  { roomId: 'tech', title: 'Technologie & Progrès humain', kind: 'room', x: 2, y: 24, w: 20, h: 24, floor: 'labtile', wall: 'lab' },
  { roomId: 'tech', zone: 'gallery', title: 'Galerie des inventions', kind: 'zone', x: 2, y: 34, w: 20, h: 4, floor: 'labtile', wall: 'lab' },
  { roomId: 'tech', zone: 'bioprint', title: 'BioPrint 24', kind: 'zone', x: 12, y: 24, w: 10, h: 10, floor: 'medlab', wall: 'medlab' },
  { roomId: 'tech', zone: 'dreamvision', title: 'DreamVision', kind: 'zone', x: 2, y: 24, w: 9, h: 10, floor: 'dreamlab', wall: 'dreamlab' },
  { roomId: 'tech', zone: 'animalink', title: 'Animalink', kind: 'zone', x: 2, y: 38, w: 9, h: 10, floor: 'vetlab', wall: 'vetlab' },
  { roomId: 'tech', zone: 'memotaste', title: 'MemoTaste', kind: 'zone', x: 12, y: 38, w: 10, h: 10, floor: 'tastelab', wall: 'tastelab' },
  { roomId: 'culture', title: 'Renaissance & Avancées culturelles', kind: 'room', x: 48, y: 24, w: 20, h: 10, floor: 'culture', wall: 'culture' },
  { roomId: 'garden', title: "Jardin de mémoire — L'héritage des vies", kind: 'room', x: 48, y: 36, w: 20, h: 8, floor: 'garden', wall: 'garden' },
  // airlocks ("sas") between spaces: walkable, no title change
  { roomId: 'sas-nature', title: '', kind: 'passage', x: 33, y: 20, w: 4, h: 4, floor: 'sas', wall: 'sas' },
  { roomId: 'sas-tech', title: '', kind: 'passage', x: 22, y: 34, w: 3, h: 4, floor: 'sas', wall: 'sas' },
  { roomId: 'sas-culture', title: '', kind: 'passage', x: 45, y: 29, w: 3, h: 4, floor: 'sas', wall: 'sas' },
  { roomId: 'sas-garden', title: '', kind: 'passage', x: 56, y: 34, w: 4, h: 2, floor: 'garden', wall: 'garden' },
];

/**
 * Inner walls of the Technology room, in tiles: [x0, y0, x1, y1] inclusive, then the
 * doorways carved back into them (one 3-tile door per lab, on the gallery side).
 */
const TECH_WALLS = [
  [2, 33, 21, 33], // north labs | gallery
  [2, 38, 21, 38], // gallery | south labs
  [11, 24, 11, 32], // DreamVision | BioPrint 24
  [11, 39, 11, 47], // Animalink | MemoTaste
];
/** Nature: low rock partitions between the three zones, north half only (the south stays open). */
const NATURE_WALLS = [
  [27, 3, 27, 9], // forest | station
  [42, 3, 42, 9], // station | ocean
];
const TECH_DOORS = [
  [5, 33, 7, 33],
  [15, 33, 17, 33],
  [5, 38, 7, 38],
  [15, 38, 17, 38],
];

export function buildMap() {
  const idx = (x, y) => y * W + x;
  const solid = new Array(W * H).fill(true);
  for (const a of AREAS)
    for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) solid[idx(x, y)] = false;
  const fill = ([x0, y0, x1, y1], v) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) solid[idx(x, y)] = v;
  };
  TECH_WALLS.forEach((r) => fill(r, true));
  TECH_DOORS.forEach((r) => fill(r, false));
  NATURE_WALLS.forEach((r) => fill(r, true));

  let nextId = 1;
  const objects = [];
  const prop = (key, x, y, extra = {}) => {
    const properties = [{ name: 'prop', type: 'string', value: key }];
    for (const [k, v] of Object.entries(extra)) {
      properties.push({ name: k, type: typeof v === 'boolean' ? 'bool' : typeof v === 'number' ? 'float' : 'string', value: v });
    }
    objects.push({ id: nextId++, name: extra.id ?? '', type: 'prop', x, y, width: 0, height: 0, point: true, rotation: 0, visible: true, properties });
  };
  const light = (x, y, radius, intensity = 0.85, color = '#ffd89a') => {
    objects.push({
      id: nextId++, name: '', type: 'light', x, y, width: 0, height: 0, point: true, rotation: 0, visible: true,
      properties: [
        { name: 'radius', type: 'float', value: radius },
        { name: 'intensity', type: 'float', value: intensity },
        { name: 'color', type: 'string', value: color },
      ],
    });
  };
  /** Named places the server can move a visitor to (room plan: "back to the entrance"…). */
  const waypoint = (name, x, y) =>
    objects.push({ id: nextId++, name, type: 'waypoint', x, y, width: 0, height: 0, point: true, rotation: 0, visible: true });
  /** An exhibit object: `exhibit` = id in shared/content/exhibits.json, `item` = preselected item. */
  const exhibit = (key, x, y, id, extra = {}) => prop(key, x, y, { id: extra.item ? `${id}-${extra.item}` : id, exhibit: id, ...extra });
  const spawn = (x, y) =>
    objects.push({ id: nextId++, name: `spawn-${nextId}`, type: 'spawn', x, y, width: 0, height: 0, point: true, rotation: 0, visible: true });

  // ------------------------------------------------------------ hall d'accueil (x 800..1440, y 768..1408)
  // north wall, read left to right: the fresco of humanity (up to 2006), the portal to
  // Nature, the timeline of the future (2006 -> 2046)
  prop('hall_fresco', 920, 756, { id: 'hall-fresco', title: "La grande fresque de l'humanité" });
  prop('portal_nature', 1120, 768);
  prop('timeline_wall', 1322, 756, { id: 'hall-timeline', title: 'La frise du futur' });
  // Mission 2046 leaderboard: a free-standing screen next to the Mission counter
  prop('leaderboard_kiosk', 1336, 1076, { id: 'hall-leaderboard', title: 'Classements' });
  // signposts next to each airlock (property `room` = room id in shared/content/rooms.json)
  prop('totem_nature', 1222, 832, { id: 'totem-nature', room: 'nature', title: 'Nature & Grandes Découvertes' });
  prop('totem_tech', 846, 1072, { id: 'totem-tech', room: 'tech', title: 'Technologie & Progrès humain' });
  prop('totem_culture', 1394, 916, { id: 'totem-culture', room: 'culture', title: 'Renaissance & Avancées culturelles' });
  // centre: the sculpture, the two counters, the meeting point
  prop('hall_sculpture', 1120, 1000, { id: 'hall-sculpture', title: 'Le Sablier de 2046', description: "Le haut du sablier est rempli d'étoiles, le bas de sable doré : ce que l'on imaginait est devenu ce que l'on raconte. Le futur est devenu notre histoire." });
  prop('counter_discovery', 1000, 1148, { id: 'counter-discovery', mode: 'discovery', title: 'Guichet Discovery Tour' });
  prop('counter_mission', 1240, 1148, { id: 'counter-mission', mode: 'mission', title: 'Guichet Mission 2046' });
  prop('meeting_point', 1120, 1236);
  // entrance side: welcome desk, slogan inlaid in the floor
  prop('info_desk', 906, 1290, { id: 'hall-info', title: "Point d'accueil" });
  prop('slogan_floor', 1120, 1402);
  prop('bench_modern', 1334, 1262);
  prop('bench_modern', 930, 900);
  // (not against the north wall: they would hide the fresco and the timeline)
  for (const [x, y] of [[836, 960], [1404, 1190], [836, 1376], [1404, 1376]]) prop('planter_modern', x, y);
  for (const x of [1040, 1090, 1150, 1200]) {
    spawn(x, 1310);
    spawn(x, 1356);
  }
  light(1120, 1080, 320, 1, '#fff6e6');
  light(920, 820, 170, 0.85, '#fff1d6');
  light(1322, 800, 150, 0.8, '#fff1d6');
  light(1000, 1160, 120, 0.7, '#e6fff4');
  light(1240, 1160, 120, 0.7, '#ffe6ec');
  light(906, 1300, 130, 0.7, '#fff6e6');
  light(1120, 1370, 170, 0.8, '#fff6e6');
  for (const [x, y] of [[860, 840], [1380, 840], [860, 1360], [1380, 1360]]) light(x, y, 120, 0.6, '#fff6e6');

  // ------------------------------------------------------------ airlocks
  light(1120, 704, 110, 0.85, '#bfefff');
  light(752, 1152, 90, 0.85, '#bfefff');
  light(1488, 992, 90, 0.85, '#bfefff');
  light(1856, 1120, 90, 0.75, '#ffd9b8');

  // ------------------------------------------------------------ technologie & progrès humain (x 64..704, y 768..1536)
  // Gallery (y 1088..1216): the room's entrance, its plan, the four lab doors.
  prop('tech_plan', 650, 1112, { id: 'tech-plan', room: 'tech', title: 'Plan du centre de recherche' });
  prop('planter_modern', 92, 1118);
  prop('planter_modern', 92, 1210);
  // lab doors (bottom-centre of the doorway) and the glass panes on the low partitions
  prop('lab_portal', 528, 1088, { id: 'portal-bioprint', zone: 'bioprint' });
  prop('lab_portal', 208, 1088, { id: 'portal-dreamvision', zone: 'dreamvision' });
  prop('lab_portal', 208, 1248, { id: 'portal-animalink', zone: 'animalink' });
  prop('lab_portal', 528, 1248, { id: 'portal-memotaste', zone: 'memotaste' });
  for (const y of [1088, 1248])
    for (const [x0, x1] of [[2, 4], [8, 10], [12, 14], [18, 21]])
      prop('glass_partition', ((x0 + x1 + 1) / 2) * 32, y, { tiles: x1 - x0 + 1 });
  light(200, 1150, 170, 0.7, '#eef7f5');
  light(540, 1150, 170, 0.75, '#eef7f5');

  // Zone 1 — BioPrint 24 (north-east lab, x 384..704, y 768..1056): regenerative medicine
  exhibit('bp_printer', 544, 950, 'bp-printer');
  exhibit('bp_screen', 600, 756, 'bp-screen');
  exhibit('bp_cells', 436, 812, 'bp-cells');
  exhibit('bp_archive', 672, 808, 'bp-archive');
  exhibit('bp_limits', 480, 862, 'bp-limits');
  exhibit('bp_organ', 420, 920, 'bp-organs', { item: 'heart' });
  exhibit('bp_organ', 420, 1000, 'bp-organs', { item: 'kidney' });
  exhibit('bp_organ', 670, 920, 'bp-organs', { item: 'liver' });
  exhibit('bp_organ', 670, 1000, 'bp-organs', { item: 'lungs' });
  light(544, 900, 230, 1, '#eef7ff');
  light(600, 800, 110, 0.55, '#c9ecff');
  light(420, 960, 110, 0.5, '#ffeef0');

  // Zone 2 — DreamVision (north-west lab, x 64..352): sleep and brain lab, darker and blue
  exhibit('dv_bed', 208, 950, 'dv-helmet');
  exhibit('dv_library', 150, 756, 'dv-library');
  exhibit('dv_station', 290, 812, 'dv-station');
  exhibit('dv_brain', 96, 900, 'dv-brain');
  exhibit('dv_safe', 316, 990, 'dv-safe');
  exhibit('dv_notebook', 100, 1010, 'dv-notebook');
  light(208, 900, 200, 0.5, '#8ea6ff');
  light(150, 810, 120, 0.45, '#c3b4ff');
  light(300, 830, 100, 0.4, '#9fd8ff');

  // Zone 3 — Animalink (south-west lab, x 64..352, y 1248..1536): veterinary and behaviour lab
  exhibit('al_implant', 208, 1410, 'al-implant');
  exhibit('al_station', 120, 1310, 'al-station');
  exhibit('al_cat', 300, 1312, 'al-animals', { item: 'cat' });
  exhibit('al_dog', 310, 1440, 'al-animals', { item: 'dog' });
  exhibit('al_archive', 100, 1440, 'al-archive');
  exhibit('al_vetfile', 130, 1494, 'al-vetfile');
  exhibit('al_charter', 280, 1500, 'al-charter');
  light(208, 1380, 210, 0.9, '#f4f8ea');
  light(300, 1300, 110, 0.5, '#fff1d8');
  light(120, 1460, 110, 0.5, '#eaf6ff');

  // Zone 4 — MemoTaste (south-east lab, x 384..704): sensory food lab, warmer
  exhibit('mt_machine', 544, 1420, 'mt-machine');
  exhibit('mt_helmet', 640, 1300, 'mt-helmet');
  exhibit('mt_screen', 660, 1400, 'mt-screen');
  exhibit('mt_library', 440, 1494, 'mt-library');
  exhibit('mt_dishes', 620, 1494, 'mt-dishes');
  exhibit('mt_notebooks', 440, 1310, 'mt-notebooks');
  light(544, 1380, 230, 1, '#ffe2b6');
  light(620, 1480, 120, 0.55, '#ffd4a3');
  light(440, 1300, 110, 0.5, '#fff0d6');

  // ------------------------------------------------------------ nature & grandes découvertes (x 384..1856, y 96..640)
  // An expedition (plan doc): forest of the island (dodo, 2037) → observation station
  // (natural hybrids, 2040) → ocean (the Bermuda creature, 2043). Entrance from the hall in the
  // station's south wall (x 1056..1184).
  // Zone 1 — forest (x 384..864): the dodo enclosure by the stream (north-west), the three
  // clues, the ornithologists' camp (start of « Retrouver le dodo »), protection rules.
  exhibit('nat_dodo', 580, 300, 'nat-dodo');
  exhibit('nat_tracks', 640, 420, 'nat-tracks');
  exhibit('nat_feather', 470, 470, 'nat-feather');
  exhibit('nat_seeds', 770, 300, 'nat-seeds');
  exhibit('nat_camp', 610, 572, 'nat-notebook');
  exhibit('nat_board', 806, 560, 'nat-protect', { accent: 'forest' });
  for (const [x, y, v] of [[412, 140, 0], [476, 124, 1], [700, 124, 2], [836, 150, 0], [410, 330, 1], [412, 600, 2], [770, 440, 1], [520, 610, 0]])
    prop('nat_tree', x, y, { variant: v });
  light(560, 250, 220, 0.75, '#d8f0a0');
  light(640, 470, 200, 0.6, '#e6f5b0');
  light(800, 560, 120, 0.5, '#fff1c8');
  light(440, 560, 120, 0.45, '#c8e890');
  // Zone 2 — station (x 896..1344): compatibility map on the north wall, four specimen tanks,
  // the identification desk (« Identifier les hybrides »), the ethics board (« Trancher un dilemme »).
  exhibit('nat_compat', 1120, 84, 'nat-compat');
  exhibit('nat_tank', 960, 280, 'nat-specimens', { item: 'pizzly' });
  exhibit('nat_tank', 1040, 280, 'nat-specimens', { item: 'narluga' });
  exhibit('nat_tank', 1200, 280, 'nat-specimens', { item: 'coyloup' });
  exhibit('nat_tank', 1280, 280, 'nat-specimens', { item: 'morpho' });
  exhibit('nat_idlab', 990, 470, 'nat-idlab');
  exhibit('nat_ethics', 1250, 470, 'nat-ethics');
  light(1120, 230, 240, 0.85, '#fff1d6');
  light(990, 500, 140, 0.6, '#fff6e6');
  light(1250, 500, 140, 0.6, '#fff6e6');
  // Zone 3 — ocean (x 1376..1856): the big window (creature silhouette), the sonar console
  // (« Analyser les données de l'expédition »), hydrophones, map of disappearances, archives.
  exhibit('nat_window', 1616, 84, 'nat-creature');
  exhibit('nat_sonar', 1470, 340, 'nat-sonar');
  exhibit('nat_hydro', 1784, 340, 'nat-hydro');
  exhibit('nat_bmap', 1616, 480, 'nat-bmap');
  exhibit('nat_archive', 1800, 580, 'nat-archive');
  light(1616, 200, 260, 0.85, '#7cc6ff');
  light(1470, 400, 140, 0.55, '#a9dcff');
  light(1784, 400, 140, 0.55, '#a9dcff');
  light(1616, 540, 170, 0.5, '#9fd8ff');

  // ------------------------------------------------------------ renaissance & avancées culturelles (x 1536..2176, y 768..1088)
  prop('sign_preparation', 1856, 960, { id: 'prep-culture', room: 'culture', title: 'Renaissance & Avancées culturelles' });
  prop('totem_garden', 1950, 1078, { id: 'totem-garden', room: 'garden', title: "L'héritage des vies" });
  light(1856, 928, 260, 0.9, '#ffcf8a');
  light(1640, 880, 150, 0.6, '#ffd9a8');
  light(2070, 880, 150, 0.6, '#ffd9a8');

  // ------------------------------------------------------------ jardin de mémoire (x 1536..2176, y 1152..1408)
  // Calm garden, evening light, no macabre symbol (plan doc): four stelae against the north wall
  // (one fictional life each), the message stone at the entrance, a reflecting pool, the charter.
  exhibit('garden_message', 1856, 1214, 'garden-message', { title: 'La pierre du message' });
  exhibit('garden_stele', 1604, 1180, 'garden-ines', { title: 'Inès Belkacem' });
  exhibit('garden_stele', 1712, 1180, 'garden-samuel', { title: 'Samuel Okoro' });
  exhibit('garden_stele', 2000, 1180, 'garden-odette', { title: 'Odette Marchal' });
  exhibit('garden_stele', 2108, 1180, 'garden-tavita', { title: 'Tavita Faleolo' });
  exhibit('garden_charter', 1648, 1330, 'garden-charter', { title: 'Charte du souvenir' });
  prop('garden_pond', 1856, 1344);
  prop('bench_modern', 2064, 1330);
  for (const [x, y] of [[1566, 1262], [2146, 1262]]) prop('garden_tree', x, y);
  for (const [x, y] of [[1580, 1398], [2132, 1398]]) prop('garden_tree', x, y, { variant: 'shrub' });
  for (const [x, y] of [[1772, 1236], [1940, 1236], [1756, 1396], [1956, 1396]]) prop('garden_lantern', x, y);

  // ------------------------------------------------------------ waypoints (room plan: entrances, back to the hall)
  waypoint('hall', 1120, 1310);
  waypoint('tech', 660, 1160);
  waypoint('tech-bioprint', 528, 1030);
  waypoint('tech-dreamvision', 208, 1030);
  waypoint('tech-animalink', 208, 1276);
  waypoint('tech-memotaste', 528, 1276);
  waypoint('nature', 1120, 600);
  waypoint('culture', 1580, 990);
  waypoint('garden', 1856, 1190);
  light(1856, 1300, 220, 0.75, '#ffc98f'); // evening light over the pool
  light(1658, 1210, 150, 0.6, '#ffe2b8'); // west stelae
  light(2054, 1210, 150, 0.6, '#ffe2b8'); // east stelae
  light(1772, 1250, 90, 0.45, '#ffcf8a'); // lanterns
  light(1940, 1250, 90, 0.45, '#ffcf8a');
  light(1640, 1370, 130, 0.45, '#d9c8ff'); // lavender dusk in the corners
  light(2080, 1370, 130, 0.45, '#d9c8ff');

  // ------------------------------------------------------------ layers
  const collision = solid.map((s) => (s ? 1 : 0));
  const rooms = AREAS.map((a) => ({
    id: nextId++,
    name: a.name ?? a.zone ?? a.roomId,
    type: a.kind,
    x: a.x * T,
    y: a.y * T,
    width: a.w * T,
    height: a.h * T,
    rotation: 0,
    visible: true,
    properties: [
      { name: 'roomId', type: 'string', value: a.roomId },
      ...(a.zone ? [{ name: 'zone', type: 'string', value: a.zone }] : []),
      { name: 'title', type: 'string', value: a.title },
      { name: 'floor', type: 'string', value: a.floor },
      { name: 'wall', type: 'string', value: a.wall },
    ],
  }));

  return {
    compressionlevel: -1,
    type: 'map',
    version: '1.10',
    tiledversion: '1.10.2',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: W,
    height: H,
    tilewidth: T,
    tileheight: T,
    nextlayerid: 4,
    nextobjectid: nextId,
    layers: [
      { id: 1, name: 'collision', type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 0.6, visible: true, data: collision },
      { id: 2, name: 'rooms', type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects: rooms },
      { id: 3, name: 'objects', type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects },
    ],
    tilesets: [
      {
        firstgid: 1,
        name: 'editor',
        image: 'editor-tiles.png',
        imagewidth: 64,
        imageheight: 32,
        tilewidth: 32,
        tileheight: 32,
        columns: 2,
        tilecount: 2,
        margin: 0,
        spacing: 0,
      },
    ],
  };
}
