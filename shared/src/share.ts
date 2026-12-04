/**
 * Photo souvenir: what the client sends and how the caption is written.
 * The SERVER writes the caption from content ids (room, zone, exhibit) checked against the
 * content: a visitor can never put their own text on the museum's social account.
 */
import { CONTENT, exhibitContent, roomContent, zoneContent } from './content';

/** HTTP endpoints served by the game server. */
export const SHARE_STATUS_PATH = '/api/share/status';
export const SHARE_PATH = '/api/share';
/** Picture sent by the client: JPEG, this size (landscape, inside Instagram's 1.91:1 limit). */
export const SHARE_WIDTH = 1600;
export const SHARE_HEIGHT = 1000;
export const SHARE_MAX_BYTES = 3 * 1024 * 1024;

export interface ShareStatus {
  enabled: boolean;
  /** publish = straight to Instagram; draft = saved in Zernio for the team to publish. */
  mode: 'publish' | 'draft';
  /** "@account" shown on the button. */
  account?: string;
}

export interface ShareResult {
  ok: boolean;
  /** cooldown | limit | disabled | invalid | failed */
  error?: string;
  /** Seconds before this visitor can share again (cooldown). */
  retryIn?: number;
  status?: string;
  /** Public URL of the post once published. */
  url?: string;
  mode?: 'publish' | 'draft';
  /** Server in test mode: uploaded, nothing published. */
  test?: boolean;
}

/** Where the photo was taken (ids only, all optional). */
export interface SharePlace {
  room?: string;
  zone?: string;
  exhibit?: string;
}

/** Keeps only ids that exist in the content. */
export function cleanPlace(p: SharePlace): SharePlace {
  const id = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : undefined);
  const room = id(p.room);
  const zone = id(p.zone);
  const exhibit = id(p.exhibit);
  return {
    room: room && roomContent(room) ? room : undefined,
    zone: zone && zoneContent(zone) ? zone : undefined,
    exhibit: exhibit && exhibitContent(exhibit) ? exhibit : undefined,
  };
}

/** Human name of the place: "Océan — Nature & Grandes Découvertes". */
export function placeTitle(p: SharePlace): string {
  const zone = zoneContent(p.zone);
  const room = roomContent(zone?.room ?? p.room ?? '');
  if (zone && room) return `${zone.title} — ${room.title}`;
  return room?.title ?? CONTENT.museum.name;
}

/** First sentences of a text, at most `max` characters. */
function short(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > 40 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/** The caption posted with the photo (Instagram: 2 200 characters max). */
export function shareCaption(place: SharePlace): string {
  const t = CONTENT.museum.share;
  const p = cleanPlace(place);
  const where = placeTitle(p);
  const ex = exhibitContent(p.exhibit);
  const lines = ex
    ? [t.captionExhibit.replace('{exhibit}', ex.name).replace('{place}', where), '', short(ex.label, 300)]
    : [t.captionPlace.replace('{place}', where)];
  lines.push('', t.captionEnd, '', t.hashtags);
  return lines.join('\n').slice(0, 2200);
}
