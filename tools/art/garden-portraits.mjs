/**
 * Portraits for the memorial garden « L'héritage des vies »: four FICTIONAL people (Musée 2046
 * universe), drawn as original flat illustrations, 400×500 SVG. Each portrait shows, behind the
 * person, the project they left unfinished. Written to client/public/assets/garden/.
 *
 *   node tools/art/garden-portraits.mjs           (never overwrites an existing file)
 *   node tools/art/garden-portraits.mjs --force   (rewrite them all)
 *
 * Artists can replace any file with their own art (same name, any 4:5 picture).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'client', 'public', 'assets', 'garden');
const force = process.argv.includes('--force');

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

/** Hair drawn behind the head (long hair, bun) and in front (fringe, top). */
function hair(style, color) {
  const d = shade(color, 0.75);
  switch (style) {
    case 'curly':
      return {
        back: `<path d="M118 210 C96 300 104 372 150 396 L250 396 C296 372 304 300 282 210 Z" fill="${color}"/>
          ${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${122 + (i % 2) * 156}" cy="${240 + Math.floor(i / 2) * 48}" r="26" fill="${d}"/>`).join('')}`,
        front: `<path d="M124 196 C124 128 170 104 200 104 C238 104 280 126 278 198 C262 168 236 150 200 154 C170 156 146 168 124 196 Z" fill="${color}"/>
          ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${140 + i * 30}" cy="${132 + Math.abs(2 - i) * 8}" r="20" fill="${color}"/>`).join('')}`,
      };
    case 'short':
      return {
        back: '',
        front: `<path d="M130 190 C124 130 164 108 202 108 C244 108 276 132 270 190 C258 160 230 146 200 148 C170 148 142 162 130 190 Z" fill="${color}"/>
          <path d="M150 128 C176 118 230 116 254 132" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      };
    case 'bun':
      return {
        back: `<circle cx="200" cy="96" r="34" fill="${color}"/><circle cx="200" cy="96" r="20" fill="none" stroke="${d}" stroke-width="4"/>`,
        front: `<path d="M128 204 C120 140 160 112 200 112 C240 112 280 140 272 204 C258 160 232 140 200 140 C168 140 142 160 128 204 Z" fill="${color}"/>
          <path d="M160 130 C180 124 220 124 240 132" stroke="${d}" stroke-width="4" fill="none"/>`,
      };
    case 'ponytail':
      return {
        back: `<path d="M262 170 C312 196 318 270 290 318 C300 262 286 222 256 200 Z" fill="${color}"/>`,
        front: `<path d="M126 196 C122 132 164 108 202 108 C242 108 278 134 274 196 C254 158 226 146 196 148 C164 150 140 166 126 196 Z" fill="${color}"/>
          <rect x="254" y="168" width="16" height="12" rx="4" fill="${d}"/>`,
      };
    default:
      return { back: '', front: '' };
  }
}

function portrait(o) {
  const h = hair(o.hair, o.hairColor);
  const skinD = shade(o.skin, 0.86);
  const clothD = shade(o.cloth, 0.8);
  const glasses = o.glasses
    ? `<g fill="none" stroke="#2a2a30" stroke-width="4"><circle cx="172" cy="214" r="17"/><circle cx="228" cy="214" r="17"/><path d="M189 212 L211 212"/></g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
  <!-- ${o.note} -->
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${o.bg[0]}"/><stop offset="1" stop-color="${o.bg[1]}"/>
    </linearGradient>
    <radialGradient id="halo" cx="0.5" cy="0.42" r="0.5">
      <stop offset="0" stop-color="#fff4dc" stop-opacity="0.55"/><stop offset="1" stop-color="#fff4dc" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="500" fill="url(#sky)"/>
  ${o.motif}
  <ellipse cx="200" cy="230" rx="190" ry="210" fill="url(#halo)"/>
  ${h.back}
  <!-- shoulders -->
  <path d="M60 500 C64 404 120 362 200 362 C280 362 336 404 340 500 Z" fill="${o.cloth}"/>
  <path d="M150 372 C170 404 230 404 250 372" stroke="${clothD}" stroke-width="10" fill="none" stroke-linecap="round"/>
  ${o.collar ?? ''}
  <!-- neck and head -->
  <path d="M176 300 L176 372 C190 384 210 384 224 372 L224 300 Z" fill="${skinD}"/>
  <ellipse cx="200" cy="216" rx="74" ry="92" fill="${o.skin}"/>
  <ellipse cx="128" cy="222" rx="12" ry="18" fill="${skinD}"/><ellipse cx="272" cy="222" rx="12" ry="18" fill="${skinD}"/>
  ${h.front}
  <!-- face -->
  <path d="M154 190 Q172 180 188 190" stroke="${shade(o.hairColor, 0.8)}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M212 190 Q228 180 246 190" stroke="${shade(o.hairColor, 0.8)}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="172" cy="214" rx="8" ry="10" fill="#2b2220"/><circle cx="175" cy="210" r="3" fill="#fff"/>
  <ellipse cx="228" cy="214" rx="8" ry="10" fill="#2b2220"/><circle cx="231" cy="210" r="3" fill="#fff"/>
  ${glasses}
  <path d="M200 226 Q194 246 202 250" stroke="${skinD}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="156" cy="250" rx="14" ry="8" fill="#e58f86" opacity="0.35"/><ellipse cx="244" cy="250" rx="14" ry="8" fill="#e58f86" opacity="0.35"/>
  <path d="M176 268 Q200 288 224 268" stroke="#8a3a3a" stroke-width="6" fill="none" stroke-linecap="round"/>
  ${o.accessory ?? ''}
  <rect x="8" y="8" width="384" height="484" rx="14" fill="none" stroke="#e9dec8" stroke-opacity="0.55" stroke-width="4"/>
</svg>
`;
}

const PEOPLE = {
  // Inès Belkacem: fog-catching nets in the Aurès mountains.
  'portrait-ines': {
    note: 'Inès Belkacem (1979–2038), fictional. Fog-catching nets in the mountains.',
    bg: ['#f2b48a', '#7a6a9e'],
    skin: '#c98d63',
    hair: 'curly',
    hairColor: '#2f211c',
    cloth: '#b8642f',
    collar: '<path d="M120 400 C160 430 240 430 280 400 L292 430 C240 462 160 462 108 430 Z" fill="#e2b04a"/>',
    motif: `<path d="M0 330 L70 250 L130 300 L210 220 L300 290 L360 240 L400 280 L400 500 L0 500 Z" fill="#5e5486" opacity="0.8"/>
      <path d="M0 300 C80 280 140 310 220 290 C300 270 340 300 400 285" stroke="#fff" stroke-opacity="0.45" stroke-width="14" fill="none"/>
      <g stroke="#3b3550" stroke-width="5"><path d="M30 120 L30 300"/><path d="M110 120 L110 300"/></g>
      <g stroke="#e9dec8" stroke-opacity="0.8" stroke-width="2">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M30 ${130 + i * 24} L110 ${130 + i * 24}"/>`).join('')}${[0, 1, 2, 3].map((i) => `<path d="M${40 + i * 20} 120 L${40 + i * 20} 290"/>`).join('')}</g>
      ${[0, 1, 2, 3].map((i) => `<path d="M${46 + i * 18} 300 q4 10 0 14 q-4 -4 0 -14 Z" fill="#9fd8ff"/>`).join('')}
      <g stroke="#3b3550" stroke-width="5"><path d="M300 110 L300 280"/><path d="M380 110 L380 280"/></g>
      <g stroke="#e9dec8" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="6 6">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M300 ${124 + i * 26} L380 ${124 + i * 26}"/>`).join('')}</g>`,
  },
  // Samuel Okoro: a free tool to put any language into the game that revived the languages.
  'portrait-samuel': {
    note: 'Samuel Okoro (1990–2040), fictional. A free editor to put every language into games.',
    bg: ['#2d3f6b', '#7b4a7a'],
    skin: '#6e4529',
    hair: 'short',
    hairColor: '#151012',
    cloth: '#2f8a6e',
    glasses: true,
    collar: '<path d="M150 372 L200 430 L250 372" stroke="#e9dec8" stroke-width="6" fill="none"/>',
    motif: `${[
      [60, 90, 'ⵣ'],
      [330, 120, 'Ω'],
      [70, 330, 'A'],
      [335, 330, 'ض'],
      [200, 60, 'ж'],
    ]
      .map(
        ([x, y, ch]) =>
          `<g transform="translate(${x} ${y})"><rect x="-34" y="-30" width="68" height="56" rx="10" fill="#e9dec8" opacity="0.9"/><path d="M-10 26 L-18 42 L6 26 Z" fill="#e9dec8" opacity="0.9"/><text x="0" y="12" font-family="Georgia, 'Noto Sans', sans-serif" font-size="36" text-anchor="middle" fill="#28605c">${ch}</text></g>`,
      )
      .join('')}
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${20 + i * 48}" y="460" width="22" height="22" fill="#c5a05b" opacity="${0.25 + (i % 3) * 0.2}"/>`).join('')}`,
  },
  // Odette Marchal: free seed libraries in the streets.
  'portrait-odette': {
    note: 'Odette Marchal (1951–2036), fictional. Free seed libraries in the streets.',
    bg: ['#cfe3c2', '#8e7bb8'],
    skin: '#ecc7aa',
    hair: 'bun',
    hairColor: '#e8e4de',
    cloth: '#8f7bc0',
    collar: '<path d="M150 380 L200 440 L250 380" stroke="#f3efe6" stroke-width="10" fill="none"/><circle cx="200" cy="452" r="6" fill="#f3efe6"/><circle cx="200" cy="476" r="6" fill="#f3efe6"/>',
    motif: `${[
      [56, 120, '#e7c66a'],
      [340, 110, '#d98a6a'],
      [50, 290, '#9cc27a'],
      [345, 300, '#c9a2df'],
    ]
      .map(
        ([x, y, c]) =>
          `<g transform="translate(${x} ${y}) rotate(${x > 200 ? 8 : -8})"><rect x="-32" y="-42" width="64" height="84" rx="6" fill="#f6efe0"/><rect x="-32" y="-42" width="64" height="26" rx="6" fill="${c}"/><circle cx="0" cy="14" r="14" fill="${c}" opacity="0.7"/><path d="M0 28 L0 4 M0 12 q-10 -10 -16 -4 M0 8 q10 -10 16 -2" stroke="#4d7a3a" stroke-width="3" fill="none"/></g>`,
      )
      .join('')}
      <path d="M0 440 C80 420 140 450 200 436 C260 422 320 446 400 430 L400 500 L0 500 Z" fill="#5f8a4c"/>
      ${[30, 90, 310, 370].map((x) => `<path d="M${x} 440 L${x} 404 M${x} 418 q-12 -12 -20 -4 M${x} 412 q12 -14 20 -4" stroke="#3f6b33" stroke-width="4" fill="none"/>`).join('')}`,
    accessory: '<path d="M262 176 l16 -6 l-4 14 Z" fill="#e7c66a"/>',
  },
  // Tavita Faleolo: a sound atlas of coral reefs.
  'portrait-tavita': {
    note: 'Tavita Faleolo (1997–2042), fictional. A sound atlas of the coral reefs.',
    bg: ['#1f6f8b', '#173a5e'],
    skin: '#a9714b',
    hair: 'ponytail',
    hairColor: '#1b1414',
    cloth: '#1d4f5e',
    collar: '<path d="M110 420 C160 400 240 400 290 420" stroke="#3fae98" stroke-width="10" fill="none"/>',
    motif: `${[0, 1, 2].map((i) => `<path d="M${40 + i * 6} ${110 + i * 10} C${90} ${70 + i * 30} ${140} ${150 - i * 20} ${190} ${110 + i * 10}" stroke="#9fe8ff" stroke-opacity="${0.6 - i * 0.15}" stroke-width="4" fill="none"/>`).join('')}
      ${[0, 1, 2].map((i) => `<path d="M${360 - i * 6} ${150 + i * 10} C${320} ${110 + i * 30} ${280} ${190 - i * 20} ${240} ${150 + i * 10}" stroke="#9fe8ff" stroke-opacity="${0.6 - i * 0.15}" stroke-width="4" fill="none"/>`).join('')}
      <path d="M0 430 C40 380 60 420 90 380 C110 410 130 360 150 400 L150 500 L0 500 Z" fill="#e0785e"/>
      <path d="M250 410 C270 360 300 400 320 350 C340 390 370 360 400 380 L400 500 L250 500 Z" fill="#f0a868"/>
      ${[[70, 260], [330, 240], [50, 200], [360, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="#dff6ff" stroke-opacity="0.7" stroke-width="2"/>`).join('')}
      <path d="M310 70 q16 -10 30 0 q-14 10 -30 0 Z M340 70 l10 -8 l0 16 Z" fill="#ffcf6a"/>`,
    accessory: '<g><rect x="250" y="226" width="30" height="40" rx="10" fill="#2a2f36"/><circle cx="265" cy="246" r="7" fill="#3fae98"/></g>',
  },
};

mkdirSync(OUT, { recursive: true });
for (const [name, o] of Object.entries(PEOPLE)) {
  const file = join(OUT, `${name}.svg`);
  if (existsSync(file) && !force) {
    console.log(`keep  ${name}.svg (exists; --force to rewrite)`);
    continue;
  }
  writeFileSync(file, portrait(o));
  console.log(`write ${name}.svg`);
}
