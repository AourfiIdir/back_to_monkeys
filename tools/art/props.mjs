/**
 * Placeholder props, 3/4 top-down view, outlined + cel shaded.
 * Every prop: { w, h, base, body } in world px. `base` = y where it touches
 * the floor (its footprint bottom). The game anchors the art at (0.5, base / h).
 */
import { C, svg, stroke, shadow, box, orect, oell, opath, rect, ell, path, line, rng } from './common.mjs';
import { PROPS_2046 } from './props-2046.mjs';

const P = {};

// ------------------------------------------------------------------ entrance hall
P.column = { w: 40, h: 124, base: 116, body: () => `
${shadow(20, 115, 18, 5)}
${box(4, 98, 32, 6, 12, C.marbleL, C.marbleD)}
<rect x="9.5" y="26" width="21" height="72" fill="${C.marble}" ${stroke()}/>
<rect x="23" y="27" width="6.5" height="70" fill="${C.marbleD}"/>
${line(14, 30, 14, 95, C.marbleD, 1.4)}${line(18.5, 30, 18.5, 95, C.marbleD, 1.2)}
<rect x="9.5" y="26" width="21" height="72" fill="none" ${stroke()}/>
${box(5, 16, 30, 4, 10, C.goldL, C.gold)}
${line(8, 26, 32, 26, C.goldD, 1.4)}
${box(2, 6, 36, 5, 6, C.marbleL, C.marbleD)}` };

P.statue_central = { w: 84, h: 156, base: 146, body: () => `
${shadow(42, 145, 38, 8)}
${box(10, 100, 64, 12, 34, C.marbleL, C.marbleD)}
<rect x="10" y="118" width="64" height="4" fill="${C.gold}"/>
<rect x="34" y="125" width="16" height="10" rx="1.5" fill="${C.gold}" ${stroke(1.6)}/>
${line(37, 129, 47, 129, C.goldD, 1)}${line(37, 132, 45, 132, C.goldD, 1)}
<!-- robed figure -->
${opath('M27 106 L33 64 Q42 54 51 64 L57 106 Z', C.marble)}
${path('M42 58 Q51 60 51 64 L57 106 L44 106 Z', C.marbleD)}
${line(37, 72, 35, 104, C.marbleD, 1.4)}${line(43, 70, 42, 104, C.marbleD, 1.2)}${line(49, 75, 50, 104, '#bfb08e', 1.2)}
<path d="M27 106 L33 64 Q42 54 51 64 L57 106 Z" fill="none" ${stroke()}/>
<!-- raised arm holding a golden star -->
${opath('M46 66 L58 40 L63 42 L52 69 Z', C.marble)}
${oell(42, 50, 8.5, 9, C.marble)}
${path('M44 42 Q51 45 50 52 Q47 58 42 59 Z', C.marbleD)}
<ellipse cx="42" cy="50" rx="8.5" ry="9" fill="none" ${stroke()}/>
${path('M34 46 Q42 36 50 46 Q46 42 42 42 Q38 42 34 46 Z', C.marbleD)}
<g filter="url(#glow)"><circle cx="61" cy="32" r="9" fill="${C.goldL}" opacity="0.7"/></g>
${opath('M61 22 L63.6 29 L71 29.4 L65.2 33.8 L67.3 41 L61 36.8 L54.7 41 L56.8 33.8 L51 29.4 L58.4 29 Z', C.gold, 1.8)}
${path('M61 25 L62.6 29.6 L59.4 29.6 Z', C.goldL)}` };

P.reception_desk = { w: 140, h: 78, base: 70, body: () => `
${shadow(70, 69, 66, 7)}
${opath('M6 30 Q70 16 134 30 L134 68 Q70 56 6 68 Z', C.wood)}
${path('M100 25 Q120 27 134 30 L134 68 Q118 64 100 62 Z', C.woodD)}
${line(8, 40, 132, 40, C.gold, 2, 'opacity="0.9"')}
${opath('M24 44 L24 60 Q35 58 46 57 L46 42 Q35 43 24 44 Z', C.woodL, 1.4)}
${opath('M94 42 L94 57 Q105 58 116 60 L116 44 Q105 43 94 42 Z', C.woodL, 1.4)}
<rect x="54" y="44" width="32" height="10" rx="1.5" fill="${C.gold}" ${stroke(1.5)}/>
<text x="70" y="51.6" font-family="Georgia, serif" font-size="6.6" font-weight="700" text-anchor="middle" fill="${C.mid}">ACCUEIL</text>
${opath('M6 22 Q70 8 134 22 L134 30 Q70 16 6 30 Z', C.green)}
${path('M10 23 Q70 10 130 23', 'none', `stroke="${C.greenL}" stroke-width="1.6"`)}
<!-- items on the desk -->
${opath('M28 16 L44 13 L46 20 L30 23 Z', C.marbleL, 1.4)}${line(37, 14, 38.4, 21.6, C.marbleD, 1)}
${oell(104, 16, 6, 4.2, C.gold, 1.6)}<circle cx="104" cy="11.5" r="1.4" fill="${C.goldD}"/>
${oell(70, 15, 4, 2.6, C.burg, 1.4)}` };

P.plant = { w: 40, h: 68, base: 62, body: () => `
${shadow(20, 61, 14, 4)}
${opath('M11 42 L29 42 L27 61 L13 61 Z', C.burg)}
${path('M22 42 L29 42 L27 61 L22 61 Z', C.burgD)}
${orect(9, 38.5, 22, 5, C.gold, 1.5, 1.8)}
${[[-38, 13, 26], [-10, 17, 18], [20, 25, 20], [48, 28, 28], [-62, 10, 32], [78, 31, 34]]
  .map(([a, cx, cy]) => `<ellipse cx="${cx}" cy="${cy}" rx="5" ry="11" fill="${C.greenL}" transform="rotate(${a} ${cx} ${cy})" ${stroke(1.8)}/>`)
  .join('')}
${[[-20, 16, 24], [30, 24, 25]].map(([a, cx, cy]) => `<ellipse cx="${cx}" cy="${cy}" rx="3.6" ry="9" fill="${C.green}" transform="rotate(${a} ${cx} ${cy})" ${stroke(1.5)}/>`).join('')}` };

P.bench = { w: 72, h: 44, base: 38, body: () => `
${shadow(36, 37, 32, 4)}
${orect(9, 26, 5, 12, C.woodD, 1, 1.8)}${orect(58, 26, 5, 12, C.woodD, 1, 1.8)}
${box(4, 14, 64, 9, 7, C.burg, C.wood)}
${line(8, 18, 64, 18, C.burgL, 1.6)}
${line(4, 30, 68, 30, C.gold, 1.2, 'opacity="0.8"')}` };

P.rug = { w: 224, h: 136, base: 136, body: () => `
<rect x="2" y="2" width="220" height="132" rx="6" fill="${C.burg}" opacity="0.95"/>
<rect x="10" y="10" width="204" height="116" rx="4" fill="none" stroke="${C.gold}" stroke-width="3"/>
<rect x="18" y="18" width="188" height="100" rx="3" fill="${C.burgD}" opacity="0.55"/>
<path d="M112 32 L164 68 L112 104 L60 68 Z" fill="none" stroke="${C.gold}" stroke-width="2.4"/>
<path d="M112 48 L140 68 L112 88 L84 68 Z" fill="${C.gold}" opacity="0.55"/>
<circle cx="112" cy="68" r="6" fill="${C.goldL}"/>
${[0, 1, 2, 3].map((i) => `<circle cx="${[30, 194, 30, 194][i]}" cy="${[30, 30, 106, 106][i]}" r="4" fill="${C.gold}" opacity="0.8"/>`).join('')}` };

// ------------------------------------------------------------------ ancient civilizations
P.sarcophagus = { w: 52, h: 108, base: 100, body: () => `
${shadow(26, 99, 24, 6)}
${box(6, 10, 40, 76, 14, C.sand, C.sandD, 6)}
<rect x="6" y="92" width="40" height="3" fill="${C.gold}"/>
${opath('M12 18 Q26 6 40 18 L40 82 Q26 90 12 82 Z', C.gold, 2)}
${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="12" y="${24 + i * 6}" width="28" height="3" fill="${i % 2 ? C.mid : C.green}" opacity="0.9"/>`).join('')}
${oell(26, 26, 9, 11, C.goldL, 1.8)}
${line(21, 24, 24, 24, C.out, 1.6)}${line(28, 24, 31, 24, C.out, 1.6)}
${path('M23 31 Q26 33 29 31', 'none', `stroke="${C.out}" stroke-width="1.2" stroke-linecap="round"`)}
${opath('M16 52 L36 60 M36 52 L16 60', 'none', 3)}
${line(16, 52, 36, 60, C.burg, 2.4)}${line(36, 52, 16, 60, C.burg, 2.4)}
${[0, 1, 2, 3].map((i) => `<rect x="${22}" y="${66 + i * 4}" width="8" height="2" fill="${C.mid}" opacity="0.8"/>`).join('')}` };

P.hieroglyph_panel = { w: 60, h: 48, base: 48, body: () => `
<rect x="2" y="2" width="56" height="44" rx="2" fill="${C.sandL}" ${stroke()}/>
<rect x="5" y="5" width="50" height="38" fill="none" stroke="${C.sandD}" stroke-width="1.4"/>
${line(5, 24, 55, 24, C.sandD, 1)}
<circle cx="14" cy="14" r="4" fill="${C.burg}"/>
<path d="M22 16 q3 -4 6 0 q3 4 6 0" fill="none" stroke="${C.mid}" stroke-width="1.8"/>
<path d="M40 14 q5 -5 10 0 q-5 5 -10 0 Z" fill="none" stroke="${C.green}" stroke-width="1.6"/><circle cx="45" cy="14" r="1.5" fill="${C.green}"/>
<path d="M10 38 l3 -9 l3 9 Z" fill="${C.gold}" ${stroke(1)}/>
<ellipse cx="25" cy="33" rx="2.2" ry="5" fill="${C.green}"/>
<path d="M33 37 q2 -8 7 -8 q4 0 5 4 l-3 0 l0 4 Z" fill="${C.mid}"/>
<path d="M47 30 l4 0 l-4 4 l4 0 l-4 4 l4 0" fill="none" stroke="${C.burg}" stroke-width="1.5"/>` };

P.obelisk = { w: 32, h: 124, base: 116, body: () => `
${shadow(16, 115, 15, 4.5)}
${box(3, 100, 26, 5, 11, C.sandL, C.sandD)}
${opath('M8 100 L10.5 20 L21.5 20 L24 100 Z', C.sand)}
${path('M16.5 20 L21.5 20 L24 100 L17 100 Z', C.sandD)}
<path d="M8 100 L10.5 20 L21.5 20 L24 100 Z" fill="none" ${stroke()}/>
${opath('M10.5 20 L16 6 L21.5 20 Z', C.gold)}${path('M16 6 L21.5 20 L16 20 Z', C.goldD)}
${[30, 42, 54, 66, 78].map((y, i) => `<rect x="${13}" y="${y}" width="${i % 2 ? 4 : 5}" height="${i % 2 ? 6 : 3}" fill="${C.burgD}" opacity="0.75"/>`).join('')}` };

P.urn = { w: 34, h: 48, base: 44, body: () => `
${shadow(17, 43, 11, 3.2)}
${opath('M11 16 Q3 28 11 38 L23 38 Q31 28 23 16 Z', C.terra)}
${path('M19 16 L23 16 Q31 28 23 38 L19 38 Z', C.terraD)}
<path d="M11 16 Q3 28 11 38 L23 38 Q31 28 23 16 Z" fill="none" ${stroke()}/>
<rect x="7.5" y="22" width="19" height="7" fill="${C.mid}"/>
<path d="M8 28 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5" fill="none" stroke="${C.gold}" stroke-width="1.2"/>
${orect(13, 8, 8, 9, C.terra, 1, 2)}${orect(10.5, 5, 13, 4, C.terraD, 1.5, 2)}
${opath('M13 12 Q6 12 8 20', 'none', 2.2)}${opath('M21 12 Q28 12 26 20', 'none', 2.2)}
${orect(13, 38, 8, 5, C.terraD, 1, 1.8)}` };

P.guardian_statue = { w: 46, h: 100, base: 92, body: () => `
${shadow(23, 91, 21, 5)}
${box(6, 70, 34, 6, 16, C.sandL, C.sandD)}
<!-- seated cat guardian, dark basalt -->
${opath('M11 74 Q8 52 18 44 L28 44 Q38 52 35 74 Z', C.basalt)}
${path('M24 44 L28 44 Q38 52 35 74 L26 74 Z', '#212a34')}
<path d="M11 74 Q8 52 18 44 L28 44 Q38 52 35 74 Z" fill="none" ${stroke()}/>
${opath('M16 74 L16 58 M30 74 L30 58', 'none', 2)}
${oell(23, 32, 9, 9, C.basalt)}
${opath('M15 27 L15 17 L21 24 Z', C.basalt, 1.8)}${opath('M31 27 L31 17 L25 24 Z', C.basalt, 1.8)}
${ell(20, 31, 1.8, 1.1, C.gold)}${ell(26, 31, 1.8, 1.1, C.gold)}
${path('M22 35 L24 35 L23 36.4 Z', C.basaltL)}
<path d="M15 44 Q23 49 31 44" fill="none" stroke="${C.gold}" stroke-width="2.6"/>
<circle cx="23" cy="47.5" r="2" fill="${C.gold}" ${stroke(1)}/>
<circle cx="31.5" cy="33" r="1.4" fill="none" stroke="${C.gold}" stroke-width="1.2"/>
${path('M13 26 Q16 22 20 24', 'none', `stroke="${C.basaltL}" stroke-width="1.4"`)}` };

// ------------------------------------------------------------------ display cases
function displayCase(item) {
  return `
${shadow(24, 67, 22, 5)}
${box(6, 42, 36, 6, 20, C.woodL, C.wood)}
<rect x="6" y="52" width="36" height="2.4" fill="${C.gold}"/>
${oell(24, 40, 11, 3, C.burg, 1.4)}
${item}
<rect x="8" y="10" width="32" height="32" fill="${C.glass}" fill-opacity="0.22" ${stroke(1.8)}/>
<rect x="8" y="5" width="32" height="7" fill="${C.glass}" fill-opacity="0.45" ${stroke(1.8)}/>
${line(12, 16, 18, 10, '#ffffff', 1.6, 'opacity="0.7"')}${line(12, 24, 24, 12, '#ffffff', 1.2, 'opacity="0.45"')}
${line(8, 5, 8, 42, C.gold, 1.4)}${line(40, 5, 40, 42, C.gold, 1.4)}`;
}
const CASES = {
  mask: `${opath('M16 20 Q24 13 32 20 L31 32 Q24 40 17 32 Z', C.gold, 1.6)}
${path('M24 15 Q32 18 31 32 Q27 37 24 38 Z', C.goldD, 'opacity="0.6"')}
${ell(20.5, 25, 2, 1.2, C.out)}${ell(27.5, 25, 2, 1.2, C.out)}${line(22, 32, 26, 32, C.out, 1.2)}
${[0, 1, 2].map((i) => `<rect x="15" y="${22 + i * 4}" width="2" height="2.4" fill="${C.mid}"/><rect x="31" y="${22 + i * 4}" width="2" height="2.4" fill="${C.mid}"/>`).join('')}`,
  vase: `${opath('M20 18 L28 18 L28 22 Q34 28 28 38 L20 38 Q14 28 20 22 Z', '#3c6f9e', 1.6)}
${rect(16.5, 27, 15, 3, C.gold)}${path('M25 22 Q31 28 27 38 L24 38 Z', '#2b5279', 'opacity="0.7"')}`,
  fossil: `${oell(24, 29, 9.5, 9, C.bone, 1.6)}
<path d="M24 29 m0 -1.5 a1.5 1.5 0 1 1 -1.5 1.5 a3.5 3.5 0 0 1 3.5 -3.5 a5.5 5.5 0 0 1 5.5 5.5 a7.5 7.5 0 0 1 -7.5 7.5" fill="none" stroke="${C.boneD}" stroke-width="1.6"/>
${[0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * Math.PI * 2;
    return line(24 + Math.cos(a) * 5, 29 + Math.sin(a) * 5, 24 + Math.cos(a) * 9, 29 + Math.sin(a) * 9, C.boneD, 1);
  }).join('')}`,
  orb: `<g filter="url(#glow)"><circle cx="24" cy="27" r="10" fill="#7ad6e0" opacity="0.75"/></g>
${oell(24, 27, 7.5, 7.5, '#4fa6c9', 1.6)}${ell(21.5, 24.5, 2.6, 2, '#e8fbff', 'opacity="0.9"')}
${path('M17 30 Q24 34 31 30', 'none', `stroke="#a875d6" stroke-width="1.4"`)}
${orect(19, 34, 10, 4, C.gold, 1, 1.4)}`,
};
for (const [k, item] of Object.entries(CASES)) {
  P[`display_case_${k}`] = { w: 48, h: 72, base: 66, body: () => displayCase(item) };
}

// ------------------------------------------------------------------ paintings (wall-mounted)
function painting(canvas) {
  return `
<rect x="1.5" y="1.5" width="51" height="41" rx="2" fill="${C.gold}" ${stroke()}/>
<rect x="5" y="5" width="44" height="34" fill="${C.goldD}"/>
<svg x="7" y="7" width="40" height="30" viewBox="0 0 40 30" overflow="hidden">${canvas}</svg>
<rect x="7" y="7" width="40" height="30" fill="none" stroke="${C.out}" stroke-width="1"/>
${line(3.5, 3.5, 50.5, 3.5, C.goldL, 1.4)}`;
}
const PAINTINGS = {
  sunset: `<rect width="40" height="30" fill="${C.burg}"/><rect y="10" width="40" height="20" fill="#c46a4a"/>
<circle cx="26" cy="15" r="6" fill="${C.goldL}"/><path d="M0 22 Q12 15 22 21 Q31 17 40 21 L40 30 L0 30 Z" fill="${C.mid}"/>
<path d="M0 26 Q14 22 40 26 L40 30 L0 30 Z" fill="${C.green}"/>`,
  sea: `<rect width="40" height="30" fill="#9fc3c9"/><circle cx="31" cy="8" r="3.5" fill="${C.marbleL}"/>
<rect y="15" width="40" height="15" fill="${C.mid}"/><path d="M0 19 q5 -3 10 0 t10 0 t10 0 t10 0" fill="none" stroke="${C.marble}" stroke-width="1.2"/>
<path d="M0 24 q5 -3 10 0 t10 0 t10 0 t10 0" fill="none" stroke="#7aa6b3" stroke-width="1.2"/>
<path d="M12 15 L20 15 L18 12 L14 12 Z" fill="${C.burg}"/><line x1="16" y1="12" x2="16" y2="5" stroke="${C.out}" stroke-width="0.9"/><path d="M16 5 L21 10 L16 10 Z" fill="${C.marbleL}"/>`,
  portrait: `<rect width="40" height="30" fill="${C.green}"/><ellipse cx="20" cy="31" rx="13" ry="9" fill="${C.burg}"/>
<ellipse cx="20" cy="14" rx="6" ry="7.5" fill="#e8c4a0"/><path d="M13 12 Q14 4 20 5 Q27 5 27 12 Q24 8 20 8 Q16 8 13 12 Z" fill="${C.mid}"/>
<circle cx="18" cy="14" r="0.9" fill="${C.out}"/><circle cx="22.5" cy="14" r="0.9" fill="${C.out}"/><path d="M18.5 18 Q20.2 19 22 18" stroke="${C.burgD}" stroke-width="0.8" fill="none"/>
<path d="M14 26 L20 29 L26 26" fill="none" stroke="${C.gold}" stroke-width="1.2"/>`,
  abstract: `<rect width="40" height="30" fill="${C.marble}"/><circle cx="12" cy="12" r="8" fill="${C.burg}"/>
<rect x="20" y="4" width="14" height="14" fill="${C.mid}" transform="rotate(12 27 11)"/><path d="M4 28 L18 16 L30 28 Z" fill="${C.green}"/>
<circle cx="31" cy="23" r="4" fill="${C.gold}"/><line x1="0" y1="20" x2="40" y2="9" stroke="${C.out}" stroke-width="1"/>`,
  night: `<rect width="40" height="30" fill="${C.mid}"/>${[[5, 5], [12, 9], [22, 4], [34, 7], [28, 12], [8, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.9" fill="${C.marbleL}"/>`).join('')}
<circle cx="31" cy="7" r="4" fill="${C.goldL}"/><circle cx="33" cy="6" r="3.6" fill="${C.mid}"/>
<path d="M0 24 Q10 16 20 22 Q30 18 40 23 L40 30 L0 30 Z" fill="${C.green}"/><rect x="24" y="17" width="5" height="6" fill="${C.burgD}"/><rect x="25.6" y="19" width="1.8" height="1.8" fill="${C.goldL}"/>`,
  forest: `<rect width="40" height="30" fill="#cfe0d2"/>${[[6, 26, 9], [14, 28, 12], [24, 27, 10], [33, 28, 13]].map(([x, y, h]) => `<path d="M${x} ${y - h - 6} L${x + 6} ${y} L${x - 6} ${y} Z" fill="${C.green}"/><rect x="${x - 1}" y="${y}" width="2" height="3" fill="${C.woodD}"/>`).join('')}
<rect y="28" width="40" height="2" fill="${C.greenD}"/><circle cx="33" cy="6" r="3" fill="${C.goldL}"/>`,
};
for (const [k, canvas] of Object.entries(PAINTINGS)) {
  P[`painting_${k}`] = { w: 54, h: 44, base: 44, body: () => painting(canvas) };
}

P.bust = { w: 32, h: 84, base: 78, body: () => `
${shadow(16, 77, 14, 4)}
${box(6, 42, 20, 4, 32, C.marbleL, C.marbleD)}
<rect x="6" y="52" width="20" height="2.2" fill="${C.gold}"/>
${opath('M5 44 Q16 30 27 44 Z', C.marble)}
${orect(13, 30, 6, 8, C.marble, 1, 1.8)}
${oell(16, 24, 7, 8.5, C.marble)}
${path('M16 16 Q23 18 23 24 Q22 30 16 32.5 Z', C.marbleD, 'opacity="0.8"')}
<ellipse cx="16" cy="24" rx="7" ry="8.5" fill="none" ${stroke()}/>
${path('M9 21 Q10 14 16 14.5 Q22 14 23 21 Q20 17 16 17 Q12 17 9 21 Z', C.marbleD)}
${line(13, 24, 14.6, 24, C.marbleD, 1.2)}${line(17.6, 24, 19.2, 24, C.marbleD, 1.2)}` };

// ------------------------------------------------------------------ science & natural history
P.dino_skeleton = { w: 204, h: 160, base: 150, body: () => {
  const bone = (d, w = 4) => `<path d="${d}" fill="none" stroke="${C.out}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="${C.bone}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ribs = [80, 90, 100, 110, 120, 130]
    .map((x, i) => bone(`M${x} ${62 - (i < 3 ? i : 5 - i) * 2} Q${x + 6} ${82} ${x + 2} ${96 - Math.abs(i - 2.5) * 2}`, 2.4))
    .join('');
  return `
${shadow(102, 148, 96, 9)}
${box(8, 110, 188, 12, 28, C.green, C.wood)}
<rect x="8" y="126" width="188" height="3" fill="${C.gold}"/>
${line(70, 116, 70, 72, C.goldD, 2)}${line(140, 116, 140, 72, C.goldD, 2)}
${bone('M96 104 L92 84 L98 70', 4.5)}${bone('M128 104 L132 84 L126 70', 4.5)}
${bone('M84 108 L80 88 L86 72', 5)}${bone('M140 108 L144 88 L138 72', 5)}
${bone('M40 32 Q56 40 70 60 Q100 54 140 64 Q170 74 196 96', 5)}
${ribs}
${oell(32, 28, 14, 9, C.bone)}
${path('M22 30 Q32 36 44 30', 'none', `stroke="${C.boneD}" stroke-width="1.6"`)}
${ell(30, 25, 2.6, 2.2, C.out)}
${[0, 1, 2, 3].map((i) => line(22 + i * 4, 32, 22 + i * 4, 35.4, C.out, 1)).join('')}
${[150, 162, 174, 186].map((x, i) => line(x, 72 + i * 6, x + 3, 66 + i * 6, C.out, 1.4)).join('')}`;
} };

P.globe = { w: 36, h: 62, base: 56, body: () => `
${shadow(18, 55, 12, 3.5)}
${box(8, 48, 20, 3, 5, C.goldL, C.goldD)}
${orect(16.5, 36, 3, 12, C.goldD, 1, 1.6)}
${oell(18, 22, 13, 13, '#2b5c7a')}
${path('M9 16 Q14 12 18 16 Q20 22 14 24 Q10 22 9 16 Z', C.greenL)}${path('M21 22 Q27 20 29 26 Q26 31 22 29 Z', C.greenL)}
${path('M18 9 Q22 10 24 13 Q21 14 18 12 Z', C.greenL)}
${ell(13, 16, 3, 2, '#ffffff', 'opacity="0.35"')}
<ellipse cx="18" cy="22" rx="13" ry="13" fill="none" ${stroke()}/>
<path d="M4 26 Q18 40 32 18" fill="none" stroke="${C.gold}" stroke-width="2"/>` };

P.telescope = { w: 46, h: 72, base: 66, body: () => `
${shadow(23, 65, 14, 3.5)}
${line(23, 40, 10, 65, C.out, 4.2)}${line(23, 40, 10, 65, C.wood, 2.4)}
${line(23, 40, 36, 65, C.out, 4.2)}${line(23, 40, 36, 65, C.wood, 2.4)}
${line(23, 40, 23, 64, C.out, 4.2)}${line(23, 40, 23, 64, C.woodD, 2.4)}
${opath('M6 36 L38 12 L43 18 L11 43 Z', C.gold)}
${path('M24 26 L38 15 L41 18 L27 29 Z', C.goldL)}
${oell(40.5, 15, 3.5, 5, C.goldD, 1.8)}
${orect(4, 37, 7, 6, C.mid, 1.5, 1.8)}
${oell(23, 39, 3, 3, C.goldD, 1.6)}` };

P.lab_table = { w: 64, h: 58, base: 52, body: () => `
${shadow(32, 51, 30, 4)}
${orect(6, 38, 4, 14, C.woodD, 1, 1.6)}${orect(54, 38, 4, 14, C.woodD, 1, 1.6)}
${box(3, 24, 58, 9, 8, C.marbleL, C.wood)}
<!-- microscope -->
${orect(10, 20, 12, 4, C.mid, 1, 1.5)}${opath('M15 20 L15 12 Q15 8 19 8 L21 8 L21 11 L18 11 L18 20 Z', C.mid, 1.5)}
${opath('M17 6 L23 4 L24 8 L18 10 Z', C.gold, 1.4)}
<!-- flasks -->
${opath('M33 10 L37 10 L37 15 L42 24 L28 24 L33 15 Z', '#e7f4f2', 1.5)}${path('M30.5 20 L39.5 20 L42 24 L28 24 Z', C.greenL)}
${oell(51, 20, 5.5, 5, '#e7f4f2', 1.5)}${path('M45.6 21 Q51 26 56.4 21 Q56 25 51 25 Q46 25 45.6 21 Z', C.gold)}${orect(49.5, 10, 3, 6, '#e7f4f2', 1, 1.3)}` };

// ------------------------------------------------------------------ archive
P.bookshelf = { w: 64, h: 108, base: 102, body: () => {
  const r = rng(7);
  const colors = [C.burg, C.green, C.gold, C.mid, C.burgL, C.greenL, C.woodL];
  let books = '';
  for (let shelf = 0; shelf < 4; shelf++) {
    let x = 8;
    const yb = 34 + shelf * 20;
    while (x < 54) {
      const w = 3 + Math.floor(r() * 4);
      if (x + w > 56) break;
      const h = 12 + Math.floor(r() * 5);
      const c = colors[Math.floor(r() * colors.length)];
      if (r() < 0.12) {
        books += `<rect x="${x}" y="${yb - h + 3}" width="${h - 2}" height="${w}" fill="${c}" stroke="${C.out}" stroke-width="0.9"/>`;
        x += h - 1;
      } else {
        books += `<rect x="${x}" y="${yb - h}" width="${w}" height="${h}" fill="${c}" stroke="${C.out}" stroke-width="0.9"/>`;
        if (r() < 0.5) books += `<rect x="${x}" y="${yb - h + 3}" width="${w}" height="1.2" fill="${C.goldL}"/>`;
        x += w + 0.4;
      }
    }
  }
  return `
${shadow(32, 101, 30, 4.5)}
${box(2, 6, 60, 6, 90, C.woodL, C.wood)}
<rect x="6" y="14" width="52" height="82" fill="${C.woodD}"/>
${books}
${[34, 54, 74, 94].map((y) => `<rect x="5" y="${y}" width="54" height="3" fill="${C.woodL}" stroke="${C.out}" stroke-width="1"/>`).join('')}
<rect x="2" y="12" width="60" height="90" rx="2" fill="none" ${stroke()}/>
${line(5, 9, 59, 9, C.gold, 1.4)}`;
} };

P.cabinet = { w: 40, h: 76, base: 70, body: () => `
${shadow(20, 69, 18, 4)}
${box(3, 6, 34, 6, 58, C.greenL, C.green)}
${[0, 1, 2, 3].map((i) => `<rect x="7" y="${16 + i * 13}" width="26" height="11" rx="1.5" fill="${C.greenD}" ${stroke(1.3)}/>
<rect x="15" y="${18.5 + i * 13}" width="10" height="3.4" fill="${C.marbleL}" stroke="${C.gold}" stroke-width="0.8"/>
<rect x="17" y="${23.5 + i * 13}" width="6" height="1.8" rx="0.9" fill="${C.gold}"/>`).join('')}` };

P.desk_book = { w: 76, h: 60, base: 54, body: () => `
${shadow(38, 53, 34, 4)}
${orect(7, 40, 5, 14, C.woodD, 1, 1.6)}${orect(64, 40, 5, 14, C.woodD, 1, 1.6)}
${box(4, 22, 68, 12, 8, C.woodL, C.wood)}
${line(6, 38, 70, 38, C.gold, 1.2)}
<!-- open book -->
${opath('M22 26 Q30 22 38 26 L38 16 Q30 12 22 16 Z', C.marbleL, 1.5)}
${opath('M38 26 Q46 22 54 26 L54 16 Q46 12 38 16 Z', C.marble, 1.5)}
${[0, 1, 2].map((i) => line(25, 18 + i * 2.5, 35, 17 + i * 2.5, C.marbleD, 0.9)).join('')}
${[0, 1, 2].map((i) => line(41, 17 + i * 2.5, 51, 18 + i * 2.5, C.marbleD, 0.9)).join('')}
<path d="M44 16 L44 24 L46 22 L48 24 L48 15.5" fill="${C.burg}"/>
<!-- candle -->
<g filter="url(#glow)"><circle cx="64" cy="8" r="6" fill="${C.goldL}" opacity="0.8"/></g>
${orect(61.5, 12, 5, 12, C.marbleL, 1, 1.4)}${opath('M64 5 Q66.5 9 64 11.5 Q61.5 9 64 5 Z', '#ffd98a', 1.2)}
${oell(64, 24, 5, 1.8, C.gold, 1.3)}
<!-- ink -->
${orect(10, 20, 6, 5, C.mid, 1.5, 1.3)}${line(14, 20, 19, 12, C.marbleL, 1.2)}` };

P.terminal = { w: 42, h: 68, base: 62, body: () => `
${shadow(21, 61, 16, 4)}
${box(8, 42, 26, 5, 15, C.goldL, C.goldD)}
${line(12, 52, 30, 52, C.gold, 1.4)}
${box(3, 6, 36, 5, 32, C.midL, C.mid, 3)}
<rect x="7.5" y="15" width="27" height="19" rx="2.5" fill="${C.screen}" stroke="${C.gold}" stroke-width="1.6"/>
<g filter="url(#glow)"><rect x="10" y="18" width="22" height="13" fill="${C.screenL}" opacity="0.25"/></g>
${line(11, 20, 25, 20, C.screenL, 1.3)}${line(11, 23.5, 21, 23.5, C.screenL, 1.3)}${line(11, 27, 28, 27, C.screenL, 1.3)}
<rect x="27" y="29" width="3" height="2" fill="${C.screenL}"/>
<circle cx="35" cy="36" r="1.3" fill="${C.burgL}"/>` };

// ------------------------------------------------------------------ architecture
P.wall_lamp = { w: 22, h: 30, base: 30, body: () => `
<g filter="url(#glow)"><circle cx="11" cy="8" r="7" fill="${C.goldL}" opacity="0.85"/></g>
${oell(11, 20, 4.5, 7, C.gold, 1.6)}
${orect(9, 10, 4, 6, C.marbleL, 1, 1.3)}
${opath('M11 3 Q14 7 11 10 Q8 7 11 3 Z', '#fff0c2', 1.1)}` };

P.sign_archives = { w: 100, h: 18, base: 18, body: () => `
<rect x="1.5" y="1.5" width="97" height="15" rx="2" fill="${C.mid}" stroke="${C.gold}" stroke-width="1.8"/>
<text x="50" y="12.2" font-family="Georgia, serif" font-size="8" letter-spacing="1" font-weight="700" text-anchor="middle" fill="${C.gold}">ARCHIVES · ACCÈS RESTREINT</text>` };

function arch(opening, closed) {
  const w = opening + 24;
  const h = 80;
  const L = 0;
  const R = w - 12;
  const pil = (x) => `
<rect x="${x}" y="14" width="12" height="${h - 14}" fill="${C.marble}" ${stroke()}/>
<rect x="${x + 8}" y="15" width="4" height="${h - 16}" fill="${C.marbleD}"/>
<rect x="${x}" y="14" width="12" height="${h - 14}" fill="none" ${stroke()}/>
${box(x - 2, 12, 16, 3, 5, C.goldL, C.gold)}
${box(x - 1, h - 8, 14, 2, 6, C.marbleL, C.marbleD)}`;
  let doors = '';
  if (closed) {
    const half = opening / 2;
    for (const dx of [12, 12 + half]) {
      doors += `<rect x="${dx}" y="16" width="${half}" height="${h - 16}" fill="${C.wood}" ${stroke()}/>
<rect x="${dx + 5}" y="22" width="${half - 10}" height="${(h - 30) / 2}" fill="none" stroke="${C.woodD}" stroke-width="1.6"/>
<rect x="${dx + 5}" y="${26 + (h - 30) / 2}" width="${half - 10}" height="${(h - 34) / 2}" fill="none" stroke="${C.woodD}" stroke-width="1.6"/>`;
    }
    doors += `<circle cx="${12 + half - 4}" cy="${h / 2 + 6}" r="2" fill="${C.gold}" ${stroke(1)}/><circle cx="${12 + half + 4}" cy="${h / 2 + 6}" r="2" fill="${C.gold}" ${stroke(1)}/>`;
  }
  return {
    w,
    h,
    base: h,
    body: () => `
${doors}
${pil(L)}${pil(R)}
${opath(`M2 16 L2 8 Q${w / 2} -4 ${w - 2} 8 L${w - 2} 16 Q${w / 2} 6 2 16 Z`, C.marble)}
<path d="M6 11 Q${w / 2} 0 ${w - 6} 11" fill="none" stroke="${C.gold}" stroke-width="2"/>
${opath(`M${w / 2 - 6} 1 L${w / 2 + 6} 1 L${w / 2 + 4} 12 L${w / 2 - 4} 12 Z`, C.gold, 1.8)}`,
  };
}
P.arch_2 = arch(64, false);
P.arch_2_locked = arch(64, true);
P.arch_4 = arch(128, false);
P.arch_4_locked = arch(128, true);

Object.assign(P, PROPS_2046);

export function propFiles() {
  const files = {};
  const meta = {};
  for (const [key, p] of Object.entries(P)) {
    files[`props/${key}.svg`] = svg(p.w, p.h, p.body());
    meta[key] = { url: `assets/props/${key}.svg`, width: p.w, height: p.h, anchorY: +(p.base / p.h).toFixed(4) };
  }
  return { files, meta };
}
