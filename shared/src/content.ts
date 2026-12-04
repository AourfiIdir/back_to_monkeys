/**
 * MUSEUM CONTENT: texts and data that the narrative team edits in shared/content/*.json,
 * read the same way by the client (display) and the server (validation, later scoring).
 * Check edits with `npm run content:check`.
 */
import museumJson from '../content/museum.json';
import roomsJson from '../content/rooms.json';
import timelineJson from '../content/timeline.json';
import exhibitsJson from '../content/exhibits.json';
import activitiesJson from '../content/activities.json';
import type { TiledMap } from './tiled';
import { getPlacedProps, getRooms } from './tiled';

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
  /** The fresco of humanity on the hall's north wall. */
  fresco: { title: string; subtitle: string; body: string; note?: string };
  /** Shown when the server runs a newer map than this page (reload needed). */
  outdated: { title: string; body: string; button: string };
  /** Photo souvenir (screenshot + Instagram share through the server). */
  share: ShareTexts;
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

/** An exhibition zone inside a room (e.g. "BioPrint 24" in Technology). */
export interface ZoneContent {
  /** Same as the Tiled property `zone` of the zone's area in the map. */
  id: string;
  /** Room id (rooms.json). */
  room: string;
  title: string;
  subtitle: string;
  /** Year of the invention / discovery (timeline.json). */
  year: string;
  /** Main description, shown when the visitor enters the zone. */
  intro: string;
}

/** Something to pick inside an exhibit: an organ, a dream, an animal, a memory… */
export interface ExhibitItem {
  id: string;
  name: string;
  subtitle?: string;
  text: string;
  /** Short facts (bullet list). */
  facts?: string[];
  /** A sentence "said" by the item (e.g. Animalink's translation), shown in quotes. */
  quote?: string;
  /** One text per step of the exhibit's `steps`, for this item (MemoTaste…). */
  stages?: string[];
  /** Before / after comparison (e.g. incomplete recipe vs reconstructed recipe). */
  compare?: { beforeTitle: string; before: string[]; afterTitle: string; after: string[] };
  /** A longer personal story, on demand. */
  story?: string;
}

export interface ExhibitImage {
  /** Path under client/public/, e.g. "assets/garden/portrait-ines.svg". */
  src: string;
  /** Text alternative (accessibility): what the picture shows. */
  alt: string;
  /** Credit / caption shown under the picture (author, licence, "illustration"). */
  caption?: string;
}

export interface ExhibitDocument {
  title: string;
  /** Date, author, reference… */
  meta?: string;
  paragraphs: string[];
  signature?: string;
}

/**
 * One object (or set of objects) on display. Every field but id/zone/name/label is optional:
 * the panel shows what is there. Texts are drafts written by Claude for the narrative team
 * (`draft: true` shows a "texte provisoire" tag).
 */
export interface ExhibitContent {
  id: string;
  /** Zone id (zones[]). The room comes from the zone. */
  zone: string;
  name: string;
  /** Museum label (cartel): 2 to 4 short sentences, shown when the visitor walks up. */
  label: string;
  /** More, on demand ("En savoir plus"). */
  details?: string[];
  /** Things to pick (organs, dreams…), with the prompt shown above them. */
  items?: ExhibitItem[];
  itemsLabel?: string;
  /** A sequence to go through step by step (a simulation, a process). */
  steps?: { title: string; text: string }[];
  stepsLabel?: string;
  /** A document to read (notebook, medical file, charter…). */
  document?: ExhibitDocument;
  /** Button that plays the object's animation in the room (3D view): its label. */
  action?: string;
  /** Visual sequence drawn in the panel (client/src/exhibits/visuals.ts key). */
  visual?: string;
  /** Activity started from this exhibit's panel (activities.json id). */
  activity?: string;
  /** A picture shown at the top of the panel (and on the object in 3D when it has a screen). */
  image?: ExhibitImage;
  /** For the future game modes: what the visitor learns here (missions can point at it). */
  objectives?: string[];
  draft?: boolean;
}

/**
 * A room activity (Lot 4, D5), played alone or side by side, never scored on a server:
 *  - quiz: questions with one right answer each, explained (dodo hunt, hybrids, expedition data);
 *  - dilemma: choices without a right answer, each with its consequences (protection dilemma).
 * `clues`: exhibits to examine first; their text is shown once the exhibit has been opened.
 */
export interface ShareTexts {
  title: string;
  intro: string;
  download: string;
  publish: string;
  publishing: string;
  done: string;
  /** Accepted, Instagram still processing it. */
  donePending: string;
  doneDraft: string;
  doneTest: string;
  openPost: string;
  failed: string;
  cooldown: string;
  limit: string;
  disabled: string;
  notice: string;
  /** Line drawn in the band under the picture. */
  band: string;
  /** Caption templates ({place}, {exhibit}); the SERVER writes the caption, never the visitor. */
  captionPlace: string;
  captionExhibit: string;
  captionEnd: string;
  hashtags: string;
}

export interface ActivityOption {
  text: string;
  correct?: boolean;
  /** Shown after choosing: why it is right / wrong, or (dilemma) what follows from this choice. */
  feedback: string;
}
export interface ActivityQuestion {
  prompt: string;
  /** Data shown with the question (sonar readings, a specimen's description…). */
  data?: string[];
  options: ActivityOption[];
}
export interface ActivityContent {
  id: string;
  zone: string;
  title: string;
  /** What the visitor will do, 1–3 sentences. */
  intro: string;
  kind: 'quiz' | 'dilemma';
  clues?: { exhibit: string; title: string; text: string }[];
  questions: ActivityQuestion[];
  /** Shown at the end. */
  conclusion: string;
  /** Exhibit whose 3D model reacts when the activity is completed (event "action"). */
  reveal?: string;
  draft?: boolean;
}

export interface Content {
  museum: MuseumContent;
  rooms: RoomContent[];
  timeline: TimelineEvent[];
  zones: ZoneContent[];
  exhibits: ExhibitContent[];
  activities: ActivityContent[];
}

export const CONTENT: Content = {
  museum: museumJson as MuseumContent,
  rooms: (roomsJson as { rooms: RoomContent[] }).rooms,
  timeline: (timelineJson as { events: TimelineEvent[] }).events,
  zones: (exhibitsJson as { zones: ZoneContent[] }).zones,
  exhibits: (exhibitsJson as { exhibits: ExhibitContent[] }).exhibits,
  activities: (activitiesJson as { activities: ActivityContent[] }).activities,
};

export function activityContent(id: string | undefined): ActivityContent | undefined {
  return id ? CONTENT.activities.find((a) => a.id === id) : undefined;
}

export function zoneContent(id: string | undefined): ZoneContent | undefined {
  return id ? CONTENT.zones.find((z) => z.id === id) : undefined;
}

export function exhibitContent(id: string | undefined): ExhibitContent | undefined {
  return id ? CONTENT.exhibits.find((e) => e.id === id) : undefined;
}

export function exhibitsOfZone(zoneId: string): ExhibitContent[] {
  return CONTENT.exhibits.filter((e) => e.zone === zoneId);
}

export function zonesOfRoom(roomId: string): ZoneContent[] {
  return CONTENT.zones.filter((z) => z.room === roomId);
}

/** Number of sentences in a text (., !, ? or … followed by a space or the end). */
export function sentenceCount(text: string): number {
  return (text.trim().match(/[.!?…](?=[\s»]|$)/g) ?? []).length || 1;
}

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
  if (!filled(m?.fresco?.title) || !filled(m?.fresco?.body)) errors.push('museum.json : « fresco » doit avoir title et body');
  if (!filled(m?.outdated?.title) || !filled(m?.outdated?.body) || !filled(m?.outdated?.button))
    errors.push('museum.json : « outdated » doit avoir title, body et button');
  for (const k of ['title', 'intro', 'download', 'publish', 'publishing', 'done', 'donePending', 'doneDraft', 'doneTest', 'openPost', 'failed', 'cooldown', 'limit', 'disabled', 'notice', 'band', 'captionPlace', 'captionExhibit', 'captionEnd', 'hashtags'] as const)
    if (!filled(m?.share?.[k])) errors.push(`museum.json : « share.${k} » est vide ou manquant`);
  if (m?.share && (!m.share.captionPlace.includes('{place}') || !m.share.captionExhibit.includes('{exhibit}')))
    errors.push('museum.json : share.captionPlace doit contenir {place} et share.captionExhibit {exhibit}');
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

  // ---- zones and exhibits (exhibits.json)
  const zoneIds = new Set<string>();
  (c.zones ?? []).forEach((z, i) => {
    const where = `exhibits.json : zones[${i}] (${z?.id ?? '?'})`;
    if (!filled(z?.id)) errors.push(`${where} : id vide`);
    else if (zoneIds.has(z.id)) errors.push(`${where} : id en double`);
    else zoneIds.add(z.id);
    if (!ids.has(z?.room)) errors.push(`${where} : salle inconnue « ${z?.room} »`);
    for (const k of ['title', 'subtitle', 'intro'] as const) if (!filled(z?.[k])) errors.push(`${where} : « ${k} » est vide`);
  });
  const exIds = new Set<string>();
  (c.exhibits ?? []).forEach((e, i) => {
    const where = `exhibits.json : exhibits[${i}] (${e?.id ?? '?'})`;
    if (!filled(e?.id)) errors.push(`${where} : id vide`);
    else if (exIds.has(e.id)) errors.push(`${where} : id en double`);
    else exIds.add(e.id);
    if (!zoneIds.has(e?.zone)) errors.push(`${where} : zone inconnue « ${e?.zone} »`);
    if (!filled(e?.name)) errors.push(`${where} : « name » est vide`);
    if (!filled(e?.label)) errors.push(`${where} : « label » (cartel) est vide`);
    else if (sentenceCount(e.label) > 4) errors.push(`${where} : le cartel dépasse 4 phrases (${sentenceCount(e.label)})`);
    const itemIds = new Set<string>();
    (e?.items ?? []).forEach((it, j) => {
      if (!filled(it?.id) || !filled(it?.name) || !filled(it?.text)) errors.push(`${where} : items[${j}] doit avoir id, name et text`);
      else if (itemIds.has(it.id)) errors.push(`${where} : item en double « ${it.id} »`);
      else itemIds.add(it.id);
      if (it?.stages && e.steps && it.stages.length !== e.steps.length)
        errors.push(`${where} : items[${j}].stages doit avoir autant d'entrées que steps (${e.steps.length})`);
    });
    (e?.steps ?? []).forEach((st, j) => {
      if (!filled(st?.title) || !filled(st?.text)) errors.push(`${where} : steps[${j}] doit avoir title et text`);
    });
    if (e?.image && (!/^assets\/[\w/.-]+\.(svg|png|jpe?g|webp)$/.test(String(e.image.src)) || !filled(e.image.alt)))
      errors.push(`${where} : image doit avoir src (assets/….svg|png|jpg|webp) et alt`);
    if (e?.document && (!filled(e.document.title) || !Array.isArray(e.document.paragraphs) || e.document.paragraphs.length === 0))
      errors.push(`${where} : document doit avoir title et paragraphs`);
    if (e?.activity && !c.activities.some((a) => a.id === e.activity)) errors.push(`${where} : activité inconnue « ${e.activity} »`);
  });
  (c.activities ?? []).forEach((a, i) => {
    const where = `activities.json : « ${a?.id ?? i} »`;
    if (!filled(a?.id) || !filled(a?.title) || !filled(a?.intro) || !filled(a?.conclusion)) errors.push(`${where} : id, title, intro et conclusion sont obligatoires`);
    if (!c.zones.some((z) => z.id === a?.zone)) errors.push(`${where} : zone inconnue « ${a?.zone} »`);
    if (a?.kind !== 'quiz' && a?.kind !== 'dilemma') errors.push(`${where} : kind doit être quiz ou dilemma`);
    if (!Array.isArray(a?.questions) || a.questions.length === 0) errors.push(`${where} : au moins une question`);
    (a?.questions ?? []).forEach((q, j) => {
      if (!filled(q?.prompt) || !Array.isArray(q?.options) || q.options.length < 2) errors.push(`${where} : questions[${j}] doit avoir prompt et au moins 2 options`);
      const right = (q?.options ?? []).filter((o) => o?.correct).length;
      if (a?.kind === 'quiz' && right !== 1) errors.push(`${where} : questions[${j}] doit avoir exactement une bonne réponse (correct: true)`);
      if (a?.kind === 'dilemma' && right !== 0) errors.push(`${where} : questions[${j}] : un dilemme n'a pas de bonne réponse`);
      (q?.options ?? []).forEach((o, k) => {
        if (!filled(o?.text) || !filled(o?.feedback)) errors.push(`${where} : questions[${j}].options[${k}] doit avoir text et feedback`);
      });
    });
    (a?.clues ?? []).forEach((cl, j) => {
      if (!c.exhibits.some((e) => e.id === cl?.exhibit)) errors.push(`${where} : clues[${j}] renvoie à une exposition inconnue « ${cl?.exhibit} »`);
    });
    if (a?.reveal && !c.exhibits.some((e) => e.id === a.reveal)) errors.push(`${where} : reveal renvoie à une exposition inconnue`);
    if (!c.exhibits.some((e) => e.activity === a?.id)) errors.push(`${where} : aucune exposition ne lance cette activité (champ activity)`);
  });
  return errors;
}

/**
 * Cross-checks the map against the content: every exhibit prop points at a known exhibit
 * (and item), every zone area at a known zone, and every exhibit is placed at least once.
 */
export function validateMapLinks(map: TiledMap, c: Content = CONTENT): string[] {
  const errors: string[] = [];
  const placed = new Set<string>();
  for (const p of getPlacedProps(map)) {
    const exId = p.props.exhibit;
    const zoneId = p.props.zone;
    if (p.interact === 'exhibit' && exId === undefined) errors.push(`carte : l'objet « ${p.id} » (${p.prop}) n'a pas de propriété exhibit`);
    if (exId !== undefined) {
      const ex = c.exhibits.find((e) => e.id === exId);
      if (!ex) errors.push(`carte : l'objet « ${p.id} » renvoie à une exposition inconnue « ${exId} »`);
      else {
        placed.add(ex.id);
        const item = p.props.item;
        if (item !== undefined && !ex.items?.some((it) => it.id === item))
          errors.push(`carte : l'objet « ${p.id} » renvoie à un élément inconnu « ${item} » de « ${exId} »`);
      }
    }
    if (zoneId !== undefined && !c.zones.some((z) => z.id === zoneId))
      errors.push(`carte : l'objet « ${p.id} » renvoie à une zone inconnue « ${zoneId} »`);
  }
  for (const r of getRooms(map))
    if (r.zone && !c.zones.some((z) => z.id === r.zone) && r.zone !== 'gallery')
      errors.push(`carte : la zone « ${r.title} » renvoie à une zone inconnue « ${r.zone} »`);
  for (const e of c.exhibits) if (!placed.has(e.id)) errors.push(`carte : l'exposition « ${e.id} » n'est placée nulle part`);
  return errors;
}
