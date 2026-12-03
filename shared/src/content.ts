/**
 * MUSEUM CONTENT: texts and data that the narrative team edits in shared/content/*.json,
 * read the same way by the client (display) and the server (validation, later scoring).
 * Check edits with `npm run content:check`.
 */
import museumJson from '../content/museum.json';
import roomsJson from '../content/rooms.json';
import timelineJson from '../content/timeline.json';

export type VisitMode = 'discovery' | 'mission';
export const VISIT_MODES: readonly VisitMode[] = ['discovery', 'mission'];

export interface IntroSlide {
  years: string;
  title: string;
  text: string;
}

export interface ModeInfo {
  title: string;
  subtitle: string;
  pitch: string;
  details: string[];
}

export interface MuseumContent {
  name: string;
  slogan: string;
  fictionNotice: string;
  intro: IntroSlide[];
  info: { title: string; body: string };
  modes: Record<VisitMode, ModeInfo>;
  leaderboard: { title: string; body: string; note?: string };
  /** Shown at a counter whose registration is not open yet. */
  soon: string;
  /** Shown on the "en préparation" sign of rooms that are not furnished yet. */
  preparation: string;
}

export interface RoomContent {
  /** Same as the roomId in the map. */
  id: string;
  title: string;
  tagline: string;
  description: string;
  zones: string[];
  status: 'open' | 'preparation';
}

export interface TimelineEvent {
  /** "2031" or a range "2020–2029". */
  year: string;
  title: string;
  text: string;
  /** Room id (rooms.json). */
  room: string;
  /** Optional: how it relates to other events (filiation). */
  link?: string;
}

export interface Content {
  museum: MuseumContent;
  rooms: RoomContent[];
  timeline: TimelineEvent[];
}

export const CONTENT: Content = {
  museum: museumJson as MuseumContent,
  rooms: (roomsJson as { rooms: RoomContent[] }).rooms,
  timeline: (timelineJson as { events: TimelineEvent[] }).events,
};

export function roomContent(id: string): RoomContent | undefined {
  return CONTENT.rooms.find((r) => r.id === id);
}

const filled = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

/** Returns a list of human-readable problems (empty = content is valid). */
export function validateContent(c: Content = CONTENT): string[] {
  const errors: string[] = [];
  const m = c.museum;
  for (const k of ['name', 'slogan', 'fictionNotice', 'soon', 'preparation'] as const) {
    if (!filled(m?.[k])) errors.push(`museum.json : « ${k} » est vide ou manquant`);
  }
  if (!Array.isArray(m?.intro) || m.intro.length === 0) errors.push('museum.json : « intro » doit contenir au moins un tableau');
  else
    m.intro.forEach((s, i) => {
      for (const k of ['years', 'title', 'text'] as const)
        if (!filled(s?.[k])) errors.push(`museum.json : intro[${i}].${k} est vide`);
    });
  if (!filled(m?.info?.title) || !filled(m?.info?.body)) errors.push('museum.json : « info » doit avoir title et body');
  for (const mode of VISIT_MODES) {
    const mi = m?.modes?.[mode];
    if (!mi || !filled(mi.title) || !filled(mi.pitch) || !Array.isArray(mi.details))
      errors.push(`museum.json : modes.${mode} incomplet (title, pitch, details)`);
  }

  const ids = new Set<string>();
  if (!Array.isArray(c.rooms) || c.rooms.length === 0) errors.push('rooms.json : aucune salle');
  else
    c.rooms.forEach((r, i) => {
      if (!filled(r?.id)) errors.push(`rooms.json : rooms[${i}].id est vide`);
      else if (ids.has(r.id)) errors.push(`rooms.json : id en double « ${r.id} »`);
      else ids.add(r.id);
      if (!filled(r?.title)) errors.push(`rooms.json : « ${r?.id ?? i} » n'a pas de titre`);
      if (r?.status !== 'open' && r?.status !== 'preparation')
        errors.push(`rooms.json : « ${r?.id ?? i} » status doit être open ou preparation`);
    });

  let prev = -Infinity;
  if (!Array.isArray(c.timeline) || c.timeline.length === 0) errors.push('timeline.json : aucun événement');
  else
    c.timeline.forEach((e, i) => {
      const where = `timeline.json : events[${i}] (${e?.year ?? '?'})`;
      const y = /^(\d{4})(\s?[–-]\s?\d{4})?$/.exec(String(e?.year ?? ''));
      if (!y) errors.push(`${where} : année invalide (ex. « 2031 » ou « 2020–2029 »)`);
      else {
        const start = Number(y[1]);
        if (start < prev) errors.push(`${where} : pas dans l'ordre chronologique`);
        prev = start;
      }
      if (!filled(e?.title) || !filled(e?.text)) errors.push(`${where} : title et text sont obligatoires`);
      if (!ids.has(e?.room)) errors.push(`${where} : salle inconnue « ${e?.room} »`);
    });
  return errors;
}
