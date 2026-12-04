/**
 * Anonymous visitors (no account): a random token, issued by the server, kept by the
 * browser (localStorage) and sent back on every join. Lets the museum recognise a
 * returning visitor; later it will carry XP, badges and group membership.
 *
 * Storage: one JSON file (DATA_DIR/visitors.json, default server/data/), written
 * atomically a few seconds after a change. Good enough for an event-sized audience;
 * a hosted demo on an ephemeral disk forgets visitors when it restarts.
 */
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sanitizeToken, type VisitorInfo } from '@museum/shared';
import { log } from './logger';

interface VisitorRecord {
  id: string;
  token: string;
  nickname: string;
  firstSeen: string;
  lastSeen: string;
  visits: number;
}

/** Oldest visitors are forgotten beyond this (protects the disk from join spam). */
const MAX_VISITORS = 20_000;
const SAVE_DELAY_MS = 3_000;

export class VisitorStore {
  /** Insertion order = least recently seen first (records are re-inserted when seen). */
  private readonly byToken = new Map<string, VisitorRecord>();
  private readonly file: string;
  private saveTimer: NodeJS.Timeout | null = null;

  constructor(dir: string) {
    this.file = join(dir, 'visitors.json');
    try {
      mkdirSync(dir, { recursive: true });
      const data = JSON.parse(readFileSync(this.file, 'utf8')) as { visitors?: VisitorRecord[] };
      for (const v of data.visitors ?? []) if (sanitizeToken(v.token)) this.byToken.set(v.token, v);
      log.info('visitors loaded', { file: this.file, count: this.byToken.size });
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') log.info('no visitors file yet', { file: this.file });
      else log.error('visitors file unreadable, starting empty', { file: this.file, err });
    }
  }

  get size(): number {
    return this.byToken.size;
  }

  /** A known visitor by token (no side effect), e.g. for the photo-sharing endpoint. */
  find(token: string): { id: string } | undefined {
    const rec = this.byToken.get(token);
    return rec ? { id: rec.id } : undefined;
  }

  /** Recognise (valid known token) or register a visitor. Unknown tokens get a fresh one. */
  identify(rawToken: unknown, nickname: string): VisitorInfo {
    const token = sanitizeToken(rawToken);
    const now = new Date().toISOString();
    let rec = token ? this.byToken.get(token) : undefined;
    const returning = rec !== undefined;
    if (rec) {
      this.byToken.delete(rec.token);
    } else {
      rec = { id: `v-${randomBytes(5).toString('hex')}`, token: randomBytes(18).toString('base64url'), nickname, firstSeen: now, lastSeen: now, visits: 0 };
      while (this.byToken.size >= MAX_VISITORS) {
        const oldest = this.byToken.keys().next().value as string;
        this.byToken.delete(oldest);
      }
    }
    rec.visits += 1;
    rec.lastSeen = now;
    rec.nickname = nickname;
    this.byToken.set(rec.token, rec);
    this.scheduleSave();
    return { id: rec.id, token: rec.token, returning, visits: rec.visits };
  }

  private scheduleSave(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveNow();
    }, SAVE_DELAY_MS);
    this.saveTimer.unref();
  }

  /** Synchronous write (also called on shutdown). */
  saveNow(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    try {
      const tmp = `${this.file}.tmp`;
      writeFileSync(tmp, JSON.stringify({ version: 1, visitors: [...this.byToken.values()] }));
      renameSync(tmp, this.file);
    } catch (err) {
      log.error('visitors save failed', { file: this.file, count: this.byToken.size, err });
    }
  }
}
