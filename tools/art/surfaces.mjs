/**
 * Tileable surfaces:
 *  floors/<style>.svg  64x64 world px, repeats in both directions
 *  walls/<style>.svg   32x64 world px wall FACE (seen from the front), repeats horizontally
 *  walls/cap.svg       32x32 wall TOP (seen from above)
 *  walls/contact-shadow.svg  soft shadow cast on the floor at the foot of a wall face
 */
import { C, svg, rng } from './common.mjs';

const F = 64;

const floors = {
  // grand hall: big polished marble slabs, gold inlay
  marble: () => {
    const r = rng(3);
    let veins = '';
    for (let i = 0; i < 5; i++) {
      const x = r() * 64;
      const y = r() * 64;
      veins += `<path d="M${x} ${y} q${8 + r() * 10} ${-4 + r() * 8} ${16 + r() * 12} ${r() * 10 - 5}" fill="none" stroke="#d9ccb0" stroke-width="${0.6 + r() * 0.6}" opacity="0.8"/>`;
    }
    return `<rect width="64" height="64" fill="${C.marble}"/>
<rect x="32" y="0" width="32" height="32" fill="#e3d6bd"/><rect x="0" y="32" width="32" height="32" fill="#e3d6bd"/>
${veins}
<path d="M0 0.5 H64 M0.5 0 V64 M0 32 H64 M32 0 V64" stroke="${C.gold}" stroke-width="1" opacity="0.55"/>
<path d="M32 28 L36 32 L32 36 L28 32 Z" fill="${C.gold}" opacity="0.9"/>
<path d="M0 -4 L4 0 L0 4 L-4 0 Z M64 -4 L68 0 L64 4 L60 0 Z M0 60 L4 64 L0 68 L-4 64 Z M64 60 L68 64 L64 68 L60 64 Z" fill="${C.gold}" opacity="0.9"/>`;
  },
  // corridors: classic checkerboard
  checker: () => `<rect width="64" height="64" fill="${C.marble}"/>
<rect width="32" height="32" fill="#c9bb9c"/><rect x="32" y="32" width="32" height="32" fill="#c9bb9c"/>
<path d="M0 0.5 H64 M0.5 0 V64 M0 32 H64 M32 0 V64" stroke="#a8977a" stroke-width="0.8" opacity="0.6"/>`,
  // ancient: warm sandstone blocks, staggered
  sandstone: () => {
    const r = rng(11);
    let blocks = '';
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 16 : 0;
      for (let i = -1; i < 3; i++) {
        const x = i * 32 + off;
        const shade = [C.sand, '#d2b27f', '#dcbf92'][Math.floor(r() * 3)];
        blocks += `<rect x="${x}" y="${row * 16}" width="32" height="16" fill="${shade}" stroke="${C.sandD}" stroke-width="0.9"/>`;
      }
    }
    return `<rect width="64" height="64" fill="${C.sand}"/>${blocks}`;
  },
  // fine art: warm herringbone-like parquet
  parquet: () => {
    let planks = '';
    const cols = ['#8a5c3b', '#7a5236', '#946543'];
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const vertical = (x + y) % 2 === 0;
        const c = cols[(x * 3 + y) % 3];
        if (vertical) {
          planks += `<rect x="${x * 16}" y="${y * 16}" width="8" height="16" fill="${c}" stroke="${C.woodD}" stroke-width="0.7"/><rect x="${x * 16 + 8}" y="${y * 16}" width="8" height="16" fill="${cols[(x + y + 1) % 3]}" stroke="${C.woodD}" stroke-width="0.7"/>`;
        } else {
          planks += `<rect x="${x * 16}" y="${y * 16}" width="16" height="8" fill="${c}" stroke="${C.woodD}" stroke-width="0.7"/><rect x="${x * 16}" y="${y * 16 + 8}" width="16" height="8" fill="${cols[(x + y + 2) % 3]}" stroke="${C.woodD}" stroke-width="0.7"/>`;
        }
      }
    return `<rect width="64" height="64" fill="${C.wood}"/>${planks}`;
  },
  // science: cool green-grey stone tiles
  stone: () => `<rect width="64" height="64" fill="#7d958f"/>
<rect x="1" y="1" width="30" height="30" fill="#869e98"/><rect x="33" y="33" width="30" height="30" fill="#869e98"/>
<rect x="33" y="1" width="30" height="30" fill="#78908a"/><rect x="1" y="33" width="30" height="30" fill="#78908a"/>
<path d="M0 0.5 H64 M0.5 0 V64 M0 32 H64 M32 0 V64" stroke="${C.greenD}" stroke-width="1" opacity="0.6"/>
<circle cx="16" cy="16" r="1.2" fill="${C.greenD}" opacity="0.4"/><circle cx="48" cy="48" r="1.2" fill="${C.greenD}" opacity="0.4"/>`,
  // archive: dark old wooden planks
  planks: () => {
    const r = rng(5);
    let p = '';
    for (let row = 0; row < 4; row++) {
      const c = ['#4a3324', '#543a28', '#43301f'][row % 3];
      const cut = 8 + Math.floor(r() * 40);
      p += `<rect x="0" y="${row * 16}" width="64" height="16" fill="${c}"/>
<path d="M0 ${row * 16 + 0.5} H64 M${cut} ${row * 16} V${row * 16 + 16}" stroke="#2b1e14" stroke-width="1"/>
<path d="M4 ${row * 16 + 8} q12 -2 24 0" stroke="#5e4330" stroke-width="0.8" fill="none"/>`;
    }
    return p;
  },
};

/** Wall face: molding at the top, field, chair rail, wainscot, baseboard. */
function face({ top, field, fieldDetail = '', wainscot, wainDetail = '', rail = C.gold, base = C.midD }) {
  return `<rect width="32" height="64" fill="${field}"/>
${fieldDetail}
<rect y="0" width="32" height="6" fill="${top}"/>
<rect y="6" width="32" height="2" fill="${C.gold}"/>
<rect y="40" width="32" height="20" fill="${wainscot}"/>
${wainDetail}
<rect y="38.5" width="32" height="3" fill="${rail}"/>
<rect y="58" width="32" height="6" fill="${base}"/>
<rect y="63" width="32" height="1" fill="#000" opacity="0.4"/>`;
}

const walls = {
  hall: () => face({
    top: C.marbleL,
    field: C.marble,
    fieldDetail: `<rect x="4" y="12" width="24" height="22" fill="none" stroke="${C.marbleD}" stroke-width="1.2"/>`,
    wainscot: C.green,
    wainDetail: `<rect x="5" y="44" width="22" height="11" fill="none" stroke="${C.greenD}" stroke-width="1.4"/>`,
  }),
  corridor: () => face({
    top: C.marbleL,
    field: C.green,
    fieldDetail: `<rect x="0" y="8" width="32" height="1.2" fill="${C.greenD}"/>`,
    wainscot: C.marble,
    wainDetail: `<rect x="5" y="44" width="22" height="11" fill="none" stroke="${C.marbleD}" stroke-width="1.4"/>`,
  }),
  ancient: () => face({
    top: C.sandL,
    field: C.sand,
    fieldDetail: `<path d="M0 22 H32 M16 8 V22 M0 36 H32 M8 22 V38 M24 22 V38" stroke="${C.sandD}" stroke-width="1"/>
<rect y="26" width="32" height="7" fill="${C.mid}" opacity="0.85"/>
<path d="M2 31 l3 -3 l3 3 M12 29.5 h5 M22 31 q2 -3 4 0" stroke="${C.gold}" stroke-width="1.2" fill="none"/>`,
    wainscot: C.sandD,
    rail: C.burg,
  }),
  art: () => face({
    top: C.burgL,
    field: C.burg,
    fieldDetail: `<rect x="3" y="11" width="26" height="24" fill="none" stroke="${C.gold}" stroke-width="0.9" opacity="0.55"/>
<path d="M0 10 H32" stroke="${C.burgD}" stroke-width="1"/>`,
    wainscot: C.woodD,
    wainDetail: `<rect x="5" y="44" width="22" height="11" fill="none" stroke="${C.wood}" stroke-width="1.4"/>`,
  }),
  science: () => face({
    top: C.greenL,
    field: C.green,
    fieldDetail: `<rect x="4" y="12" width="24" height="22" fill="none" stroke="${C.greenD}" stroke-width="1.2"/>`,
    wainscot: C.wood,
    wainDetail: `<rect x="5" y="44" width="22" height="11" fill="none" stroke="${C.woodD}" stroke-width="1.4"/>`,
  }),
  archive: () => face({
    top: C.woodL,
    field: C.woodD,
    fieldDetail: `<path d="M8 8 V38 M24 8 V38" stroke="#3e2818" stroke-width="1.2"/><rect x="2" y="12" width="28" height="22" fill="none" stroke="${C.wood}" stroke-width="1"/>`,
    wainscot: '#3e2818',
    wainDetail: `<rect x="5" y="44" width="22" height="11" fill="none" stroke="${C.woodD}" stroke-width="1.4"/>`,
    base: '#1f150d',
  }),
};

export function surfaceFiles() {
  const files = {};
  for (const [k, draw] of Object.entries(floors)) files[`floors/${k}.svg`] = svg(F, F, draw());
  for (const [k, draw] of Object.entries(walls)) files[`walls/${k}.svg`] = svg(32, 64, draw());
  // seamless: wall tops read as one continuous surface
  files['walls/cap.svg'] = svg(32, 32, `<rect width="32" height="32" fill="${C.mid}"/>
<circle cx="8" cy="10" r="0.8" fill="${C.midL}"/><circle cx="23" cy="24" r="0.8" fill="${C.midL}"/>`);
  files['walls/contact-shadow.svg'] = svg(32, 24, `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#000" stop-opacity="0.38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
<rect width="32" height="24" fill="url(#g)"/>`);
  return { files, floorStyles: Object.keys(floors), wallStyles: Object.keys(walls) };
}
