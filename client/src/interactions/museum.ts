/**
 * Musée 2046: what the hall's objects do. Registered through the public registry,
 * exactly like the narrative team's hooks; the texts come from shared/content/*.json.
 *
 * Honest by design: the registration counters and the leaderboard say they are not
 * open yet, and the rooms say they are being installed.
 */
import { CONTENT, VISIT_MODES, roomContent, type VisitMode } from '@museum/shared';
import { onInteract } from './registry';

let installed = false;

export function installMuseumHandlers(): void {
  if (installed) return;
  installed = true;
  const m = CONTENT.museum;

  // Guichets: present the two ways to visit (registration comes in the next version)
  onInteract('counter', (item, ctx) => {
    const mode = String(item.prop.props.mode ?? '') as VisitMode;
    if (!VISIT_MODES.includes(mode)) return false;
    const info = m.modes[mode];
    ctx.openPanel({ title: info.title, subtitle: info.subtitle, body: info.pitch, list: info.details, note: m.soon });
    return true;
  });

  onInteract('timeline', (_item, ctx) => {
    ctx.openTimeline();
    return true;
  });

  onInteract('hall-info', (_item, ctx) => {
    ctx.openPanel({
      title: m.info.title,
      subtitle: "Point d'accueil",
      body: m.info.body,
      actions: [
        { label: 'Voir la frise', onClick: () => ctx.openTimeline() },
        { label: "Revoir l'introduction", onClick: () => ctx.openIntro() },
      ],
    });
    return true;
  });

  // The fresco of humanity (north wall): the long road up to 2006, then the timeline
  onInteract('hall-fresco', (_item, ctx) => {
    ctx.openPanel({
      title: m.fresco.title,
      subtitle: m.fresco.subtitle,
      body: m.fresco.body,
      note: m.fresco.note,
      actions: [{ label: 'Voir la frise 2006 → 2046', onClick: () => ctx.openTimeline() }],
    });
    return true;
  });

  onInteract('hall-leaderboard', (_item, ctx) => {
    ctx.openPanel({ title: m.leaderboard.title, subtitle: 'Écran du hall', body: m.leaderboard.body, note: m.leaderboard.note });
    return true;
  });

  // Signposts and "en préparation" signs: Tiled property `room` = room id (rooms.json)
  onInteract('info', (item, ctx) => {
    const room = roomContent(String(item.prop.props.room ?? ''));
    if (!room) return false;
    ctx.openPanel({
      title: room.title,
      subtitle: item.prop.prop === 'sign_preparation' ? 'Salle en préparation' : 'Orientation',
      body: `${room.tagline}\n\n${room.description}`,
      list: room.zones.length > 0 ? room.zones.map((z) => `Espace : ${z}`) : undefined,
      note: room.status === 'preparation' ? m.preparation : undefined,
    });
    return true;
  });
}
