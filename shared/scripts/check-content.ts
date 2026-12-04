/**
 * Checks the museum content (shared/content/*.json): `npm run content:check`.
 * Exit code 1 if something is wrong, so it can run in CI or before a demo.
 */
import { readFileSync } from 'node:fs';
import { CONTENT, validateContent, validateMapLinks } from '../src/content';
import type { TiledMap } from '../src/tiled';

const map = JSON.parse(readFileSync(new URL('../maps/museum.tmj', import.meta.url), 'utf8')) as TiledMap;
const errors = [...validateContent(), ...validateMapLinks(map)];
if (errors.length > 0) {
  console.error(`Contenu : ${errors.length} problème(s)\n` + errors.map((e) => `  ✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(
  `Contenu OK : ${CONTENT.rooms.length} salles, ${CONTENT.timeline.length} dates sur la frise, ` +
    `${CONTENT.museum.intro.length} tableaux d'introduction, ${CONTENT.zones.length} zones d'exposition, ` +
    `${CONTENT.exhibits.length} objets exposés (carte vérifiée).`,
);
