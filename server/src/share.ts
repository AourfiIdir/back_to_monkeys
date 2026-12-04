/**
 * Photo souvenir: HTTP endpoints for the screenshot button (and the social agent).
 *
 *   GET  /api/share/status                → ShareStatus
 *   POST /api/share?room=&zone=&exhibit=  body = JPEG (image/jpeg), header x-visitor-token
 *
 * Safeguards (the account is public): a known visitor token, a real JPEG of the expected size,
 * one share per visitor every SHARE_COOLDOWN_S (default 120 s), at least SHARE_GAP_S (default
 * 20 s) between any two posts, at most SHARE_DAILY_CAP (default 30) per 24 h, and a caption
 * written here from content ids (never by the visitor). Every attempt is logged and kept in
 * DATA_DIR/shares.json. SHARE_MODE=draft saves posts as Zernio drafts for the team to publish.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import {
  SHARE_HEIGHT,
  SHARE_MAX_BYTES,
  SHARE_PATH,
  SHARE_STATUS_PATH,
  SHARE_WIDTH,
  cleanPlace,
  placeTitle,
  sanitizeToken,
  shareCaption,
  type ShareResult,
  type ShareStatus,
} from '@museum/shared';
import { describeError, instagramHandle, isZernioConfigured, publishImage } from './integrations/zernio';
import { log } from './logger';
import type { VisitorStore } from './visitors';

interface ShareRecord {
  at: number;
  visitor: string;
  ip: string;
  place: string;
  status: string;
  postId?: string;
  url?: string;
  error?: string;
}

const num = (v: string | undefined, d: number) => (v && Number.isFinite(Number(v)) ? Number(v) : d);

/** Width and height of a JPEG (first SOF marker), or null. */
export function jpegSize(b: Buffer): { w: number; h: number } | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    const len = b.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}

export class ShareService {
  private readonly file: string;
  private records: ShareRecord[] = [];
  private lastByVisitor = new Map<string, number>();
  private busy = false;

  constructor(
    dataDir: string,
    private readonly visitors: VisitorStore,
  ) {
    this.file = join(dataDir, 'shares.json');
    try {
      mkdirSync(dataDir, { recursive: true });
      this.records = (JSON.parse(readFileSync(this.file, 'utf8')) as { shares?: ShareRecord[] }).shares ?? [];
    } catch {
      this.records = [];
    }
    log.info('photo sharing', { ...this.status(), cooldownS: this.cooldown, dailyCap: this.cap });
  }

  private get mode(): 'publish' | 'draft' {
    return process.env.SHARE_MODE === 'draft' ? 'draft' : 'publish';
  }
  private get cooldown(): number {
    return num(process.env.SHARE_COOLDOWN_S, 120);
  }
  private get gap(): number {
    return num(process.env.SHARE_GAP_S, 20);
  }
  private get cap(): number {
    return num(process.env.SHARE_DAILY_CAP, 30);
  }

  status(): ShareStatus {
    return { enabled: isZernioConfigured() && process.env.SHARE_DISABLED !== '1', mode: this.mode, account: instagramHandle() };
  }

  /** Handles the share routes; returns false for any other URL. */
  handle(req: IncomingMessage, res: ServerResponse): boolean {
    const url = new URL(req.url ?? '/', 'http://local');
    if (url.pathname === SHARE_STATUS_PATH && req.method === 'GET') {
      this.json(res, 200, this.status());
      return true;
    }
    if (url.pathname !== SHARE_PATH) return false;
    if (req.method !== 'POST') {
      this.json(res, 405, { ok: false, error: 'invalid' });
      return true;
    }
    void this.post(req, res, url).catch((e) => {
      log.error('share: unexpected error', { error: describeError(e) });
      if (!res.headersSent) this.json(res, 500, { ok: false, error: 'failed' });
    });
    return true;
  }

  private json(res: ServerResponse, code: number, body: ShareStatus | ShareResult): void {
    res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
  }

  private async readBody(req: IncomingMessage): Promise<Buffer | null> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const c of req) {
      size += (c as Buffer).length;
      if (size > SHARE_MAX_BYTES) return null;
      chunks.push(c as Buffer);
    }
    return Buffer.concat(chunks);
  }

  private save(): void {
    // keep the last 2 000 attempts
    this.records = this.records.slice(-2000);
    try {
      const tmp = `${this.file}.tmp`;
      writeFileSync(tmp, JSON.stringify({ shares: this.records }, null, 1));
      renameSync(tmp, this.file);
    } catch (e) {
      log.error('share: cannot save the log', { file: this.file, error: describeError(e) });
    }
  }

  private async post(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '?').split(',')[0].trim();
    const st = this.status();
    if (!st.enabled) return this.json(res, 503, { ok: false, error: 'disabled' });

    const token = sanitizeToken(req.headers['x-visitor-token']);
    const visitor = token ? this.visitors.find(token) : undefined;
    if (!visitor) {
      log.warn('share: refused, unknown visitor', { ip });
      return this.json(res, 403, { ok: false, error: 'invalid' });
    }
    const now = Date.now();
    const last = this.lastByVisitor.get(visitor.id) ?? 0;
    if (now - last < this.cooldown * 1000)
      return this.json(res, 429, { ok: false, error: 'cooldown', retryIn: Math.ceil((last + this.cooldown * 1000 - now) / 1000) });
    const lastAny = this.records.filter((r) => r.status !== 'refused' && !r.error).at(-1)?.at ?? 0;
    if (this.busy || now - lastAny < this.gap * 1000) return this.json(res, 429, { ok: false, error: 'cooldown', retryIn: this.gap });
    const today = this.records.filter((r) => now - r.at < 24 * 3600 * 1000 && !r.error).length;
    if (today >= this.cap) {
      log.warn('share: daily cap reached', { cap: this.cap, visitor: visitor.id });
      return this.json(res, 429, { ok: false, error: 'limit' });
    }

    if (!String(req.headers['content-type'] ?? '').startsWith('image/jpeg')) return this.json(res, 415, { ok: false, error: 'invalid' });
    const body = await this.readBody(req);
    const size = body ? jpegSize(body) : null;
    if (!body || !size || size.w !== SHARE_WIDTH || size.h !== SHARE_HEIGHT) {
      log.warn('share: refused, bad image', { visitor: visitor.id, ip, bytes: body?.length ?? 'too big', size });
      return this.json(res, 400, { ok: false, error: 'invalid' });
    }

    const place = cleanPlace({ room: url.searchParams.get('room') ?? undefined, zone: url.searchParams.get('zone') ?? undefined, exhibit: url.searchParams.get('exhibit') ?? undefined });
    const where = placeTitle(place);
    const caption = shareCaption(place);
    const rec: ShareRecord = { at: now, visitor: visitor.id, ip, place: [place.room, place.zone, place.exhibit].filter(Boolean).join('/'), status: 'sending' };
    this.lastByVisitor.set(visitor.id, now);
    this.busy = true;
    log.info('share: publishing', { visitor: visitor.id, ip, place: rec.place, mode: this.mode, bytes: body.length });
    try {
      const test = process.env.SHARE_DRY_RUN === '1';
      const out = await publishImage(body, caption, { mode: this.mode, altText: `Vue du Musée 2046 : ${where}`, dryRun: test, ref: visitor.id });
      Object.assign(rec, { status: test ? 'test-uploaded' : out.status, postId: out.postId, url: out.url });
      this.json(res, 200, { ok: true, status: out.status, url: test ? undefined : out.url, mode: this.mode, test });
    } catch (e) {
      rec.status = 'failed';
      rec.error = String((e as Error)?.message ?? e);
      // a failed attempt does not use the visitor's turn
      this.lastByVisitor.delete(visitor.id);
      log.error('share: publish failed', { visitor: visitor.id, place: rec.place, error: describeError(e) });
      this.json(res, 502, { ok: false, error: 'failed' });
    } finally {
      this.busy = false;
      this.records.push(rec);
      this.save();
    }
  }
}
