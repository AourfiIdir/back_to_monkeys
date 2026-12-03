/**
 * Zernio social API integration — STUB, no real calls yet.
 * Later: social engagement on an exhibit's post restores its memory level.
 * API key comes ONLY from the server environment (.env), never sent to the client.
 */
import { log } from '../logger';

const API_KEY = process.env.ZERNIO_API_KEY ?? '';

export function isZernioConfigured(): boolean {
  return API_KEY.length > 0;
}

/** Announce an exhibit on social networks. Returns a post id (stub: null). */
export async function announceExhibit(exhibitId: string, _text: string): Promise<string | null> {
  log.debug('zernio.announceExhibit (stub)', { exhibitId, configured: isZernioConfigured() });
  return null;
}

/** Engagement (likes, shares…) for an exhibit's post. Stub: always 0. */
export async function getEngagement(exhibitId: string): Promise<number> {
  log.debug('zernio.getEngagement (stub)', { exhibitId, configured: isZernioConfigured() });
  return 0;
}
