/**
 * Musée 2046 props: contemporary hall (counters, timeline, info desk…), room signposts
 * and the honest "en préparation" sign. Same conventions as props.mjs:
 * { w, h, base, body } in world px, `base` = y where the prop touches the floor.
 */
import { C, stroke, shadow, box, orect, oell, opath, path, line } from './common.mjs';

const OAK = '#d7b184';
const OAK_D = '#b08657';
const WHITE = '#f6f2ea';
const WHITE_D = '#ddd3c2';
/** Room accent colours (also used by the signposts). */
export const ROOM_COLORS = {
  tech: { c: '#3fae98', d: '#2a7f6f', l: '#a6ead9' },
  nature: { c: '#4d9a4f', d: '#2f6b3a', l: '#a9d98f' },
  culture: { c: '#b5542d', d: '#7f3519', l: '#f0b48e' },
  garden: { c: '#9b84cf', d: '#6c58a3', l: '#d9cdf3' },
};

/** Text label; `extra` may override the font (an attribute must never appear twice: invalid SVG). */
const label = (x, y, text, size, fill, extra = '') => {
  const font = extra.includes('font-family=') ? '' : `font-family="Verdana, 'DejaVu Sans', sans-serif"`;
  const anchor = extra.includes('text-anchor=') ? '' : 'text-anchor="middle"';
  return `<text x="${x}" y="${y}" ${font} font-size="${size}" font-weight="700" ${anchor} fill="${fill}" ${extra}>${text}</text>`;
};

const P = {};

// ------------------------------------------------------------------ counters (guichets)
function counter(color, colorD, colorL, title, icon) {
  return {
    w: 104,
    h: 92,
    base: 86,
    body: () => `
${shadow(52, 85, 48, 6)}
<!-- sign on a slim post behind the desk -->
${orect(50, 14, 4, 30, '#2b3a44', 1, 1.6)}
${oell(52, 15, 13, 13, colorL, 2)}
${oell(52, 15, 10, 10, color, 1.6)}
${icon}
${box(6, 40, 92, 12, 34, OAK, color)}
${path(`M70 52 L98 52 L98 86 L70 86 Z`, colorD, 'opacity="0.55"')}
<rect x="6" y="52" width="92" height="34" rx="2" fill="none" ${stroke()}/>
${line(8, 51.5, 96, 51.5, C.gold, 1.6)}
<rect x="11" y="60" width="82" height="15" rx="3" fill="${WHITE}" ${stroke(1.4)}/>
${label(52, 70.4, title, 6.8, colorD, 'letter-spacing="0.2"')}
<!-- on the desk: a tablet and a small stack of leaflets -->
${opath('M18 42 L34 41 L35 48 L19 49 Z', '#2b3a44', 1.3)}${path('M20.5 43 L32.5 42.2 L33.2 46.8 L21.2 47.6 Z', '#9fd8ef')}
${opath('M74 43 L86 42 L87 48 L75 49 Z', WHITE, 1.3)}${line(77, 45, 84, 44.4, WHITE_D, 1)}`,
  };
}
// Discovery Tour: an open eye / magnifier = "observe, listen, understand"
P.counter_discovery = counter(C.green, C.greenD, '#bfe3d6', 'DISCOVERY TOUR', `
${oell(52, 15, 6.5, 4.2, WHITE, 1.4)}<circle cx="52" cy="15" r="2.4" fill="${C.green}"/><circle cx="53" cy="14" r="0.8" fill="${WHITE}"/>`);
// Mission 2046: a star badge = "play, progress, team up"
P.counter_mission = counter(C.burg, C.burgD, '#efc3cb', 'MISSION 2046', `
${opath('M52 7.5 L54.2 12.6 L59.6 13 L55.5 16.4 L56.8 21.8 L52 18.9 L47.2 21.8 L48.5 16.4 L44.4 13 L49.8 12.6 Z', C.goldL, 1.3)}`);

// ------------------------------------------------------------------ information desk
P.info_desk = {
  w: 116,
  h: 84,
  base: 78,
  body: () => `
${shadow(58, 77, 54, 6)}
${orect(56, 8, 4, 30, '#2b3a44', 1, 1.6)}
${oell(58, 12, 11, 11, C.gold, 2)}
${label(58, 17.2, 'i', 14, C.mid, 'font-family="Georgia, serif"')}
${opath('M8 46 Q8 36 24 36 L92 36 Q108 36 108 46 L108 72 Q108 78 98 78 L18 78 Q8 78 8 72 Z', OAK)}
${path('M80 46 L108 46 L108 72 Q108 78 98 78 L80 78 Z', OAK_D, 'opacity="0.7"')}
${opath('M8 46 Q8 36 24 36 L92 36 Q108 36 108 46 Q108 52 96 52 L20 52 Q8 52 8 46 Z', WHITE)}
${line(12, 58, 104, 58, C.gold, 1.6)}
<rect x="34" y="61" width="48" height="12" rx="3" fill="${C.mid}" ${stroke(1.3)}/>
${label(58, 69.8, 'ACCUEIL', 6.6, C.goldL, 'letter-spacing="0.8"')}
${opath('M24 40 L38 39 L39 46 L25 47 Z', '#cfe9ec', 1.2)}
${oell(86, 43, 5, 3.2, C.burg, 1.3)}`,
};

// ------------------------------------------------------------------ timeline wall (frise du futur)
P.timeline_wall = {
  w: 224,
  h: 48,
  base: 48,
  body: () => {
    const years = [
      [18, '2020'],
      [46, '2030'],
      [72, '2033'],
      [98, '2035'],
      [124, '2037'],
      [150, '2040'],
      [176, '2043'],
    ];
    const dots = years
      .map(([x, y], i) => `
<circle cx="${x}" cy="31" r="3.4" fill="${[C.marble, C.marble, '#7fe0c4', '#7fe0c4', '#8fd07a', '#8fd07a', '#7cc6ff'][i]}" ${stroke(1.2)}/>
${label(x, 22, y, 6, C.marbleL)}`)
      .join('');
    return `
<rect x="1.5" y="3" width="221" height="43" rx="5" fill="${C.mid}" ${stroke()}/>
<rect x="5" y="6.5" width="214" height="36" rx="3" fill="none" stroke="${C.gold}" stroke-width="1" opacity="0.6"/>
${label(18, 12.8, 'FRISE DU FUTUR', 5.2, C.gold, 'text-anchor="start" letter-spacing="1"')}
<path d="M12 31 H206" stroke="${C.gold}" stroke-width="2" stroke-linecap="round"/>
<path d="M200 27 L208 31 L200 35" fill="none" stroke="${C.gold}" stroke-width="2" stroke-linejoin="round"/>
${dots}
<g filter="url(#glow)"><circle cx="203" cy="31" r="6" fill="${C.goldL}" opacity="0.8"/></g>
<circle cx="203" cy="31" r="4.4" fill="${C.gold}" ${stroke(1.2)}/>
${label(203, 22, '2046', 6.4, C.goldL)}
${line(12, 39, 206, 39, C.midL, 1.4)}`;
  },
};

// ------------------------------------------------------------------ leaderboard screen (not live yet)
P.leaderboard_screen = {
  w: 148,
  h: 46,
  base: 46,
  body: () => `
<rect x="1.5" y="2" width="145" height="42" rx="4" fill="#1d2b36" ${stroke()}/>
<rect x="6" y="6" width="136" height="34" rx="2" fill="#0f1d27"/>
${label(74, 14.5, 'CLASSEMENTS', 6.4, C.gold, 'letter-spacing="1.2"')}
<g opacity="0.35">
<rect x="22" y="24" width="30" height="12" fill="${C.marble}"/><rect x="59" y="19" width="30" height="17" fill="${C.goldL}"/><rect x="96" y="27" width="30" height="9" fill="${C.burgL}"/>
</g>
<rect x="44" y="23" width="60" height="11" rx="5.5" fill="${C.burg}" ${stroke(1.2)}/>
${label(74, 31, 'BIENTÔT', 6.6, C.marbleL, 'letter-spacing="1"')}`,
};

// ------------------------------------------------------------------ central sculpture: the hourglass of 2046
P.hall_sculpture = {
  w: 84,
  h: 140,
  base: 132,
  body: () => `
${shadow(42, 131, 38, 7)}
${box(12, 96, 60, 10, 26, WHITE, WHITE_D)}
<rect x="12" y="112" width="60" height="3" fill="${C.gold}"/>
${label(42, 125, '2006 · 2046', 6, C.mid)}
<!-- hourglass frame -->
${orect(18, 90, 48, 7, C.gold, 2, 1.8)}
${orect(18, 14, 48, 7, C.gold, 2, 1.8)}
${line(21, 21, 21, 90, C.goldD, 2.4)}${line(63, 21, 63, 90, C.goldD, 2.4)}
<!-- glass bulbs -->
${opath('M26 21 L58 21 Q58 44 44 55 L44 56 Q58 66 58 90 L26 90 Q26 66 40 56 L40 55 Q26 44 26 21 Z', '#d9f2f7', 1.8)}
${path('M48 23 L56 23 Q55 42 45 53 Z', '#ffffff', 'opacity="0.5"')}
<!-- the future (stars, top) flows into history (gold, bottom) -->
${path('M30 30 Q42 46 54 30 Z', '#7fb7e6', 'opacity="0.8"')}
<circle cx="36" cy="27" r="1.2" fill="#ffffff"/><circle cx="46" cy="29" r="1.4" fill="#ffffff"/><circle cx="41" cy="34" r="1" fill="#ffffff"/>
${line(42, 47, 42, 82, C.gold, 1.6, 'stroke-dasharray="2 3"')}
${path('M28 89 Q42 70 56 89 Z', C.gold)}
${path('M34 89 Q42 78 50 89 Z', C.goldL)}`,
};

// ------------------------------------------------------------------ floor decals
P.slogan_floor = {
  w: 400,
  h: 34,
  base: 34,
  body: () => `
<rect x="2" y="4" width="396" height="26" rx="13" fill="${C.mid}" opacity="0.18"/>
${line(20, 17, 46, 17, C.gold, 1.4)}${line(354, 17, 380, 17, C.gold, 1.4)}
${label(200, 22, 'LE FUTUR EST DEVENU NOTRE HISTOIRE', 12.5, C.goldD, 'font-family="Georgia, serif" letter-spacing="2.2"')}`,
};

P.meeting_point = {
  w: 104,
  h: 52,
  base: 52,
  body: () => `
<ellipse cx="52" cy="26" rx="50" ry="24" fill="${C.green}" opacity="0.14"/>
<ellipse cx="52" cy="26" rx="46" ry="21" fill="none" stroke="${C.green}" stroke-width="2" stroke-dasharray="6 5" opacity="0.7"/>
<ellipse cx="52" cy="26" rx="30" ry="13" fill="none" stroke="${C.gold}" stroke-width="1.6" opacity="0.8"/>
${label(52, 29.5, 'RENDEZ-VOUS', 8, C.greenD, 'letter-spacing="1.2" opacity="0.9"')}`,
};

// ------------------------------------------------------------------ furniture
P.bench_modern = {
  w: 72,
  h: 40,
  base: 36,
  body: () => `
${shadow(36, 35, 32, 4)}
${line(12, 25, 12, 35, '#2b3a44', 2.4)}${line(60, 25, 60, 35, '#2b3a44', 2.4)}
${box(4, 13, 64, 9, 5, OAK, OAK_D)}
${[12, 22, 32, 42, 52, 62].map((x) => line(x, 14, x, 21.5, OAK_D, 1)).join('')}`,
};

P.planter_modern = {
  w: 44,
  h: 76,
  base: 70,
  body: () => `
${shadow(22, 69, 16, 4)}
${opath('M9 46 L35 46 L33 70 L11 70 Z', WHITE)}
${path('M26 46 L35 46 L33 70 L26 70 Z', WHITE_D)}
${line(10, 52, 34, 52, C.gold, 1.4)}
${opath('M21 46 L22 26 L24 46 Z', '#6b4a2e', 1.2)}
${oell(22, 24, 15, 13, '#4f8f4e', 1.9)}
${oell(14, 30, 8, 7, '#3f7d40', 1.6)}${oell(31, 30, 8, 7, '#5aa35a', 1.6)}
${oell(22, 16, 8, 7, '#6db36a', 1.6)}
<circle cx="18" cy="21" r="1.4" fill="#f6d36b"/><circle cx="28" cy="27" r="1.4" fill="#f3b49a"/>`,
};

// ------------------------------------------------------------------ portal towards the Nature room (4-tile opening)
P.portal_nature = {
  w: 156,
  h: 86,
  base: 86,
  body: () => {
    const pillar = (x) => `
<rect x="${x}" y="16" width="14" height="70" fill="#5b3a24" ${stroke()}/>
<rect x="${x + 9}" y="17" width="5" height="68" fill="#46301d"/>
<path d="M${x + 2} 30 Q${x + 12} 36 ${x + 3} 44 Q${x + 12} 52 ${x + 3} 62 Q${x + 12} 70 ${x + 4} 80" stroke="#4d9a4f" stroke-width="2.2" fill="none"/>
<ellipse cx="${x + 9}" cy="36" rx="3.4" ry="2" fill="#5aa35a" ${stroke(0.9)}/><ellipse cx="${x + 5}" cy="56" rx="3.4" ry="2" fill="#5aa35a" ${stroke(0.9)}/><ellipse cx="${x + 9}" cy="72" rx="3.4" ry="2" fill="#5aa35a" ${stroke(0.9)}/>
<rect x="${x}" y="16" width="14" height="70" fill="none" ${stroke()}/>`;
    return `
${pillar(0)}${pillar(142)}
${opath('M2 4 L154 4 L154 20 L2 20 Z', '#2f6b3a')}
${path('M2 16 L154 16 L154 20 L2 20 Z', '#24572f')}
<rect x="36" y="6.5" width="84" height="10.5" rx="2" fill="${WHITE}" ${stroke(1.2)}/>
${label(78, 14.4, 'NATURE · DÉCOUVERTES', 6.2, '#2f6b3a', 'letter-spacing="0.4"')}
${[10, 26, 130, 146].map((x, i) => `<ellipse cx="${x}" cy="${4 + (i % 2) * 2}" rx="7" ry="4" fill="${i % 2 ? '#5aa35a' : '#4d9a4f'}" ${stroke(1.1)} transform="rotate(${i % 2 ? 20 : -20} ${x} ${4 + (i % 2) * 2})"/>`).join('')}`;
  },
};

// ------------------------------------------------------------------ signposts (totems)
const ICONS = {
  // DNA-like double helix
  tech: (c) => `<path d="M10 8 Q20 13 10 18 Q0 23 10 28 M10 8 Q0 13 10 18 Q20 23 10 28" stroke="${c}" stroke-width="1.8" fill="none" transform="translate(5 0)"/>
${line(11, 10.6, 19, 10.6, c, 1)}${line(11, 25.4, 19, 25.4, c, 1)}`,
  // leaf
  nature: (c) => `<path d="M8 27 Q6 12 22 8 Q24 24 8 27 Z" fill="${c}"/><path d="M9 26 Q14 18 20 11" stroke="#ffffff" stroke-width="1" fill="none"/>`,
  // speech bubble with a music note (languages + Miaou-Pop)
  culture: (c) => `<path d="M6 10 Q6 7 9 7 L21 7 Q24 7 24 10 L24 20 Q24 23 21 23 L13 23 L9 27 L10 23 L9 23 Q6 23 6 20 Z" fill="${c}"/>
<path d="M17 10 V18 M17 10 L20 11.5" stroke="#ffffff" stroke-width="1.4" fill="none"/><circle cx="15.5" cy="18" r="1.8" fill="#ffffff"/>`,
  // flower
  garden: (c) => `${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="15" cy="12" rx="3" ry="5" fill="${c}" transform="rotate(${a} 15 17)"/>`).join('')}<circle cx="15" cy="17" r="2.6" fill="#f6d36b"/>`,
};
const ARROWS = {
  left: 'M9 52 L21 52 M9 52 L13 48 M9 52 L13 56',
  right: 'M9 52 L21 52 M21 52 L17 48 M21 52 L17 56',
  up: 'M15 46 L15 58 M15 46 L11 50 M15 46 L19 50',
  down: 'M15 46 L15 58 M15 58 L11 54 M15 58 L19 54',
};
function totem(room, arrow) {
  const col = ROOM_COLORS[room];
  return {
    w: 30,
    h: 78,
    base: 72,
    body: () => `
${shadow(15, 71, 12, 3.5)}
${box(5, 64, 20, 3, 6, '#3a4a55', '#2b3a44', 1.5)}
${orect(4, 4, 22, 62, WHITE, 4)}
${path('M4 8 Q4 4 8 4 L22 4 Q26 4 26 8 L26 32 L4 32 Z', col.l)}
<g transform="translate(0 0)">${ICONS[room](col.d)}</g>
<rect x="4" y="4" width="22" height="62" rx="4" fill="none" ${stroke()}/>
${line(4, 32, 26, 32, col.c, 2)}
<path d="${ARROWS[arrow]}" stroke="${col.d}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
}
P.totem_tech = totem('tech', 'left');
P.totem_nature = totem('nature', 'up');
P.totem_culture = totem('culture', 'right');
P.totem_garden = totem('garden', 'down');

// ------------------------------------------------------------------ "salle en préparation" easel
P.sign_preparation = {
  w: 52,
  h: 74,
  base: 68,
  body: () => `
${shadow(26, 67, 20, 4)}
${line(12, 30, 6, 67, OAK_D, 2.6)}${line(40, 30, 46, 67, OAK_D, 2.6)}${line(26, 30, 26, 66, '#8a6240', 2.2)}
${orect(5, 6, 42, 38, WHITE, 3)}
<clipPath id="stripe"><rect x="5" y="6" width="42" height="9" rx="3"/></clipPath>
<g clip-path="url(#stripe)">${[0, 8, 16, 24, 32, 40, 48].map((x) => `<path d="M${x} 6 L${x + 4} 6 L${x - 2} 15 L${x - 6} 15 Z" fill="${C.mid}"/>`).join('')}<rect x="5" y="6" width="42" height="9" fill="${C.gold}" opacity="0.55"/></g>
<rect x="5" y="6" width="42" height="38" rx="3" fill="none" ${stroke()}/>
${label(26, 25, 'SALLE EN', 5.2, C.mid)}
${label(26, 32.5, 'PRÉPARATION', 4.9, C.mid, 'letter-spacing="-0.1"')}
${line(14, 38, 38, 38, C.gold, 1.4)}
${orect(15, 44, 22, 4, OAK, 1, 1.3)}`,
};

export const PROPS_2046 = P;
