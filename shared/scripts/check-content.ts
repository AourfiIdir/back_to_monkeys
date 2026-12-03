/**
 * Checks the museum content (shared/content/*.json): `npm run content:check`.
 * Exit code 1 if something is wrong, so it can run in CI or before a demo.
 */
import { CONTENT, validateContent } from '../src/content';

const errors = validateContent();
if (errors.length > 0) {
  console.error(`Contenu : ${errors.length} problème(s)\n` + errors.map((e) => `  ✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(
  `Contenu OK : ${CONTENT.rooms.length} salles, ${CONTENT.timeline.length} dates sur la frise, ` +
    `${CONTENT.museum.intro.length} tableaux d'introduction.`,
);
