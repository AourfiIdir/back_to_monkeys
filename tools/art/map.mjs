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
 * Rooms are empty in this version (honest "en préparation" signs): exhibits come next.
 */
const T = 32;
export const W = 70;
export const H = 47;

/**
 * Interior areas in tiles. `wall` = style of the wall faces seen FROM this area.
 * Zones are parts of a room with their own look: their roomId is the room's.
 */
const AREAS = [
  { roomId: 'nature', name: 'nature', title: 'Nature & Grandes Découvertes', kind: 'room', x: 12, y: 3, w: 46, h: 17, floor: 'moss', wall: 'foliage' },
  { roomId: 'nature', name: 'forest', title: "Forêt de l'île", kind: 'zone', x: 12, y: 3, w: 16, h: 17, floor: 'moss', wall: 'foliage' },
  { roomId: 'nature', name: 'station', title: "Station d'observation", kind: 'zone', x: 28, y: 3, w: 14, h: 17, floor: 'deck', wall: 'station' },
  { roomId: 'nature', name: 'ocean', title: 'Océan', kind: 'zone', x: 42, y: 3, w: 16, h: 17, floor: 'ocean', wall: 'aquarium' },
  { roomId: 'hall', title: "Hall d'accueil", kind: 'room', x: 25, y: 24, w: 20, h: 20, floor: 'terrazzo', wall: 'modern' },
  { roomId: 'tech', title: 'Technologie & Progrès humain', kind: 'room', x: 2, y: 24, w: 20, h: 20, floor: 'labtile', wall: 'lab' },
  { roomId: 'culture', title: 'Renaissance & Avancées culturelles', kind: 'room', x: 48, y: 24, w: 20, h: 10, floor: 'culture', wall: 'culture' },
  { roomId: 'garden', title: "Jardin de mémoire — L'héritage des vies", kind: 'room', x: 48, y: 36, w: 20, h: 8, floor: 'garden', wall: 'garden' },
  // airlocks ("sas") between spaces: walkable, no title change
  { roomId: 'sas-nature', title: '', kind: 'passage', x: 33, y: 20, w: 4, h: 4, floor: 'sas', wall: 'sas' },
  { roomId: 'sas-tech', title: '', kind: 'passage', x: 22, y: 29, w: 3, h: 4, floor: 'sas', wall: 'sas' },
  { roomId: 'sas-culture', title: '', kind: 'passage', x: 45, y: 29, w: 3, h: 4, floor: 'sas', wall: 'sas' },
  { roomId: 'sas-garden', title: '', kind: 'passage', x: 56, y: 34, w: 4, h: 2, floor: 'garden', wall: 'garden' },
];

export function buildMap() {
  const idx = (x, y) => y * W + x;
  const solid = new Array(W * H).fill(true);
  for (const a of AREAS)
    for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) solid[idx(x, y)] = false;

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
  const spawn = (x, y) =>
    objects.push({ id: nextId++, name: `spawn-${nextId}`, type: 'spawn', x, y, width: 0, height: 0, point: true, rotation: 0, visible: true });

  // ------------------------------------------------------------ hall d'accueil (x 800..1440, y 768..1408)
  // north wall: the timeline, the portal to Nature, the leaderboard screen
  prop('timeline_wall', 928, 756, { id: 'hall-timeline', title: 'La frise du futur' });
  prop('portal_nature', 1120, 768);
  prop('leaderboard_screen', 1312, 756, { id: 'hall-leaderboard', title: 'Classements' });
  // signposts next to each airlock (property `room` = room id in shared/content/rooms.json)
  prop('totem_nature', 1222, 832, { id: 'totem-nature', room: 'nature', title: 'Nature & Grandes Découvertes' });
  prop('totem_tech', 846, 916, { id: 'totem-tech', room: 'tech', title: 'Technologie & Progrès humain' });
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
  prop('bench_modern', 906, 1070);
  prop('bench_modern', 1334, 1070);
  for (const [x, y] of [[836, 812], [1404, 812], [836, 1376], [1404, 1376]]) prop('planter_modern', x, y);
  for (const x of [1040, 1090, 1150, 1200]) {
    spawn(x, 1310);
    spawn(x, 1356);
  }
  light(1120, 1080, 320, 1, '#fff6e6');
  light(928, 800, 150, 0.8, '#fff1d6');
  light(1312, 800, 120, 0.7, '#fff1d6');
  light(1000, 1160, 120, 0.7, '#e6fff4');
  light(1240, 1160, 120, 0.7, '#ffe6ec');
  light(906, 1300, 130, 0.7, '#fff6e6');
  light(1120, 1370, 170, 0.8, '#fff6e6');
  for (const [x, y] of [[860, 840], [1380, 840], [860, 1360], [1380, 1360]]) light(x, y, 120, 0.6, '#fff6e6');

  // ------------------------------------------------------------ airlocks
  light(1120, 704, 110, 0.85, '#bfefff');
  light(752, 992, 90, 0.85, '#bfefff');
  light(1488, 992, 90, 0.85, '#bfefff');
  light(1856, 1120, 90, 0.75, '#ffd9b8');

  // ------------------------------------------------------------ technologie & progrès humain (x 64..704, y 768..1408)
  prop('sign_preparation', 384, 1088, { id: 'prep-tech', room: 'tech', title: 'Technologie & Progrès humain' });
  light(384, 1088, 300, 0.95, '#e6f3ff');
  for (const [x, y] of [[180, 860], [590, 860], [180, 1320], [590, 1320]]) light(x, y, 150, 0.6, '#d8f7ee');

  // ------------------------------------------------------------ nature & grandes découvertes (x 384..1856, y 96..640)
  prop('sign_preparation', 1120, 420, { id: 'prep-nature', room: 'nature', title: 'Nature & Grandes Découvertes' });
  light(640, 370, 260, 0.85, '#cfe8a8');
  light(500, 200, 140, 0.55, '#e8f5c0');
  light(780, 540, 140, 0.55, '#e8f5c0');
  light(1120, 370, 230, 0.9, '#fff1d6');
  light(1600, 370, 260, 0.85, '#7cc6ff');
  light(1460, 200, 140, 0.55, '#a9dcff');
  light(1740, 540, 140, 0.55, '#a9dcff');

  // ------------------------------------------------------------ renaissance & avancées culturelles (x 1536..2176, y 768..1088)
  prop('sign_preparation', 1856, 960, { id: 'prep-culture', room: 'culture', title: 'Renaissance & Avancées culturelles' });
  prop('totem_garden', 1950, 1078, { id: 'totem-garden', room: 'garden', title: "L'héritage des vies" });
  light(1856, 928, 260, 0.9, '#ffcf8a');
  light(1640, 880, 150, 0.6, '#ffd9a8');
  light(2070, 880, 150, 0.6, '#ffd9a8');

  // ------------------------------------------------------------ jardin de mémoire (x 1536..2176, y 1152..1408)
  prop('sign_preparation', 1856, 1300, { id: 'prep-garden', room: 'garden', title: "Jardin de mémoire — L'héritage des vies" });
  light(1856, 1280, 260, 0.85, '#ffd9b8');
  light(1640, 1290, 140, 0.55, '#f3e6ff');
  light(2070, 1290, 140, 0.55, '#f3e6ff');

  // ------------------------------------------------------------ layers
  const collision = solid.map((s) => (s ? 1 : 0));
  const rooms = AREAS.map((a) => ({
    id: nextId++,
    name: a.name ?? a.roomId,
    type: a.kind,
    x: a.x * T,
    y: a.y * T,
    width: a.w * T,
    height: a.h * T,
    rotation: 0,
    visible: true,
    properties: [
      { name: 'roomId', type: 'string', value: a.roomId },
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
