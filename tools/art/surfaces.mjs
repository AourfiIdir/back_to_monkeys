/**
 * Tileable surfaces:
 *  floors/<style>.svg  64x64 world px, repeats in both directions
 *  walls/<style>.svg   32x64 world px wall FACE (seen from the front), repeats horizontally
 *  walls/cap.svg       32x32 wall TOP (seen from above)
 *  walls/contact-shadow.svg  soft shadow cast on the floor at the foot of a wall face
 */
import { C, svg, rng } from './common.mjs';

const F = 64;

/** Draws `fn(dx)` at dx = -size, 0, +size so shapes crossing an edge tile seamlessly. */
const wrapX = (size, fn) => [-size, 0, size].map((dx) => fn(dx)).join('');
const wrapXY = (size, fn) => {
  let out = '';
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) out += fn(dx, dy);
  return out;
};

// Musée 2046: every space has its own palette and material (decision D10, "fully distinct rooms").
const floors = {
  // hall: warm pale terrazzo with gold / green / burgundy chips, thin brass joints
  terrazzo: () => {
    const r = rng(21);
    const cols = [C.gold, C.green, C.burg, '#b9b2a5', '#f8f4ec', '#d8cdb9'];
    let chips = '';
    for (let i = 0; i < 46; i++) {
      const x = r() * 64;
      const y = r() * 64;
      const s = 0.8 + r() * 1.9;
      const c = cols[Math.floor(r() * cols.length)];
      const a = r() * 180;
      chips += wrapXY(64, (dx, dy) =>
        `<rect x="${(x + dx - s / 2).toFixed(1)}" y="${(y + dy - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${(s * 0.7).toFixed(1)}" rx="0.4" fill="${c}" opacity="0.8" transform="rotate(${a.toFixed(0)} ${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)})"/>`);
    }
    return `<rect width="64" height="64" fill="#ece4d7"/>
<rect x="0" y="0" width="32" height="32" fill="#e8dfd0"/><rect x="32" y="32" width="32" height="32" fill="#e8dfd0"/>
${chips}
<path d="M0 0.4 H64 M0.4 0 V64" stroke="#c9a96b" stroke-width="0.9" opacity="0.7"/>`;
  },
  // technology: bright clean lab tiles, cool white with mint corner studs
  labtile: () => `<rect width="64" height="64" fill="#e9eff0"/>
<rect x="0" y="0" width="32" height="32" fill="#f2f6f6"/><rect x="32" y="32" width="32" height="32" fill="#f2f6f6"/>
<path d="M0 0.5 H64 M0.5 0 V64 M0 32 H64 M32 0 V64" stroke="#c4d1d2" stroke-width="1"/>
<rect x="29.5" y="29.5" width="5" height="5" rx="1" fill="#8fdcc8"/>
<rect x="-2.5" y="-2.5" width="5" height="5" rx="1" fill="#8fdcc8"/><rect x="61.5" y="-2.5" width="5" height="5" rx="1" fill="#8fdcc8"/>
<rect x="-2.5" y="61.5" width="5" height="5" rx="1" fill="#8fdcc8"/><rect x="61.5" y="61.5" width="5" height="5" rx="1" fill="#8fdcc8"/>
<path d="M6 10 L14 10" stroke="#ffffff" stroke-width="1.4" opacity="0.8"/><path d="M38 42 L46 42" stroke="#ffffff" stroke-width="1.4" opacity="0.8"/>`,
  // technology labs (Lot 3): BioPrint cleanroom, DreamVision carpet, Animalink wood, MemoTaste tiles
  medlab: () => `<rect width="64" height="64" fill="#e7f0f3"/>
<path d="M0 0.5 H64 M0.5 0 V64 M0 32 H64 M32 0 V64" stroke="#9fd0e2" stroke-width="0.8"/>
<path d="M29 16 H35 M32 13 V19" stroke="#5fb7d8" stroke-width="1.2"/>`,
  dreamlab: () => `<rect width="64" height="64" fill="#2e325f"/>
<circle cx="12" cy="18" r="1" fill="#d9d6ff" opacity="0.6"/><circle cx="44" cy="9" r="0.8" fill="#d9d6ff" opacity="0.5"/>
<circle cx="36" cy="46" r="1.2" fill="#d9d6ff" opacity="0.55"/><circle cx="56" cy="34" r="0.7" fill="#d9d6ff" opacity="0.5"/>
<ellipse cx="20" cy="44" rx="14" ry="8" fill="#3a3a70" opacity="0.5"/>`,
  vetlab: () => `<rect width="64" height="64" fill="#d6b088"/>
<path d="M0 0.5 H64 M0 16.5 H64 M0 32.5 H64 M0 48.5 H64" stroke="#a57a50" stroke-width="1"/>
<path d="M22 0 V16 M50 16 V32 M10 32 V48 M38 48 V64" stroke="#a57a50" stroke-width="1"/>
<path d="M4 8 Q14 6 20 9 M30 24 Q40 22 48 25 M14 40 Q26 38 36 41" stroke="#c49a70" stroke-width="0.7" fill="none"/>`,
  tastelab: () => `<rect width="64" height="64" fill="#8a6a4f"/>
<rect x="1" y="1" width="30" height="30" fill="#c9774a"/><rect x="33" y="33" width="30" height="30" fill="#c9774a"/>
<rect x="33" y="1" width="30" height="30" fill="#efe2c8"/><rect x="1" y="33" width="30" height="30" fill="#efe2c8"/>
<circle cx="48" cy="16" r="5" fill="#c9774a" opacity="0.35"/><circle cx="16" cy="48" r="5" fill="#c9774a" opacity="0.35"/>`,
  // nature / forest: mossy ground, fallen leaves, pebbles, grass tufts
  moss: () => {
    const r = rng(31);
    let d = '';
    for (let i = 0; i < 7; i++) {
      const x = r() * 64, y = r() * 64, rx = 6 + r() * 10, ry = 4 + r() * 6;
      const c = ['#5d8a44', '#46703a', '#6a9a4c'][i % 3];
      d += wrapXY(64, (dx, dy) => `<ellipse cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c}" opacity="0.75"/>`);
    }
    for (let i = 0; i < 4; i++) {
      const x = r() * 64, y = r() * 64, a = r() * 180;
      const c = ['#93a84a', '#a8834a', '#7fa652'][i % 3];
      d += wrapXY(64, (dx, dy) => `<ellipse cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" rx="2.4" ry="1.1" fill="${c}" opacity="0.8" transform="rotate(${a.toFixed(0)} ${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)})"/>`);
    }
    for (let i = 0; i < 2; i++) {
      const x = 4 + r() * 56, y = 6 + r() * 54;
      d += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} l-2 -4 M${x.toFixed(1)} ${y.toFixed(1)} l0 -5 M${x.toFixed(1)} ${y.toFixed(1)} l2 -4" stroke="#3b6a33" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>`;
    }
    {
      const x = 6 + r() * 52, y = 6 + r() * 52;
      d += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.4" ry="1.7" fill="#8f978b" stroke="#5f665c" stroke-width="0.6"/>`;
    }
    return `<rect width="64" height="64" fill="#527d3d"/>${d}`;
  },
  // nature / station: research-station boardwalk, warm planks with nails
  deck: () => {
    const r = rng(41);
    let p = '';
    for (let row = 0; row < 4; row++) {
      const y = row * 16;
      const c = ['#a2774c', '#956b43', '#ad8255', '#9a7047'][row];
      const cut = 10 + Math.floor(r() * 44);
      p += `<rect x="0" y="${y}" width="64" height="16" fill="${c}"/>
<path d="M0 ${y + 0.6} H64" stroke="#5e4029" stroke-width="1.3"/>
<path d="M${cut} ${y} V${y + 16}" stroke="#5e4029" stroke-width="1.1"/>
<circle cx="${cut - 3}" cy="${y + 4}" r="0.8" fill="#4a3220"/><circle cx="${cut + 3}" cy="${y + 12}" r="0.8" fill="#4a3220"/>
<path d="M${(r() * 30).toFixed(0)} ${y + 8} q8 -1.5 16 0" stroke="#7d5838" stroke-width="0.7" fill="none"/>`;
    }
    return p;
  },
  // nature / ocean: deep-blue walkway with moving-water caustics
  ocean: () => {
    const r = rng(51);
    let c = '';
    for (let i = 0; i < 3; i++) {
      const x = r() * 64, y = r() * 64, s = 9 + r() * 9;
      c += wrapXY(64, (dx, dy) => {
        const X = x + dx, Y = y + dy;
        return `<path d="M${(X - s).toFixed(1)} ${Y.toFixed(1)} Q${(X - s / 2).toFixed(1)} ${(Y - s * 0.7).toFixed(1)} ${X.toFixed(1)} ${(Y - s * 0.3).toFixed(1)} T${(X + s).toFixed(1)} ${(Y + s * 0.2).toFixed(1)} Q${(X + s / 3).toFixed(1)} ${(Y + s * 0.8).toFixed(1)} ${(X - s).toFixed(1)} ${Y.toFixed(1)} Z" fill="none" stroke="#6cc3df" stroke-width="1.2" opacity="0.28"/>`;
      });
    }
    return `<rect width="64" height="64" fill="#195573"/>
<rect x="0" y="0" width="32" height="32" fill="#1a5876"/><rect x="32" y="32" width="32" height="32" fill="#1a5876"/>
${c}
<path d="M0 0.5 H64 M0.5 0 V64" stroke="#14496a" stroke-width="1" opacity="0.6"/>`;
  },
  // culture: terracotta tiles with cream and indigo geometric inlays
  culture: () => {
    const plain = (x, y, c) => `<rect x="${x}" y="${y}" width="32" height="32" fill="${c}"/>
<path d="M${x} ${y + 3} L${x + 3} ${y} M${x + 29} ${y} L${x + 32} ${y + 3} M${x} ${y + 29} L${x + 3} ${y + 32} M${x + 29} ${y + 32} L${x + 32} ${y + 29}" stroke="#d9b27e" stroke-width="1.1" opacity="0.8"/>`;
    const inlay = (x, y, c) => `${plain(x, y, c)}
<path d="M${x + 16} ${y + 7} L${x + 25} ${y + 16} L${x + 16} ${y + 25} L${x + 7} ${y + 16} Z" fill="#dcb782" stroke="#8c4a2a" stroke-width="0.8"/>
<path d="M${x + 16} ${y + 11.5} L${x + 20.5} ${y + 16} L${x + 16} ${y + 20.5} L${x + 11.5} ${y + 16} Z" fill="#3b4c86"/>`;
    return `${inlay(0, 0, '#b6643e')}${plain(32, 0, '#ab5e39')}${plain(0, 32, '#ab5e39')}${inlay(32, 32, '#b6643e')}
<path d="M0 0.5 H64 M0.5 0 V64 M0 32 H64 M32 0 V64" stroke="#8c4a2a" stroke-width="1"/>`;
  },
  // memory garden: soft grass, pale stepping stones, small flowers
  garden: () => {
    const r = rng(61);
    let d = '';
    for (let i = 0; i < 8; i++) {
      const x = r() * 64, y = r() * 64;
      d += wrapXY(64, (dx, dy) => `<ellipse cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" rx="${(5 + r() * 7).toFixed(1)}" ry="${(3 + r() * 4).toFixed(1)}" fill="#9cc27a" opacity="0.6"/>`);
    }
    for (let i = 0; i < 10; i++) {
      const x = 3 + r() * 58, y = 3 + r() * 58;
      const c = ['#f4f0fa', '#b9a3e3', '#f6d36b', '#f3b49a'][i % 4];
      d += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.3" fill="${c}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="0.5" fill="#8a6a2a"/>`;
    }
    return `<rect width="64" height="64" fill="#86ad66"/>${d}
<ellipse cx="18" cy="20" rx="9" ry="5.5" fill="#e7dfcf" stroke="#b9ae97" stroke-width="0.9"/>
<ellipse cx="46" cy="46" rx="8" ry="5" fill="#e7dfcf" stroke="#b9ae97" stroke-width="0.9"/>`;
  },
  // airlocks between spaces: pale grey with a soft sky-blue light grid
  sas: () => `<rect width="64" height="64" fill="#dde5e9"/>
<rect x="2" y="2" width="28" height="28" rx="3" fill="#e6edf0"/><rect x="34" y="34" width="28" height="28" rx="3" fill="#e6edf0"/>
<rect x="34" y="2" width="28" height="28" rx="3" fill="#e1e9ec"/><rect x="2" y="34" width="28" height="28" rx="3" fill="#e1e9ec"/>
<circle cx="32" cy="32" r="2" fill="#9fd8ef"/><circle cx="0" cy="0" r="2" fill="#9fd8ef"/><circle cx="64" cy="0" r="2" fill="#9fd8ef"/><circle cx="0" cy="64" r="2" fill="#9fd8ef"/><circle cx="64" cy="64" r="2" fill="#9fd8ef"/>`,
};

const baseboard = (c) => `<rect y="58" width="32" height="6" fill="${c}"/><rect y="63" width="32" height="1" fill="#000" opacity="0.4"/>`;

const walls = {
  // hall: warm white plaster, brass line, light-oak slats
  modern: () => `<rect width="32" height="64" fill="#f1ebe0"/>
<rect width="32" height="6" fill="#e0d6c4"/>
<rect y="9" width="32" height="1.6" fill="${C.gold}"/>
<rect y="38" width="32" height="20" fill="#c89d6b"/>
${[2, 6, 10, 14, 18, 22, 26, 30].map((x) => `<rect x="${x}" y="38" width="1.2" height="20" fill="#9c7448"/>`).join('')}
<rect y="37" width="32" height="1.6" fill="#a37a4c"/>
${baseboard('#22343f')}`,
  // technology: white panels, mint light strip
  lab: () => `<rect width="32" height="64" fill="#f4f8f8"/>
<rect width="32" height="5" fill="#e1eaea"/>
<path d="M0.5 5 V58 M0 30.5 H32" stroke="#cfdcdc" stroke-width="1"/>
<rect x="4" y="11" width="24" height="15" rx="3" fill="none" stroke="#e1eaea" stroke-width="1.2"/>
<rect y="34" width="32" height="4" fill="#7fe0c4"/>
<rect y="33" width="32" height="1" fill="#c9f3e6"/>
<rect y="38" width="32" height="20" fill="#e3eaea"/>
${baseboard('#8ea5a8')}`,
  // technology labs (Lot 3)
  medlab: () => `<rect width="32" height="64" fill="#f4f8fa"/>
<path d="M0.5 5 V58" stroke="#c8d8de" stroke-width="1"/>
<rect y="30" width="32" height="3" fill="#5fb7d8"/>
${baseboard('#9fb7c0')}`,
  dreamlab: () => `<rect width="32" height="64" fill="#26294f"/>
<rect x="1" y="2" width="14" height="14" rx="3" fill="#323668"/><rect x="17" y="2" width="14" height="14" rx="3" fill="#323668"/>
<rect x="1" y="18" width="14" height="14" rx="3" fill="#323668"/><rect x="17" y="18" width="14" height="14" rx="3" fill="#323668"/>
<rect y="35" width="32" height="1.6" fill="#7b7fe6"/>
<rect x="1" y="38" width="14" height="18" rx="3" fill="#2e3160"/><rect x="17" y="38" width="14" height="18" rx="3" fill="#2e3160"/>
${baseboard('#1a1c38')}`,
  vetlab: () => `<rect width="32" height="64" fill="#bcd2b0"/>
<rect y="36" width="32" height="2.4" fill="#7fb36a"/>
<rect y="38" width="32" height="20" fill="#d9b48a"/>
<path d="M8 38 V58 M16 38 V58 M24 38 V58" stroke="#a57a50" stroke-width="0.8"/>
${baseboard('#8a6a4a')}`,
  tastelab: () => `<rect width="32" height="64" fill="#f0dcc0"/>
<rect y="30" width="32" height="2" fill="#c27a4a"/>
<rect y="32" width="32" height="26" fill="#cdb89a"/>
${[32, 38.5, 45, 51.5].map((y, i) => [0, 1, 2].map((k) => `<rect x="${(k * 12 - (i % 2) * 6 + 0.6).toFixed(1)}" y="${y + 0.6}" width="10.8" height="5.3" rx="0.6" fill="#f8efe0"/>`).join('')).join('')}
${baseboard('#6e4a32')}`,
  // nature / forest: dense leafy wall
  foliage: () => {
    const r = rng(71);
    let leaves = '';
    for (let i = 0; i < 22; i++) {
      const x = r() * 32, y = 4 + r() * 50, a = -60 + r() * 120;
      const c = ['#2f6b3a', '#3f8a46', '#4d9a4f', '#5aa35a', '#24572f'][i % 5];
      leaves += wrapX(32, (dx) => `<ellipse cx="${(x + dx).toFixed(1)}" cy="${y.toFixed(1)}" rx="4.2" ry="8" fill="${c}" stroke="#163b22" stroke-width="0.9" transform="rotate(${a.toFixed(0)} ${(x + dx).toFixed(1)} ${y.toFixed(1)})"/>`);
    }
    return `<rect width="32" height="64" fill="#1f4a2c"/>
<rect x="9" y="0" width="5" height="60" fill="#5b3a24"/><rect x="12" y="0" width="2" height="60" fill="#46301d"/>
${leaves}
<circle cx="6" cy="20" r="2" fill="#e86a5a"/><circle cx="25" cy="44" r="1.8" fill="#f2c94c"/>
${baseboard('#2b2216')}`;
  },
  // nature / station: wooden cabin wall with a teal lower half
  station: () => `<rect width="32" height="64" fill="#8a6240"/>
${[0, 9, 18, 27].map((y, i) => `<rect y="${y}" width="32" height="9" fill="${['#94693f', '#8a6240', '#9a7048', '#8f653f'][i]}"/><path d="M0 ${y + 0.5} H32" stroke="#5e4029" stroke-width="1"/>`).join('')}
<rect y="36" width="32" height="22" fill="#2f6f73"/>
<rect y="35" width="32" height="2" fill="#c9a96b"/>
<path d="M16 37 V58" stroke="#255a5e" stroke-width="1"/>
<circle cx="5" cy="4.5" r="0.9" fill="#4a3220"/><circle cx="27" cy="22.5" r="0.9" fill="#4a3220"/>
${baseboard('#3b2a1c')}`,
  // nature / ocean: aquarium glass with seaweed, bubbles and light rays
  aquarium: () => `<defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#3fa2c4"/><stop offset="1" stop-color="#0f3f5c"/></linearGradient></defs>
<rect width="32" height="64" fill="url(#w)"/>
<path d="M4 6 L14 6 L2 56 L-8 56 Z M24 6 L30 6 L20 56 L14 56 Z" fill="#ffffff" opacity="0.08"/>
<path d="M6 58 Q2 48 7 40 Q11 32 6 24" stroke="#2f8f5a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M22 58 Q26 50 22 44" stroke="#3aa06a" stroke-width="2" fill="none" stroke-linecap="round"/>
<circle cx="18" cy="30" r="1.4" fill="none" stroke="#cdeefa" stroke-width="0.8"/><circle cx="20" cy="22" r="1" fill="none" stroke="#cdeefa" stroke-width="0.7"/><circle cx="17" cy="15" r="0.7" fill="none" stroke="#cdeefa" stroke-width="0.6"/>
<rect width="32" height="6" fill="#1d3442"/><rect y="5" width="32" height="1.2" fill="#5f8797"/>
<rect y="54" width="32" height="4" fill="#d9c48f"/>
${baseboard('#1d3442')}`,
  // culture: ochre plaster with an indigo geometric frieze and terracotta wainscot
  culture: () => `<rect width="32" height="64" fill="#d9a35f"/>
<rect width="32" height="5" fill="#c58f4f"/>
<rect y="20" width="32" height="13" fill="#2e3f7a"/>
<path d="M0 26.5 L4 22 L8 26.5 L12 22 L16 26.5 L20 22 L24 26.5 L28 22 L32 26.5 L28 31 L24 26.5 L20 31 L16 26.5 L12 31 L8 26.5 L4 31 Z" fill="#f1e3c6"/>
<path d="M4 22 L8 26.5 L4 31 L0 26.5 Z M20 22 L24 26.5 L20 31 L16 26.5 Z" fill="#b5542d"/>
<rect y="19" width="32" height="1.4" fill="#f1e3c6"/><rect y="32.6" width="32" height="1.4" fill="#f1e3c6"/>
<rect y="40" width="32" height="18" fill="#a9502f"/>
<path d="M0 49 L4 45 L8 49 L12 45 L16 49 L20 45 L24 49 L28 45 L32 49" stroke="#e9c98f" stroke-width="1.3" fill="none"/>
${baseboard('#4a2a1a')}`,
  // memory garden: pale stone, ivy, low flowering hedge
  garden: () => {
    const r = rng(81);
    let ivy = '';
    for (let i = 0; i < 9; i++) {
      const x = r() * 32, y = 6 + r() * 18;
      ivy += wrapX(32, (dx) => `<ellipse cx="${(x + dx).toFixed(1)}" cy="${y.toFixed(1)}" rx="2.6" ry="1.8" fill="${['#6f9a52', '#5c8744', '#82ad62'][i % 3]}"/>`);
    }
    return `<rect width="32" height="64" fill="#e8e1d3"/>
<path d="M0 12.5 H32 M0 24.5 H32 M0 36.5 H32 M12 0 V12 M28 12 V24 M6 24 V36 M20 0 V12 M22 24 V36" stroke="#cbbfa8" stroke-width="1"/>
<path d="M0 6 Q8 10 16 6 T32 6" stroke="#5c8744" stroke-width="1.3" fill="none"/>
${ivy}
<rect y="40" width="32" height="18" rx="5" fill="#5f8f4a"/>
<ellipse cx="8" cy="42" rx="9" ry="5" fill="#6f9f56"/><ellipse cx="25" cy="42" rx="9" ry="5" fill="#6a9a52"/>
<circle cx="6" cy="44" r="1.5" fill="#b9a3e3"/><circle cx="17" cy="48" r="1.5" fill="#f4f0fa"/><circle cx="27" cy="44" r="1.5" fill="#f3b49a"/>
${baseboard('#6b6355')}`;
  },
  // airlocks: white wall with a soft sky-blue light band
  sas: () => `<rect width="32" height="64" fill="#eef3f5"/>
<rect width="32" height="5" fill="#dfe7ea"/>
<rect y="20" width="32" height="8" fill="#9fd8ef"/><rect y="21.5" width="32" height="2" fill="#d6f1fb"/>
<rect y="31" width="32" height="1.2" fill="${C.gold}"/>
<rect y="40" width="32" height="18" fill="#e2eaee"/>
${baseboard('#8aa2ad')}`,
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
