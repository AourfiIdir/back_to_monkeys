/**
 * Photo souvenir: the camera button (or C) captures the 3D/2D view (without the HUD and
 * without any nickname: name labels are HTML, not part of the canvas), adds the museum's band,
 * and shows it with two choices: download it, or publish it on the museum's Instagram account
 * through the game server (which checks, rate-limits and writes the caption itself).
 * All texts come from shared/content/museum.json (share).
 */
import {
  CONTENT,
  SHARE_HEIGHT,
  SHARE_PATH,
  SHARE_STATUS_PATH,
  SHARE_WIDTH,
  placeTitle,
  type SharePlace,
  type ShareResult,
  type ShareStatus,
} from '@museum/shared';
import { sfx } from '../audio/sfx';
import { serverUrl } from '../net/server';
import type { Hud } from '../ui/Hud';

const BAND = 100;

export interface ShareSource {
  /** The current view as an image (called right after a render). */
  capture(): Promise<CanvasImageSource & { width: number; height: number }>;
  /** Where the visitor is: room, zone, exhibit they stand at. */
  place(): SharePlace;
  /** Called before the panel opens (the view pauses movement). */
  onOpen(): void;
}

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** 1600×1000 JPEG: the view (cover-cropped to 16:9) and the museum's band underneath. */
async function compose(img: CanvasImageSource & { width: number; height: number }, place: SharePlace): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = SHARE_WIDTH;
  c.height = SHARE_HEIGHT;
  const x = c.getContext('2d')!;
  const W = SHARE_WIDTH;
  const H = SHARE_HEIGHT - BAND;
  const s = Math.max(W / img.width, H / img.height);
  const sw = W / s;
  const sh = H / s;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, W, H);
  // band
  x.fillStyle = '#142635';
  x.fillRect(0, H, W, BAND);
  x.fillStyle = '#c5a05b';
  x.fillRect(0, H, W, 4);
  x.textBaseline = 'middle';
  x.fillStyle = '#e8cf95';
  x.font = "700 40px Georgia, 'DejaVu Serif', serif";
  x.fillText(CONTENT.museum.name, 36, H + BAND / 2 + 2);
  const nameW = x.measureText(CONTENT.museum.name).width;
  x.fillStyle = '#e9dec8';
  x.font = "400 26px Verdana, 'DejaVu Sans', sans-serif";
  let where = placeTitle(place);
  const maxW = W - nameW - 36 * 3 - 520;
  while (x.measureText(where).width > maxW && where.length > 8) where = `${where.slice(0, -2)}…`;
  x.fillText(`· ${where}`, 36 + nameW + 18, H + BAND / 2 + 2);
  x.textAlign = 'right';
  x.font = "italic 400 28px Georgia, 'DejaVu Serif', serif";
  x.fillText(CONTENT.museum.share.band, W - 36, H + BAND / 2 + 2);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/jpeg', 0.9));
}

let open = false;

export async function openShare(hud: Hud, src: ShareSource): Promise<void> {
  if (open) return;
  open = true;
  try {
    const t = CONTENT.museum.share;
    const place = src.place();
    const shot = await src.capture();
    sfx('shutter');
    const blob = await compose(shot, place);
    const url = URL.createObjectURL(blob);
    src.onOpen();

    const panel = h('aside', 'exhibit share');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'share-title');
    panel.tabIndex = -1;
    const head = h('header', 'ex-head');
    const where = h('p', 'ex-where');
    where.append(h('span', 'ex-chip', placeTitle(place)));
    const title = h('h2', 'ex-title', t.title);
    title.id = 'share-title';
    head.append(where, title);
    const body = h('div', 'ex-body');
    const fig = h('figure', 'ex-image');
    const img = document.createElement('img');
    img.src = url;
    img.alt = `${t.title} : ${placeTitle(place)}`;
    fig.append(img);
    const status = h('p', 'share-status');
    status.setAttribute('aria-live', 'polite');
    body.append(fig, h('p', 'ex-label', t.intro), h('p', 'ex-note', t.notice), status);

    const foot = h('footer', 'ex-foot');
    const dl = h('a', 'ex-action share-download', t.download);
    dl.href = url;
    dl.download = `musee2046-${Date.now()}.jpg`;
    const pub = h('button', 'ex-action share-publish', t.publish);
    pub.type = 'button';
    pub.disabled = true;
    const close = h('button', 'ex-close', 'Fermer');
    close.type = 'button';
    close.append(h('kbd', undefined, 'Échap'));
    close.addEventListener('click', () => hud.closeModal());
    foot.append(dl, pub, close);
    panel.append(head, body, foot);

    hud.openModal(panel, {
      focus: pub,
      onClose: () => {
        open = false;
        // keep the picture alive a bit for a download in progress
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
    });

    // is Instagram sharing enabled on this server?
    let st: ShareStatus = { enabled: false, mode: 'publish' };
    try {
      st = (await (await fetch(serverUrl(SHARE_STATUS_PATH), { cache: 'no-store' })).json()) as ShareStatus;
    } catch {
      /* server without the endpoint: download only */
    }
    if (!st.enabled) {
      pub.hidden = true;
      status.textContent = t.disabled;
      dl.focus();
      return;
    }
    if (st.account) pub.textContent = `${t.publish} (${st.account})`;
    pub.disabled = false;
    pub.focus();

    pub.addEventListener('click', async () => {
      pub.disabled = true;
      status.className = 'share-status';
      status.textContent = t.publishing;
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(place)) if (v) q.set(k, v);
      let r: ShareResult = { ok: false, error: 'failed' };
      try {
        const res = await fetch(serverUrl(`${SHARE_PATH}?${q}`), {
          method: 'POST',
          headers: { 'content-type': 'image/jpeg', 'x-visitor-token': localStorage.getItem('musee.visitor') ?? '' },
          body: blob,
        });
        r = (await res.json()) as ShareResult;
      } catch {
        r = { ok: false, error: 'failed' };
      }
      if (r.ok) {
        sfx('success');
        status.className = 'share-status ok';
        status.textContent = r.test ? t.doneTest : r.mode === 'draft' ? t.doneDraft : r.status === 'published' ? t.done : t.donePending;
        if (r.url) {
          const a = h('a', 'share-link', t.openPost);
          a.href = r.url;
          a.target = '_blank';
          a.rel = 'noopener';
          status.append(' ', a);
        }
        pub.hidden = true;
        return;
      }
      sfx('error');
      status.className = 'share-status error';
      status.textContent = r.error === 'cooldown' ? t.cooldown : r.error === 'limit' ? t.limit : r.error === 'disabled' ? t.disabled : t.failed;
      pub.disabled = r.error === 'limit' || r.error === 'disabled';
      if (r.error === 'cooldown') window.setTimeout(() => (pub.disabled = false), (r.retryIn ?? 60) * 1000);
      else if (r.error === 'failed') pub.disabled = false;
    });
  } catch (e) {
    open = false;
    console.warn('[share] capture failed', e);
  }
}
