/** Shared palette + SVG helpers for the placeholder art generator. */

export const C = {
  // brief palette
  mid: '#142635', // midnight blue
  green: '#28605C', // deep museum green
  gold: '#C5A05B', // antique gold
  marble: '#E9DEC8', // warm marble
  burg: '#793D49', // burgundy
  // derived shades (cel shading)
  midL: '#22405a',
  midD: '#0c1822',
  greenL: '#3b827c',
  greenD: '#1c4744',
  goldL: '#e4c98d',
  goldD: '#957637',
  marbleL: '#f8f2e4',
  marbleD: '#cdbf9f',
  burgL: '#9a5562',
  burgD: '#56262f',
  wood: '#7a5236',
  woodL: '#9b6d47',
  woodD: '#553722',
  sand: '#d8b98a',
  sandL: '#ead2a8',
  sandD: '#b5925d',
  bone: '#efe6cf',
  boneD: '#c9ba94',
  terra: '#b8683f',
  terraD: '#8c4a2a',
  basalt: '#2c3743',
  basaltL: '#435263',
  glass: '#cfe9ec',
  screen: '#0d3b33',
  screenL: '#8ff0c0',
  out: '#101d28', // outline
};

export const OUT_W = 2.2;
export const stroke = (w = OUT_W) => `stroke="${C.out}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export function svg(w, h, body, defs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>
${defs}
</defs>
${body}
</svg>`;
}

/** Soft floor shadow. */
export const shadow = (cx, cy, rx, ry, o = 0.3) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}" filter="url(#soft)"/>`;

/**
 * A 3/4-view box: top surface (seen from above) + front face, outlined.
 * (x, y) = top-left of the top surface.
 */
export function box(x, y, w, top, front, cTop, cFront, r = 2) {
  return `<g>
<rect x="${x}" y="${y + top}" width="${w}" height="${front}" rx="${r}" fill="${cFront}" ${stroke()}/>
<rect x="${x}" y="${y}" width="${w}" height="${top + r}" rx="${r}" fill="${cTop}" ${stroke()}/>
</g>`;
}

export const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

export const orect = (x, y, w, h, fill, r = 2, sw = OUT_W) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${stroke(sw)}/>`;

export const ell = (cx, cy, rx, ry, fill, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;

export const oell = (cx, cy, rx, ry, fill, sw = OUT_W) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${stroke(sw)}/>`;

export const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const opath = (d, fill, sw = OUT_W) => `<path d="${d}" fill="${fill}" ${stroke(sw)}/>`;
export const line = (x1, y1, x2, y2, color, w = 1.2, extra = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" ${extra}/>`;

/** Deterministic pseudo-random generator (same art every run). */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
