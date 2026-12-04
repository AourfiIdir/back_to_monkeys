/**
 * Zernio social API (https://docs.zernio.com): publishes the museum's photos on Instagram.
 *
 * Flow: POST /media/presign → PUT the JPEG to the signed URL → POST /posts with the public
 * URL, for the Instagram account set in .env. The API key comes ONLY from the server
 * environment (.env, never committed) and is never sent to the client.
 *
 * .env:
 *   ZERNIO_API_KEY=sk_…                    (required to enable sharing)
 *   ZERNIO_INSTAGRAM_ACCOUNT_ID=…          (Zernio account _id; else looked up by username)
 *   ZERNIO_INSTAGRAM_USERNAME=…            (e.g. back.to.menkeys2046)
 */
import { randomUUID } from 'node:crypto';
import { log } from '../logger';

const BASE = 'https://zernio.com/api/v1';
const TIMEOUT_MS = 90_000;
/** After publishNow, check the post up to POLL_TRIES × POLL_MS for its Instagram link. */
const POLL_TRIES = 8;
const POLL_MS = 3000;

// read lazily: .env is loaded by index.ts after the imports are evaluated
const apiKey = () => process.env.ZERNIO_API_KEY ?? '';
const username = () => (process.env.ZERNIO_INSTAGRAM_USERNAME ?? '').replace(/^@/, '');

export function isZernioConfigured(): boolean {
  return apiKey().length > 0 && (Boolean(process.env.ZERNIO_INSTAGRAM_ACCOUNT_ID) || username().length > 0);
}

export function instagramHandle(): string | undefined {
  return username() ? `@${username()}` : undefined;
}

class ZernioError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly body?: unknown,
  ) {
    super(message);
  }
}

async function api<T>(path: string, init: RequestInit = {}): Promise<{ status: number; data: T }> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey()}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await res.json().catch(() => ({}))) as T;
  if (res.status >= 400) throw new ZernioError(`zernio ${init.method ?? 'GET'} ${path} -> ${res.status}`, res.status, data);
  return { status: res.status, data };
}

let accountId: string | null = null;

/** The Instagram account to post to: from .env, else found by username (cached). */
async function instagramAccount(): Promise<string> {
  if (accountId) return accountId;
  const fromEnv = process.env.ZERNIO_INSTAGRAM_ACCOUNT_ID;
  if (fromEnv) return (accountId = fromEnv);
  const { data } = await api<{ accounts?: { _id: string; platform: string; username?: string; isActive?: boolean }[] }>(
    '/accounts?platform=instagram',
  );
  const acc = (data.accounts ?? []).find((a) => a.platform === 'instagram' && a.username?.toLowerCase() === username().toLowerCase());
  if (!acc) throw new ZernioError(`instagram account @${username()} is not connected to this Zernio key`);
  log.info('zernio instagram account', { username: acc.username, id: acc._id, active: acc.isActive });
  return (accountId = acc._id);
}

export interface PublishResult {
  postId: string;
  status: string;
  url?: string;
}

/**
 * Uploads a JPEG and posts it on Instagram. mode "publish" posts right away (publishNow);
 * "draft" saves it in Zernio for the team to publish. `dryRun` stops after the upload.
 */
export async function publishImage(
  jpeg: Buffer,
  caption: string,
  opts: { mode: 'publish' | 'draft'; altText?: string; dryRun?: boolean; ref?: string },
): Promise<PublishResult> {
  if (!isZernioConfigured()) throw new ZernioError('zernio is not configured');
  const t0 = Date.now();
  const account = await instagramAccount();
  const filename = `musee2046-${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`;
  const { data: presign } = await api<{ uploadUrl?: string; publicUrl?: string }>('/media/presign', {
    method: 'POST',
    body: JSON.stringify({ filename, contentType: 'image/jpeg', size: jpeg.length }),
  });
  if (!presign.uploadUrl || !presign.publicUrl) throw new ZernioError('zernio presign: no upload URL', undefined, presign);
  const put = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/jpeg' },
    body: new Uint8Array(jpeg),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!put.ok) throw new ZernioError(`zernio upload -> ${put.status}`, put.status);
  log.info('zernio media uploaded', { ref: opts.ref, bytes: jpeg.length, url: presign.publicUrl, ms: Date.now() - t0 });
  if (opts.dryRun) return { postId: 'dry-run', status: 'uploaded', url: presign.publicUrl };

  const body = {
    content: caption,
    mediaItems: [{ type: 'image', url: presign.publicUrl, ...(opts.altText ? { altText: opts.altText } : {}) }],
    platforms: [{ platform: 'instagram', accountId: account }],
    ...(opts.mode === 'publish' ? { publishNow: true } : { isDraft: true }),
  };
  type Post = { _id?: string; status?: string; platforms?: { platform?: string; status?: string; platformPostUrl?: string; errorMessage?: string }[] };
  const { status, data } = await api<{ post?: Post; message?: string }>('/posts', {
    method: 'POST',
    headers: { 'Idempotency-Key': randomUUID() },
    body: JSON.stringify(body),
  });
  const post = data.post ?? {};
  const target = post.platforms?.find((p) => p.platform === 'instagram') ?? post.platforms?.[0];
  const result: PublishResult = { postId: post._id ?? '?', status: post.status ?? target?.status ?? 'unknown', url: target?.platformPostUrl };
  // 207 = created, but publishing failed (partly or fully)
  if (status === 207 || post.status === 'failed' || target?.status === 'failed')
    throw new ZernioError(`zernio publish failed: ${target?.errorMessage ?? post.status ?? status}`, status, data);
  log.info('zernio post created', { ref: opts.ref, mode: opts.mode, ...result, ms: Date.now() - t0 });
  // Instagram publishes asynchronously: wait a little for the post's link (status "published").
  if (opts.mode === 'publish' && post._id && !result.url) {
    for (let i = 0; i < POLL_TRIES && !result.url; i++) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      try {
        const { data: d } = await api<{ post?: Post }>(`/posts/${encodeURIComponent(post._id)}`);
        const p = d.post ?? (d as Post);
        const tg = p.platforms?.find((x) => x.platform === 'instagram') ?? p.platforms?.[0];
        if (p.status === 'failed' || tg?.status === 'failed')
          throw new ZernioError(`zernio publish failed: ${tg?.errorMessage ?? 'failed'}`, undefined, d);
        result.status = tg?.status ?? p.status ?? result.status;
        result.url = tg?.platformPostUrl;
      } catch (e) {
        if (e instanceof ZernioError && /publish failed/.test(e.message)) throw e;
        log.warn('zernio post status check failed', { ref: opts.ref, postId: post._id, error: describeError(e) });
        break;
      }
    }
    log.info('zernio post status', { ref: opts.ref, postId: result.postId, status: result.status, url: result.url, ms: Date.now() - t0 });
  }
  return result;
}

/** Announce an exhibit on social networks (used by the social agent through publishImage). */
export async function announceExhibit(exhibitId: string, jpeg: Buffer, caption: string): Promise<PublishResult> {
  return publishImage(jpeg, caption, { mode: 'publish', ref: `exhibit:${exhibitId}` });
}

/** Engagement (likes, shares…) for an exhibit's post. Not implemented yet: always 0. */
export async function getEngagement(exhibitId: string): Promise<number> {
  log.debug('zernio.getEngagement (not implemented yet)', { exhibitId });
  return 0;
}

/** Error details safe to log (never the key). */
export function describeError(e: unknown): Record<string, unknown> {
  if (e instanceof ZernioError) return { message: e.message, status: e.status, body: e.body };
  if (e instanceof Error) return { message: e.message, name: e.name };
  return { message: String(e) };
}
