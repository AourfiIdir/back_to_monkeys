/**
 * Original "mochi" museum visitors: round body, little feet and arms, big eyes.
 * Sheets are 4 columns (walk frames) x 4 rows (down, left, right, up).
 * Layers (separate files, drawn on top of each other in the game):
 *   body.svg       - light grey, TINTED per player (outline stays dark)
 *   face.svg       - eyes, cheeks, mouth (not tinted)
 *   acc-<n>.svg    - accessory n (not tinted)
 *   shadow.svg     - soft floor shadow
 */
import { C, svg, stroke, shadow } from './common.mjs';

export const FW = 40; // frame width (world px)
export const FH = 52; // frame height
export const BASE_Y = 49; // feet touch the floor here (anchorY = BASE_Y / FH)
export const DIRS = ['down', 'left', 'right', 'up'];
export const FRAMES = 4;

const BODY = '#f4f1ea';
const BODY_SHADE = '#cfc9bb';

function cell(dir, f, draw) {
  const col = f;
  const row = DIRS.indexOf(dir);
  return `<g transform="translate(${col * FW} ${row * FH})">${draw(dir, f)}</g>`;
}

function sheet(draw) {
  let body = '';
  for (const dir of DIRS) for (let f = 0; f < FRAMES; f++) body += cell(dir, f, draw);
  return svg(FW * FRAMES, FH * DIRS.length, body);
}

const bobOf = (f) => (f % 2 === 1 ? -1.5 : 0);

function bodyFrame(dir, f) {
  const b = bobOf(f);
  const side = dir === 'left' || dir === 'right';
  const s = dir === 'left' ? -1 : 1;
  let feet = '';
  if (!side) {
    const lUp = f === 1 ? -2.5 : 0;
    const rUp = f === 3 ? -2.5 : 0;
    feet += `<ellipse cx="14" cy="${46 + lUp}" rx="5" ry="3.3" fill="${BODY_SHADE}" ${stroke(2)}/>`;
    feet += `<ellipse cx="26" cy="${46 + rUp}" rx="5" ry="3.3" fill="${BODY_SHADE}" ${stroke(2)}/>`;
  } else {
    const off = f === 1 ? 4 : f === 3 ? -4 : 0;
    feet += `<ellipse cx="${20 - 4 - off * s}" cy="46" rx="5" ry="3.3" fill="${BODY_SHADE}" ${stroke(2)}/>`;
    feet += `<ellipse cx="${20 + 4 + off * s}" cy="46" rx="5" ry="3.3" fill="${BODY_SHADE}" ${stroke(2)}/>`;
  }
  const clipId = `c${dir}${f}`;
  const bodyShape = `<ellipse cx="20" cy="${29 + b}" rx="13.5" ry="17"/>`;
  let arms = '';
  if (!side) {
    const swing = f === 1 ? 2 : f === 3 ? -2 : 0;
    arms += `<ellipse cx="6.8" cy="${31 + b - swing}" rx="3.4" ry="5" fill="${BODY_SHADE}" ${stroke(2)}/>`;
    arms += `<ellipse cx="33.2" cy="${31 + b + swing}" rx="3.4" ry="5" fill="${BODY_SHADE}" ${stroke(2)}/>`;
  }
  let frontArm = '';
  if (side) {
    const swing = f === 1 ? 3 : f === 3 ? -3 : 0;
    frontArm = `<ellipse cx="${20 - 2 * s + swing * s}" cy="${33 + b}" rx="3.6" ry="5.2" fill="${BODY_SHADE}" ${stroke(2)}/>`;
  }
  return `
${shadowless(feet)}
${arms}
<clipPath id="${clipId}">${bodyShape}</clipPath>
<ellipse cx="20" cy="${29 + b}" rx="13.5" ry="17" fill="${BODY_SHADE}"/>
<g clip-path="url(#${clipId})">
  <ellipse cx="${17 - (side ? 2 * s : 0)}" cy="${26 + b}" rx="13.5" ry="17" fill="${BODY}"/>
  <ellipse cx="${13 - (side ? 2 * s : 0)}" cy="${19 + b}" rx="3" ry="4.5" fill="#ffffff" opacity="0.85" transform="rotate(-20 13 ${19 + b})"/>
</g>
<ellipse cx="20" cy="${29 + b}" rx="13.5" ry="17" fill="none" ${stroke(2.4)}/>
${frontArm}`;
}
const shadowless = (s) => s;

function faceFrame(dir, f) {
  const b = bobOf(f);
  const eye = (x, y, px) => `
<ellipse cx="${x}" cy="${y}" rx="3" ry="3.8" fill="#ffffff" ${stroke(1.3)}/>
<circle cx="${x + px}" cy="${y + 0.8}" r="1.9" fill="${C.out}"/>
<circle cx="${x + px - 0.7}" cy="${y - 0.3}" r="0.65" fill="#ffffff"/>`;
  const cheek = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.6" fill="#ff8f9c" opacity="0.6"/>`;
  if (dir === 'down') {
    return `${eye(15, 24 + b, 0.3)}${eye(25, 24 + b, -0.3)}${cheek(11.5, 30 + b)}${cheek(28.5, 30 + b)}
<path d="M18.3 ${29.6 + b} Q20 ${31.4 + b} 21.7 ${29.6 + b}" fill="none" ${stroke(1.2)}/>`;
  }
  if (dir === 'left') {
    return `${eye(12.5, 24 + b, -0.9)}${cheek(10.5, 30 + b)}<path d="M11.5 ${29.8 + b} Q13 ${31 + b} 14.5 ${29.6 + b}" fill="none" ${stroke(1.2)}/>`;
  }
  if (dir === 'right') {
    return `${eye(27.5, 24 + b, 0.9)}${cheek(29.5, 30 + b)}<path d="M25.5 ${29.6 + b} Q27 ${31 + b} 28.5 ${29.8 + b}" fill="none" ${stroke(1.2)}/>`;
  }
  return ''; // back of the head
}

/** Accessories. Each returns the SVG for one frame. */
const ACCESSORIES = [
  // 0: explorer hat
  (dir, f) => {
    const b = bobOf(f);
    return `
<ellipse cx="20" cy="${13.5 + b}" rx="15.5" ry="4.2" fill="#b8925a" ${stroke(2)}/>
<path d="M10.5 ${13 + b} Q10.5 ${3 + b} 20 ${3 + b} Q29.5 ${3 + b} 29.5 ${13 + b} Z" fill="#d8b57a" ${stroke(2)}/>
<path d="M10.8 ${10.5 + b} L29.2 ${10.5 + b} L29.4 ${13 + b} L10.6 ${13 + b} Z" fill="${C.burg}"/>
<path d="M14 ${6.5 + b} Q16 ${4.5 + b} 19 ${4.3 + b}" fill="none" stroke="#f1d9a8" stroke-width="1.4" stroke-linecap="round"/>`;
  },
  // 1: beret
  (dir, f) => {
    const b = bobOf(f);
    const tilt = dir === 'left' ? 8 : -8;
    return `<g transform="rotate(${tilt} 20 ${11 + b})">
<ellipse cx="19.5" cy="${11 + b}" rx="12.5" ry="5.3" fill="${C.burg}" ${stroke(2)}/>
<path d="M10 ${10 + b} Q16 ${7 + b} 24 ${8 + b}" fill="none" stroke="${C.burgL}" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="19.5" cy="${5.6 + b}" r="1.6" fill="${C.burgD}" ${stroke(1.2)}/></g>`;
  },
  // 2: top hat
  (dir, f) => {
    const b = bobOf(f);
    return `
<ellipse cx="20" cy="${12.5 + b}" rx="12.5" ry="3.2" fill="${C.mid}" ${stroke(2)}/>
<rect x="13.5" y="${2.5 + b}" width="13" height="10" rx="1.5" fill="${C.mid}" ${stroke(2)}/>
<rect x="13.5" y="${8.4 + b}" width="13" height="2.6" fill="${C.gold}"/>
<rect x="15.2" y="${3.6 + b}" width="2.2" height="4.2" rx="1" fill="${C.midL}"/>`;
  },
  // 3: scarf
  (dir, f) => {
    const b = bobOf(f);
    const tailX = dir === 'left' ? 25 : dir === 'right' ? 11 : dir === 'up' ? 12 : 25;
    const flap = f % 2 ? 1.5 : 0;
    const tail = `<path d="M${tailX} ${34 + b} l5 0 l${dir === 'up' ? -1 : 1} ${9 + flap} l-5 0 Z" fill="${C.green}" ${stroke(1.8)}/>
<line x1="${tailX + 1}" y1="${38 + b}" x2="${tailX + 5.5}" y2="${38 + b}" stroke="${C.gold}" stroke-width="1.4"/>`;
    const band = `<path d="M8 ${31.5 + b} Q20 ${35.5 + b} 32 ${31.5 + b} L32 ${36 + b} Q20 ${40 + b} 8 ${36 + b} Z" fill="${C.green}" ${stroke(1.9)}/>
<path d="M11 ${34.2 + b} Q20 ${37.6 + b} 29 ${34.2 + b}" fill="none" stroke="${C.gold}" stroke-width="1.3"/>`;
    return dir === 'up' || dir === 'down' ? band + tail : tail + band;
  },
  // 4: round glasses + bow tie
  (dir, f) => {
    const b = bobOf(f);
    const ring = (x) => `<circle cx="${x}" cy="${24 + b}" r="4.4" fill="#ffffff" fill-opacity="0.15" stroke="${C.gold}" stroke-width="1.7"/>`;
    const bow = (x) => `
<path d="M${x} ${38 + b} l-5.5 -3.2 l0 6.4 Z M${x} ${38 + b} l5.5 -3.2 l0 6.4 Z" fill="${C.burg}" ${stroke(1.6)}/>
<circle cx="${x}" cy="${38 + b}" r="1.6" fill="${C.burgD}" ${stroke(1.2)}/>`;
    if (dir === 'down') return `${ring(15)}${ring(25)}<line x1="19.4" y1="${23.6 + b}" x2="20.6" y2="${23.6 + b}" stroke="${C.gold}" stroke-width="1.5"/>${bow(20)}`;
    if (dir === 'left') return `${ring(12.5)}<line x1="16.9" y1="${23.8 + b}" x2="27" y2="${22.8 + b}" stroke="${C.gold}" stroke-width="1.4"/>`;
    if (dir === 'right') return `${ring(27.5)}<line x1="23.1" y1="${23.8 + b}" x2="13" y2="${22.8 + b}" stroke="${C.gold}" stroke-width="1.4"/>`;
    return `<path d="M7.5 ${23 + b} Q20 ${20 + b} 32.5 ${23 + b}" fill="none" stroke="${C.gold}" stroke-width="1.4"/>`;
  },
  // 5: little sprout with a flower
  (dir, f) => {
    const b = bobOf(f);
    const sway = f === 1 ? 1 : f === 3 ? -1 : 0;
    return `
<path d="M20 ${13 + b} Q${19 + sway} ${7 + b} ${21 + sway} ${3 + b}" fill="none" stroke="${C.greenD}" stroke-width="2.2" stroke-linecap="round"/>
<ellipse cx="${15.5 + sway}" cy="${8 + b}" rx="4.2" ry="2.2" fill="${C.greenL}" transform="rotate(25 ${15.5 + sway} ${8 + b})" ${stroke(1.5)}/>
<ellipse cx="${24.5 + sway}" cy="${7 + b}" rx="4.2" ry="2.2" fill="${C.greenL}" transform="rotate(-25 ${24.5 + sway} ${7 + b})" ${stroke(1.5)}/>
<circle cx="${21 + sway}" cy="${3 + b}" r="2.6" fill="${C.goldL}" ${stroke(1.4)}/>
<circle cx="${21 + sway}" cy="${3 + b}" r="1" fill="${C.burg}"/>`;
  },
];

export function characterSheets() {
  const files = {
    'characters/body.svg': sheet(bodyFrame),
    'characters/face.svg': sheet(faceFrame),
    'characters/shadow.svg': svg(32, 12, shadow(16, 6, 12, 3.6, 0.38)),
  };
  ACCESSORIES.forEach((draw, i) => {
    files[`characters/acc-${i}.svg`] = sheet(draw);
  });
  return files;
}

export const ACCESSORY_COUNT = ACCESSORIES.length;
