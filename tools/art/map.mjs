/**
 * Museum layout -> Tiled JSON. Everything here can be edited afterwards in Tiled:
 * the collision layer (walls), the "rooms" layer (areas + art styles) and the
 * "objects" layer (spawns, props, lights).
 */
const T = 32;
export const W = 60;
export const H = 45;

/** Interior areas in tiles. `wall` = style of the wall faces seen FROM this area. */
const AREAS = [
  { roomId: 'ancient', title: 'Civilisations anciennes', kind: 'room', x: 2, y: 3, w: 16, h: 13, floor: 'sandstone', wall: 'ancient' },
  { roomId: 'archive', title: 'Archives — accès restreint', kind: 'room', x: 24, y: 5, w: 12, h: 11, floor: 'planks', wall: 'archive' },
  { roomId: 'art', title: 'Galerie des Beaux-Arts', kind: 'room', x: 42, y: 3, w: 16, h: 13, floor: 'parquet', wall: 'art' },
  { roomId: 'gallery', title: 'Grande Galerie', kind: 'room', x: 2, y: 18, w: 56, h: 4, floor: 'checker', wall: 'corridor' },
  { roomId: 'science', title: 'Sciences & Histoire naturelle', kind: 'room', x: 2, y: 24, w: 16, h: 17, floor: 'stone', wall: 'science' },
  { roomId: 'hall', title: "Grand Hall d'entrée", kind: 'room', x: 22, y: 24, w: 16, h: 18, floor: 'marble', wall: 'hall' },
  // door openings / passages (walkable, no title change)
  { roomId: 'door-ancient', title: '', kind: 'passage', x: 9, y: 16, w: 2, h: 2, floor: 'marble', wall: 'corridor' },
  { roomId: 'door-archive', title: '', kind: 'passage', x: 29, y: 16, w: 2, h: 2, floor: 'marble', wall: 'corridor' },
  { roomId: 'door-art', title: '', kind: 'passage', x: 49, y: 16, w: 2, h: 2, floor: 'marble', wall: 'corridor' },
  { roomId: 'door-science', title: '', kind: 'passage', x: 8, y: 22, w: 2, h: 2, floor: 'marble', wall: 'science' },
  { roomId: 'door-hall', title: '', kind: 'passage', x: 28, y: 22, w: 4, h: 2, floor: 'marble', wall: 'hall' },
  { roomId: 'passage-science-hall', title: '', kind: 'passage', x: 18, y: 32, w: 4, h: 2, floor: 'checker', wall: 'hall' },
];

const PAINT = ['sunset', 'sea', 'portrait', 'abstract', 'night', 'forest'];
const PAINT_TITLES = {
  sunset: 'Tableau — Crépuscule',
  sea: 'Tableau — Marine',
  portrait: 'Tableau — Portrait',
  abstract: 'Tableau — Composition',
  night: 'Tableau — Nocturne',
  forest: 'Tableau — Sous-bois',
};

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

  // ------------------------------------------------------------ grand entrance hall
  prop('rug', 960, 1080);
  prop('statue_central', 960, 1040, { id: 'hall-statue', title: 'La Muse aux étoiles' });
  for (const y of [880, 1040, 1200]) {
    prop('column', 760, y);
    prop('column', 1160, y);
  }
  prop('plant', 730, 800);
  prop('plant', 1190, 800);
  prop('bench', 820, 1262);
  prop('bench', 1100, 1262);
  prop('reception_desk', 960, 1300, { id: 'hall-desk', title: "Bureau d'accueil" });
  prop('arch_4', 960, 768, { id: 'door-hall-gallery', title: 'Passage vers la Grande Galerie' });
  for (const x of [760, 860, 1060, 1160]) prop('wall_lamp', x, 744);
  prop('door_v', 688, 1088, { id: 'door-hall-science', title: 'Passage vers les Sciences' });
  for (const x of [880, 930, 990, 1040]) {
    spawn(x, 1120);
    spawn(x, 1180);
  }
  light(960, 960, 280, 1);
  for (const [x, y] of [[760, 860], [1160, 860], [760, 1200], [1160, 1200]]) light(x, y, 170, 0.8);
  light(960, 1260, 170, 0.8);
  light(960, 780, 130, 0.6);

  // ------------------------------------------------------------ main gallery (corridor)
  // (gap around x=850 is kept for the archive sign)
  const corridorPaintings = [160, 448, 640, 1120, 1280, 1440, 1760];
  corridorPaintings.forEach((x, i) => {
    const v = PAINT[i % PAINT.length];
    prop(`painting_${v}`, x, 564, { id: `gallery-painting-${i + 1}`, title: PAINT_TITLES[v] });
    light(x, 600, 95, 0.75);
  });
  for (const x of [96, 544, 1056, 1504, 1696]) prop('wall_lamp', x, 548);
  prop('sign_archives', 850, 540);
  prop('arch_2', 320, 576, { id: 'door-ancient', title: 'Entrée — Civilisations anciennes' });
  prop('arch_2', 960, 576, { id: 'door-archive', title: 'Entrée — Archives', restricted: true });
  prop('arch_2', 1600, 576, { id: 'door-art', title: 'Entrée — Beaux-Arts' });
  prop('plant', 92, 690);
  prop('plant', 1828, 690);
  prop('bench', 480, 692);
  prop('bench', 1440, 692);
  for (let x = 128; x <= 1800; x += 192) light(x, 650, 150, 0.7);

  // ------------------------------------------------------------ ancient civilizations
  for (const x of [160, 320, 480]) prop('hieroglyph_panel', x, 88, { id: `ancient-panel-${x}`, title: 'Fresque hiéroglyphique' });
  for (const x of [240, 400]) prop('wall_lamp', x, 68);
  prop('sarcophagus', 160, 340, { id: 'ancient-sarcophagus-1', title: 'Sarcophage doré' });
  prop('sarcophagus', 480, 340, { id: 'ancient-sarcophagus-2', title: 'Sarcophage peint' });
  prop('obelisk', 240, 220);
  prop('obelisk', 400, 220);
  prop('guardian_statue', 320, 250, { id: 'ancient-guardian', title: 'Gardien de pierre' });
  prop('display_case_mask', 320, 420, { id: 'ancient-mask', title: 'Masque cérémoniel' });
  for (const [x, y] of [[92, 150], [548, 150], [92, 496], [548, 496]]) prop('urn', x, y);
  light(320, 300, 240, 0.9);
  light(160, 170, 140, 0.7);
  light(480, 170, 140, 0.7);
  light(320, 440, 130, 0.75);
  light(160, 300, 110, 0.55);
  light(480, 300, 110, 0.55);

  // ------------------------------------------------------------ restricted archive
  for (const x of [816, 896, 1024, 1104]) prop('bookshelf', x, 182, { id: `archive-shelf-${x}`, title: 'Étagère de registres' });
  prop('cabinet', 790, 300);
  prop('cabinet', 790, 380);
  prop('cabinet', 1130, 300);
  prop('desk_book', 960, 330, { id: 'archive-ledger', title: 'Registre des acquisitions' });
  prop('display_case_orb', 870, 452, { id: 'archive-orb', title: 'Objet non identifié' });
  prop('terminal', 1110, 452, { id: 'archive-terminal', title: "Terminal d'archives" });
  light(960, 320, 170, 0.7);
  light(870, 440, 110, 0.75, '#9fe0ff');
  light(1110, 440, 90, 0.6, '#8ff0c0');
  light(840, 230, 100, 0.45);

  // ------------------------------------------------------------ fine art gallery
  [1408, 1536, 1664, 1792].forEach((x, i) => {
    const v = PAINT[(i + 2) % PAINT.length];
    prop(`painting_${v}`, x, 84, { id: `art-painting-${i + 1}`, title: PAINT_TITLES[v] });
    light(x, 124, 95, 0.9);
  });
  prop('bust', 1440, 300, { id: 'art-bust-1', title: 'Buste — Le Penseur souriant' });
  prop('bust', 1760, 300, { id: 'art-bust-2', title: 'Buste — La Rêveuse' });
  prop('bench', 1600, 262);
  prop('bench', 1600, 380);
  prop('display_case_vase', 1440, 452, { id: 'art-vase', title: 'Vase émaillé' });
  prop('display_case_mask', 1760, 452, { id: 'art-mask', title: 'Masque doré' });
  prop('plant', 1372, 300);
  prop('plant', 1828, 300);
  light(1600, 320, 230, 0.85);
  light(1440, 300, 100, 0.6);
  light(1760, 300, 100, 0.6);
  light(1440, 450, 100, 0.6);
  light(1760, 450, 100, 0.6);

  // ------------------------------------------------------------ science & natural history
  prop('painting_forest', 160, 756, { id: 'science-painting-1', title: 'Planche botanique' });
  prop('painting_night', 480, 756, { id: 'science-painting-2', title: 'Carte du ciel' });
  prop('arch_2', 288, 768, { id: 'door-science', title: 'Entrée — Sciences' });
  prop('dino_skeleton', 320, 1010, { id: 'science-skeleton', title: 'Squelette de sauropode' });
  prop('display_case_fossil', 130, 868, { id: 'science-fossil-1', title: 'Ammonite fossile' });
  prop('display_case_fossil', 510, 868, { id: 'science-fossil-2', title: 'Fossile spiralé' });
  prop('lab_table', 180, 1180);
  prop('lab_table', 460, 1180);
  prop('globe', 100, 1290);
  prop('telescope', 540, 1290);
  prop('terminal', 320, 1290, { id: 'science-terminal', title: 'Borne interactive' });
  light(320, 960, 270, 0.95);
  light(130, 860, 110, 0.7);
  light(510, 860, 110, 0.7);
  light(180, 1180, 130, 0.65);
  light(460, 1180, 130, 0.65);
  light(320, 1280, 110, 0.6, '#8ff0c0');
  light(160, 800, 100, 0.6);
  light(480, 800, 100, 0.6);
  light(640, 1056, 110, 0.6);

  // ------------------------------------------------------------ layers
  const collision = solid.map((s) => (s ? 1 : 0));
  const rooms = AREAS.map((a) => ({
    id: nextId++,
    name: a.roomId,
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
