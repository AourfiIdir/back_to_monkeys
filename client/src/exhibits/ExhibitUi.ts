/**
 * The museum's exhibit interface, shared by the 3D view and the 2D light mode:
 *  - the exhibit panel: a side panel (the room stays visible) with the label, items to pick,
 *    a step-by-step simulation, a document, an animated visual and "En savoir plus";
 *  - the zone panel (at a lab's door): the zone's main text and what there is to see;
 *  - the room plan (P, or the lectern at the entrance): where you are, the zones, and buttons
 *    to go to a zone, back to the room's entrance or back to the hall (server-side warp).
 * Texts come from shared/content/exhibits.json and are inserted as text, never as HTML.
 */
import {
  activityContent,
  exhibitContent,
  exhibitsOfZone,
  roomContent,
  zoneContent,
  zonesOfRoom,
  areaAt,
  type ExhibitContent,
  type ExhibitItem,
  type RoomArea,
} from '@museum/shared';
import type { Soundscape } from '../audio/soundscape';
import { settings } from '../settings';
import type { Hud } from '../ui/Hud';
import { isDiscovered, markDiscovered, zoneProgress } from './discovery';
import { emitExhibitEvent } from './events';
import { VISUALS } from './visuals';
import { activityStatus, openActivity } from '../activities/ActivityUi';

export interface ExhibitUiOptions {
  /** Ask the server to move the player to a waypoint. */
  warp(waypoint: string): void;
  /** Local player position (world px). */
  here(): { x: number; y: number };
  sound: Soundscape;
  /** Called before a panel opens (the view pauses movement). */
  onOpen(): void;
}

const ROOM_COLORS: Record<string, string> = {
  bioprint: '#6fc3e0',
  dreamvision: '#6b6fd6',
  animalink: '#8fbf7a',
  memotaste: '#e0a060',
  gallery: '#cfdcdc',
  forest: '#4d9a4f',
  station: '#c9a46a',
  ocean: '#2f7fa8',
  heritage: '#9b84cf',
};

/** Tiny DOM helper: element with class and text (never HTML). */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(label: string, cls: string, onClick: () => void): HTMLButtonElement {
  const b = h('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

export class ExhibitUi {
  private stopVisual: (() => void) | null = null;
  private autoplay = 0;

  constructor(
    private hud: Hud,
    private rooms: RoomArea[],
    private o: ExhibitUiOptions,
  ) {}

  // ================================================================ exhibit panel
  openExhibit(id: string, itemId?: string): void {
    const ex = exhibitContent(id);
    if (!ex) return;
    this.o.onOpen();
    const firstTime = markDiscovered(ex.id);
    const zone = zoneContent(ex.zone);
    const room = zone ? roomContent(zone.room) : undefined;

    const panel = h('aside', 'exhibit');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'exhibit-title');
    panel.tabIndex = -1;
    panel.style.setProperty('--zone', ROOM_COLORS[ex.zone] ?? '#3fae98');

    // ---- header
    const head = h('header', 'ex-head');
    const where = h('p', 'ex-where');
    where.append(h('span', 'ex-chip', zone?.title ?? ''), document.createTextNode(` ${room?.title ?? ''}`));
    const title = h('h2', 'ex-title', ex.name);
    title.id = 'exhibit-title';
    const status = h('p', 'ex-status');
    const prog = zone ? zoneProgress(zone.id) : { found: 0, total: 0 };
    status.append(
      h('span', 'ex-found', firstTime ? '✦ Nouvelle découverte' : '✓ Déjà découvert'),
      h('span', 'ex-count', ` · ${prog.found}/${prog.total} objets découverts dans cette zone`),
    );
    if (ex.draft) status.append(h('span', 'ex-draft', 'texte provisoire'));
    head.append(where, title, status);

    // ---- body
    const body = h('div', 'ex-body');
    if (ex.image) {
      const fig = h('figure', 'ex-image');
      const img = document.createElement('img');
      img.src = ex.image.src;
      img.alt = ex.image.alt;
      img.decoding = 'async';
      fig.append(img);
      if (ex.image.caption) fig.append(h('figcaption', undefined, ex.image.caption));
      body.append(fig);
    }
    body.append(h('p', 'ex-label', ex.label));

    // activity started from this exhibit
    const act = activityContent(ex.activity);
    if (act) {
      const card = h('div', 'ex-activity');
      card.append(h('p', 'ex-activity-kicker', 'Activité'), h('h3', undefined, act.title), h('p', undefined, act.intro), h('p', 'ex-activity-status', activityStatus(act)));
      card.append(button("Commencer l'activité", 'ex-action ex-activity-go', () => openActivity(this.hud, act.id, { sound: this.o.sound, onOpen: this.o.onOpen })));
      body.append(card);
    }

    let item: ExhibitItem | undefined = ex.items?.find((it) => it.id === itemId) ?? ex.items?.[0];
    let step = 0;
    const visual = ex.visual ? VISUALS[ex.visual] : undefined;

    // item picker
    const itemBox = h('div', 'ex-item');
    const renderItem = () => {
      itemBox.replaceChildren();
      if (!item) return;
      itemBox.append(h('h3', 'ex-item-name', item.name));
      if (item.subtitle) itemBox.append(h('p', 'ex-item-sub', item.subtitle));
      itemBox.append(h('p', 'ex-item-text', item.text));
      if (item.facts?.length) {
        const ul = h('ul', 'ex-facts');
        item.facts.forEach((f) => ul.append(h('li', undefined, f)));
        itemBox.append(ul);
      }
      if (item.quote && !ex.action) itemBox.append(h('blockquote', 'ex-quote', `« ${item.quote} »`));
      if (item.compare) {
        const grid = h('div', 'ex-compare');
        const col = (t: string, lines: string[], cls: string) => {
          const c = h('div', `ex-compare-col ${cls}`);
          c.append(h('h4', undefined, t));
          const ul = h('ul');
          lines.forEach((l) => ul.append(h('li', undefined, l)));
          c.append(ul);
          return c;
        };
        grid.append(col(item.compare.beforeTitle, item.compare.before, 'before'), col(item.compare.afterTitle, item.compare.after, 'after'));
        itemBox.append(grid);
      }
      if (item.story) {
        const d = h('details', 'ex-more');
        d.append(h('summary', undefined, "L'histoire de ce plat"), h('p', undefined, item.story));
        itemBox.append(d);
      }
    };
    const chips: HTMLButtonElement[] = [];
    if (ex.items?.length) {
      body.append(h('p', 'ex-section', ex.itemsLabel ?? 'Sélectionner'));
      const row = h('div', 'ex-chips');
      row.setAttribute('role', 'group');
      for (const it of ex.items) {
        const b = button(it.name, 'ex-pick', () => selectItem(it));
        b.dataset.id = it.id;
        chips.push(b);
        row.append(b);
      }
      body.append(row, itemBox);
    }

    // animated visual
    let canvas: HTMLCanvasElement | null = null;
    if (visual) {
      canvas = h('canvas', 'ex-visual');
      canvas.width = 640;
      canvas.height = 300;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Animation : ${item?.name ?? ex.name}`);
      body.append(canvas);
    }

    // action
    let actionBtn: HTMLButtonElement | null = null;
    const quoteBox = h('blockquote', 'ex-quote ex-quote-live');
    quoteBox.hidden = true;
    if (ex.action) {
      actionBtn = button(`▶ ${ex.action}`, 'ex-action', () => runAction());
      body.append(actionBtn, quoteBox);
    }

    // steps
    const stepBox = h('div', 'ex-steps');
    const stepTitle = h('h3', 'ex-step-title');
    const stepText = h('p', 'ex-step-text');
    const stepBar = h('div', 'ex-step-bar');
    const stepNav = h('div', 'ex-step-nav');
    const prevBtn = button('← Précédent', 'ex-nav', () => goStep(step - 1, true));
    const nextBtn = button('Suivant →', 'ex-nav', () => goStep(step + 1, true));
    const stepCount = h('span', 'ex-step-count');
    if (ex.steps?.length) {
      body.append(h('p', 'ex-section', ex.stepsLabel ?? 'Étapes'));
      ex.steps.forEach(() => stepBar.append(h('span')));
      stepNav.append(prevBtn, stepCount, nextBtn);
      stepBox.append(stepBar, stepTitle, stepText, stepNav);
      body.append(stepBox);
    }

    // document
    if (ex.document) {
      const doc = h('article', 'ex-doc');
      doc.append(h('h3', undefined, ex.document.title));
      if (ex.document.meta) doc.append(h('p', 'ex-doc-meta', ex.document.meta));
      ex.document.paragraphs.forEach((p) => doc.append(h('p', undefined, p)));
      if (ex.document.signature) doc.append(h('p', 'ex-doc-sign', ex.document.signature));
      body.append(doc);
    }

    // details
    if (ex.details?.length) {
      const d = h('details', 'ex-more');
      d.append(h('summary', undefined, 'En savoir plus'));
      ex.details.forEach((p) => d.append(h('p', undefined, p)));
      body.append(d);
    }
    if (actionBtn && !document.querySelector('.view3d'))
      body.append(h('p', 'ex-note', "L'animation de l'objet se voit dans la vue 3D ; la version 2D légère présente les textes et les étapes."));

    // ---- footer
    const foot = h('footer', 'ex-foot');
    foot.append(button('Fermer', 'ex-close', () => this.hud.closeModal()));
    foot.querySelector('.ex-close')!.append(h('kbd', undefined, 'Échap'));
    panel.append(head, body, foot);

    // ---- behaviour
    const selectItem = (it: ExhibitItem) => {
      item = it;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.id === it.id)));
      renderItem();
      quoteBox.hidden = true;
      if (canvas) canvas.setAttribute('aria-label', `Animation : ${it.name}`);
      emitExhibitEvent({ exhibit: ex.id, type: 'select', item: it.id });
      if (ex.steps?.length && item.stages) goStep(0, false);
    };
    const goStep = (n: number, manual: boolean) => {
      if (!ex.steps?.length) return;
      if (manual) this.stopAutoplay();
      step = Math.max(0, Math.min(ex.steps.length - 1, n));
      const st = ex.steps[step];
      stepTitle.textContent = st.title;
      stepText.textContent = item?.stages?.[step] ?? st.text;
      stepCount.textContent = `${step + 1} / ${ex.steps.length}`;
      [...stepBar.children].forEach((c, i) => c.classList.toggle('on', i <= step));
      prevBtn.disabled = step === 0;
      nextBtn.disabled = step === ex.steps.length - 1;
      emitExhibitEvent({ exhibit: ex.id, type: 'step', step, item: item?.id });
      if (manual) this.o.sound.cue('step');
    };
    const runAction = () => {
      this.o.sound.cue('start');
      emitExhibitEvent({ exhibit: ex.id, type: 'action', item: item?.id });
      if (item?.quote) {
        quoteBox.textContent = `« ${item.quote} »`;
        quoteBox.hidden = false;
      }
      if (ex.steps?.length) {
        this.stopAutoplay();
        goStep(0, false);
        const delay = settings.reducedMotion ? 5000 : 3600;
        this.autoplay = window.setInterval(() => {
          if (step >= ex.steps!.length - 1) {
            this.stopAutoplay();
            this.o.sound.cue('done');
            return;
          }
          goStep(step + 1, false);
        }, delay);
      }
    };

    // open
    this.hud.openModal(panel, {
      focus: panel,
      onKey: (e) => {
        const k = e.key;
        if ((k === 'ArrowRight' || k === 'ArrowLeft') && !(e.target as HTMLElement)?.closest?.('details')) {
          const d = k === 'ArrowRight' ? 1 : -1;
          if (ex.steps?.length) goStep(step + d, true);
          else if (ex.items?.length && item) {
            const i = ex.items.indexOf(item);
            selectItem(ex.items[(i + d + ex.items.length) % ex.items.length]);
          }
          return true;
        }
        return false;
      },
      onClose: () => {
        this.stopAutoplay();
        this.stopVisual?.();
        emitExhibitEvent({ exhibit: ex.id, type: 'close' });
      },
    });
    if (item) selectItem(item);
    if (ex.steps?.length && !item?.stages) goStep(0, false);
    if (canvas && visual) this.startVisual(canvas, (x, w, hh, t) => visual(x, w, hh, t, item?.id, item?.quote));
    (panel.querySelector('.ex-action, .ex-pick, .ex-close') as HTMLElement | null)?.focus();
  }

  private stopAutoplay(): void {
    clearInterval(this.autoplay);
    this.autoplay = 0;
  }

  private startVisual(canvas: HTMLCanvasElement, paint: (x: CanvasRenderingContext2D, w: number, h: number, t: number) => void): void {
    this.stopVisual?.();
    const x = canvas.getContext('2d')!;
    const t0 = performance.now();
    let raf = 0;
    const frame = () => {
      // reduced motion: the sequence plays four times slower
      const t = ((performance.now() - t0) / 1000) * (settings.reducedMotion ? 0.25 : 1);
      paint(x, canvas.width, canvas.height, t);
      raf = requestAnimationFrame(frame);
    };
    frame();
    this.stopVisual = () => {
      cancelAnimationFrame(raf);
      this.stopVisual = null;
    };
  }

  // ================================================================ zone panel (lab doors)
  openZone(zoneId: string): void {
    const zone = zoneContent(zoneId);
    if (!zone) return;
    this.o.onOpen();
    const exhibits = exhibitsOfZone(zone.id);
    const prog = zoneProgress(zone.id);
    const list = exhibits.map((e) => `${isDiscovered(e.id) ? '✓' : '○'}  ${e.name}`);
    this.hud.openPanel({
      title: zone.title,
      subtitle: `${zone.subtitle} · ${zone.year}`,
      body: zone.intro,
      list,
      note: `${prog.found} / ${prog.total} objets découverts. Approchez-vous d'un objet et appuyez sur E pour l'examiner.`,
      actions: [{ label: 'Plan de la salle', onClick: () => this.openPlan(zone.room) }],
    });
  }

  // ================================================================ room plan
  openPlan(roomId?: string): void {
    const pos = this.o.here();
    const here = areaAt(this.rooms, pos.x, pos.y, 'room');
    const id = roomId ?? here?.roomId ?? 'hall';
    const room = this.rooms.find((r) => r.kind === 'room' && r.roomId === id);
    const content = roomContent(id);
    this.o.onOpen();

    const panel = h('aside', 'exhibit plan');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'plan-title');
    panel.tabIndex = -1;
    const head = h('header', 'ex-head');
    const title = h('h2', 'ex-title', content?.title ?? room?.title ?? 'Plan');
    title.id = 'plan-title';
    head.append(h('p', 'ex-where', 'Plan de la salle'), title);
    const body = h('div', 'ex-body');
    if (content?.tagline) body.append(h('p', 'ex-label', content.tagline));

    // schematic: the room's zones and "vous êtes ici"
    if (room) {
      const cv = h('canvas', 'plan-map');
      // drawn near its display size (max 30vh tall) so the names stay readable
      cv.height = 330;
      cv.width = Math.round((330 * room.width) / room.height);
      if (cv.width > 420) {
        cv.width = 420;
        cv.height = Math.round((420 * room.height) / room.width);
      }
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', 'Plan de la salle, avec votre position');
      const x = cv.getContext('2d')!;
      const s = cv.width / room.width;
      const fs = Math.max(11, Math.min(16, Math.round(s * 1.1)));
      x.fillStyle = '#1b2b38';
      x.fillRect(0, 0, cv.width, cv.height);
      for (const z of this.rooms) {
        if (z.roomId !== id || z.kind !== 'zone') continue;
        x.fillStyle = ROOM_COLORS[z.zone ?? ''] ?? '#cfdcdc';
        x.globalAlpha = 0.85;
        x.fillRect((z.x - room.x) * s + 2, (z.y - room.y) * s + 2, z.width * s - 4, z.height * s - 4);
        x.globalAlpha = 1;
        x.fillStyle = '#142635';
        x.font = `700 ${fs}px Verdana, sans-serif`;
        x.textAlign = 'center';
        x.fillText(z.title, (z.x - room.x + z.width / 2) * s, (z.y - room.y + z.height / 2) * s + 5, z.width * s - 8);
      }
      if (here?.roomId === id) {
        const px = (pos.x - room.x) * s;
        const py = (pos.y - room.y) * s;
        x.fillStyle = '#c5a05b';
        x.strokeStyle = '#fff3cf';
        x.lineWidth = 3;
        x.beginPath();
        x.arc(px, py, 8, 0, Math.PI * 2);
        x.fill();
        x.stroke();
        x.fillStyle = '#fff3cf';
        x.font = `700 ${fs}px Verdana, sans-serif`;
        x.strokeStyle = '#142635';
        x.lineWidth = 4;
        x.strokeText('Vous êtes ici', px, py - 14);
        x.fillText('Vous êtes ici', px, py - 14);
      }
      body.append(cv);
    }

    const zones = zonesOfRoom(id);
    if (zones.length) {
      body.append(h('p', 'ex-section', 'Les espaces de la salle'));
      const ul = h('ul', 'plan-zones');
      for (const z of zones) {
        const li = h('li');
        const p = zoneProgress(z.id);
        const txt = h('div', 'plan-zone-text');
        txt.append(h('strong', undefined, z.title), h('span', undefined, ` · ${z.subtitle} · ${p.found}/${p.total} découverts`));
        li.style.setProperty('--zone', ROOM_COLORS[z.id] ?? '#3fae98');
        li.append(txt, button('Y aller', 'ex-nav', () => this.go(`${id}-${z.id}`)));
        ul.append(li);
      }
      body.append(ul);
    } else if (content?.status === 'preparation') {
      body.append(h('p', 'ex-note', 'Cette salle est en préparation : ses espaces arrivent bientôt.'));
    }

    const nav = h('div', 'plan-nav');
    if (id !== 'hall') nav.append(button("↩ Retour à l'entrée de la salle", 'ex-action', () => this.go(id)));
    nav.append(button(id === 'hall' ? "↩ Retour au centre du hall" : '⌂ Quitter la salle : retour au hall', 'ex-action secondary', () => this.go('hall')));
    body.append(nav);

    const foot = h('footer', 'ex-foot');
    const close = button('Fermer', 'ex-close', () => this.hud.closeModal());
    close.append(h('kbd', undefined, 'Échap'));
    foot.append(close);
    panel.append(head, body, foot);
    this.hud.openModal(panel, { focus: panel });
    (panel.querySelector('.ex-nav, .ex-action') as HTMLElement | null)?.focus();
  }

  private go(waypoint: string): void {
    this.hud.closeModal();
    this.o.warp(waypoint);
    this.o.sound.cue('step');
  }
}

/** The exhibit shown by a prop (its Tiled `exhibit` property), with its preselected item. */
export function exhibitOfProp(props: Record<string, string | number | boolean>): { ex: ExhibitContent; item?: ExhibitItem } | null {
  const ex = exhibitContent(String(props.exhibit ?? ''));
  if (!ex) return null;
  const item = props.item !== undefined ? ex.items?.find((i) => i.id === props.item) : undefined;
  return { ex, item };
}
