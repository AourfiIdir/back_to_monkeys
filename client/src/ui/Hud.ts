/**
 * Minimal, immersive HUD in HTML (accessible, selectable text):
 * room title, interaction prompt, minimap (M), inventory (I), help (H), reading panel,
 * and one full-screen "modal" slot (introduction, timeline…).
 */
import { exhibitContent, zoneContent, type InteractKind, type RoomArea } from '@museum/shared';
import { isDiscovered } from '../exhibits/discovery';
import { sfx } from '../audio/sfx';
import type { Interactable } from '../interactions/interactable';
import { onSettingsChange, setReducedMotion, setSound, settings } from '../settings';

/** Static SVG icons of the comfort buttons (no text inside: labels are aria-label). */
const SPEAKER = '<path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor"/>';
const ICON_SOUND_ON = `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}<path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>`;
const ICON_SOUND_OFF = `<svg viewBox="0 0 24 24" aria-hidden="true">${SPEAKER}<path d="M16 9l5 6M21 9l-5 6"/></svg>`;
const ICON_MOTION_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M5 12a7 7 0 0 1 7-7M19 12a7 7 0 0 1-7 7"/></svg>';
const ICON_CAMERA =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const ICON_MOTION_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M4 4l16 16"/></svg>';

export const KIND_VERB: Record<InteractKind, string> = {
  door: 'Examiner la porte',
  painting: 'Observer',
  statue: 'Examiner',
  display_case: 'Examiner la vitrine',
  book: 'Consulter',
  terminal: 'Utiliser',
  counter: "S'adresser au",
  timeline: 'Parcourir',
  info: 'Lire',
  screen: 'Regarder',
  exhibit: 'Examiner',
  plan: 'Consulter',
};

export const KIND_LABEL: Record<InteractKind, string> = {
  door: 'Porte',
  painting: 'Œuvre murale',
  statue: 'Sculpture',
  display_case: 'Vitrine',
  book: 'Document',
  terminal: 'Terminal',
  counter: 'Guichet',
  timeline: 'Frise',
  info: 'Information',
  screen: 'Écran',
  exhibit: 'Objet exposé',
  plan: 'Plan de la salle',
};

/** Minimap colour of each floor style (see tools/art/surfaces.mjs). */
const FLOOR_COLORS: Record<string, string> = {
  terrazzo: '#e6ddd0',
  labtile: '#dfe9ea',
  moss: '#5f8a45',
  deck: '#9a7048',
  ocean: '#2a7396',
  culture: '#c27a4a',
  garden: '#8fb46e',
  sas: '#b9d3dc',
  medlab: '#eef4f7',
  dreamlab: '#3a4378',
  vetlab: '#cfe0c8',
  tastelab: '#f2e2cc',
};

export interface PanelAction {
  label: string;
  onClick: () => void;
}

/** Content of the reading panel. Every string is inserted as text (never as HTML). */
export interface PanelContent {
  title: string;
  subtitle?: string;
  /** Plain text; line breaks are kept. */
  body: string;
  /** Bullet points under the body. */
  list?: string[];
  /** Highlighted note (e.g. "not open yet"). */
  note?: string;
  /** Buttons next to "Fermer"; clicking one closes the panel first. */
  actions?: PanelAction[];
}

/** A full-screen HTML overlay owned by the HUD (only one at a time). */
export interface ModalOptions {
  /** Keys while the modal is open; return true if handled. Escape closes by default. */
  onKey?: (e: KeyboardEvent) => boolean;
  /** Element to focus first. */
  focus?: HTMLElement;
  onClose?: () => void;
}

export interface MinimapDot {
  x: number;
  y: number;
  color: string;
  self?: boolean;
}

interface InventoryItem {
  id: string;
  name: string;
  icon?: string;
}

const SLOTS = 6;

export class Hud {
  private roomEl: HTMLElement;
  private roomTimer = 0;
  private promptEl: HTMLElement;
  private cartelEl: HTMLElement;
  private introEl: HTMLElement;
  private introTimer = 0;
  private mapWrap: HTMLElement;
  private mapCanvas: HTMLCanvasElement;
  private mapRoomEl: HTMLElement;
  private invEl: HTMLElement;
  private helpEl: HTMLElement;
  private panelEl: HTMLElement;
  private panelTitle: HTMLElement;
  private panelSub: HTMLElement;
  private panelBody: HTMLElement;
  private panelList: HTMLUListElement;
  private panelNote: HTMLElement;
  private panelActions: HTMLElement;
  private modal: { el: HTMLElement; opts: ModalOptions } | null = null;
  private lastPrompt: Interactable | null = null;
  private lastFocus: Element | null = null;
  private items: InventoryItem[] = [];
  private scale: number;
  /** Called when the panel or the modal closes (the game gives movement back). */
  onPanelClosed: () => void = () => {};
  /** "Revoir l'introduction" in the help box. */
  onReplayIntro: () => void = () => {};

  constructor(
    private rooms: RoomArea[],
    private mapW: number,
    private mapH: number,
  ) {
    const ui = document.getElementById('ui')!;
    const el = (html: string) => {
      const t = document.createElement('template');
      t.innerHTML = html.trim();
      const node = t.content.firstElementChild as HTMLElement;
      ui.appendChild(node);
      return node;
    };

    this.roomEl = el(`<div class="hud-room" role="status" aria-live="polite"></div>`);
    this.promptEl = el(`<div class="hud-prompt" aria-live="polite" hidden></div>`);
    this.cartelEl = el(`<div class="hud-cartel" hidden></div>`);
    this.introEl = el(`<div class="hud-zone-intro" role="status" aria-live="polite" hidden></div>`);

    this.mapWrap = el(`<div class="hud-minimap" aria-label="Plan du musée">
      <div class="hud-minimap-room"></div><canvas width="220" height="165"></canvas>
      <div class="hud-minimap-hint">M</div></div>`);
    this.mapCanvas = this.mapWrap.querySelector('canvas')!;
    this.mapRoomEl = this.mapWrap.querySelector('.hud-minimap-room')!;
    this.scale = Math.min(this.mapCanvas.width / mapW, this.mapCanvas.height / mapH);

    this.invEl = el(`<div class="hud-inventory" aria-label="Inventaire" hidden>
      ${Array.from({ length: SLOTS }, () => `<div class="slot"></div>`).join('')}</div>`);

    this.helpEl = el(`<div class="hud-help" hidden>
      <h2>Commandes</h2>
      <dl>
        <dt>Flèches · ZQSD · WASD</dt><dd>Se déplacer</dd>
        <dt>E · Espace · Entrée</dt><dd>Interagir</dd>
        <dt>Échap</dt><dd>Fermer</dd>
        <dt>M</dt><dd>Plan du musée</dd>
        <dt>I</dt><dd>Inventaire</dd>
        <dt>P</dt><dd>Plan de la salle (entrée, retour au hall)</dd>
        <dt>V</dt><dd>Son</dd>
        <dt>L</dt><dd>Éclairage d'ambiance</dd>
        <dt>H</dt><dd>Aide</dd>
      </dl>
      <button type="button" class="hud-help-intro">Revoir l'introduction</button></div>`);
    this.helpEl.querySelector('.hud-help-intro')!.addEventListener('click', () => {
      this.helpEl.hidden = true;
      this.onReplayIntro();
    });
    el(`<button class="hud-help-btn" type="button" aria-label="Aide (H)">?</button>`).addEventListener('click', () =>
      this.toggleHelp(),
    );
    // comfort: sound and animations (also in the help box), always reachable with the mouse
    const quick = el(`<div class="hud-quick">
      <button type="button" class="hud-photo" aria-label="Photo souvenir (C)" title="Photo souvenir (C)">${ICON_CAMERA}</button>
      <button type="button" class="hud-sound"></button>
      <button type="button" class="hud-motion"></button></div>`);
    quick.querySelector('.hud-photo')!.addEventListener('click', () => this.onPhoto?.());
    const soundBtn = quick.querySelector('.hud-sound') as HTMLButtonElement;
    const motionBtn = quick.querySelector('.hud-motion') as HTMLButtonElement;
    const sync = () => {
      // inline icons (emoji fonts are not available everywhere)
      soundBtn.innerHTML = settings.sound ? ICON_SOUND_ON : ICON_SOUND_OFF;
      soundBtn.setAttribute('aria-label', settings.sound ? 'Couper le son (V)' : 'Activer le son (V)');
      soundBtn.title = soundBtn.getAttribute('aria-label')!;
      soundBtn.setAttribute('aria-pressed', String(!settings.sound));
      motionBtn.innerHTML = settings.reducedMotion ? ICON_MOTION_OFF : ICON_MOTION_ON;
      motionBtn.setAttribute('aria-label', settings.reducedMotion ? 'Animations réduites : rétablir' : 'Réduire les animations');
      motionBtn.title = motionBtn.getAttribute('aria-label')!;
      motionBtn.setAttribute('aria-pressed', String(settings.reducedMotion));
    };
    soundBtn.addEventListener('click', () => setSound(!settings.sound));
    motionBtn.addEventListener('click', () => setReducedMotion(!settings.reducedMotion));
    onSettingsChange(sync);
    sync();

    this.panelEl = el(`<div class="panel-backdrop" hidden>
      <section class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title">
        <p class="panel-sub"></p>
        <h2 id="panel-title" class="panel-title"></h2>
        <div class="panel-body"></div>
        <ul class="panel-list" hidden></ul>
        <p class="panel-note" hidden></p>
        <div class="panel-buttons"><span class="panel-actions"></span>
          <button type="button" class="panel-close">Fermer <kbd>Échap</kbd></button></div>
      </section></div>`);
    this.panelTitle = this.panelEl.querySelector('.panel-title')!;
    this.panelSub = this.panelEl.querySelector('.panel-sub')!;
    this.panelBody = this.panelEl.querySelector('.panel-body')!;
    this.panelList = this.panelEl.querySelector('.panel-list')!;
    this.panelNote = this.panelEl.querySelector('.panel-note')!;
    this.panelActions = this.panelEl.querySelector('.panel-actions')!;
    this.panelEl.querySelector('.panel-close')!.addEventListener('click', () => this.closePanel());
    this.panelEl.addEventListener('click', (e) => {
      if (e.target === this.panelEl) this.closePanel();
    });
  }

  /** Adds a line to the help box (e.g. keys that only one view has). */
  addHelpEntry(keys: string, what: string): void {
    const dl = this.helpEl.querySelector('dl')!;
    const dt = document.createElement('dt');
    dt.textContent = keys;
    const dd = document.createElement('dd');
    dd.textContent = what;
    dl.append(dt, dd);
  }

  /** Adds a button at the bottom of the help box. */
  addHelpButton(label: string, onClick: () => void): void {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hud-help-intro';
    b.textContent = label;
    b.addEventListener('click', () => {
      this.helpEl.hidden = true;
      onClick();
    });
    this.helpEl.appendChild(b);
  }

  // ------------------------------------------------------------ room title
  /** The main text of an exhibition zone, shown for a few seconds on entering it. */
  showZoneIntro(title: string, subtitle: string, text: string): void {
    this.introEl.replaceChildren();
    const t = document.createElement('strong');
    t.textContent = title;
    const s = document.createElement('span');
    s.textContent = subtitle;
    const p = document.createElement('p');
    p.textContent = text;
    this.introEl.append(t, s, p);
    this.introEl.hidden = false;
    this.introEl.classList.remove('show');
    void this.introEl.offsetWidth;
    this.introEl.classList.add('show');
    clearTimeout(this.introTimer);
    this.introTimer = window.setTimeout(() => {
      this.introEl.classList.remove('show');
      this.introTimer = window.setTimeout(() => (this.introEl.hidden = true), 600);
    }, 7000);
  }

  /** Big title on entering a room; `sub` = the zone inside it (e.g. "Océan"). */
  showRoom(title: string, sub?: string): void {
    this.mapRoomEl.textContent = sub ? `${title} · ${sub}` : title;
    this.roomEl.textContent = title;
    if (sub) {
      const small = document.createElement('small');
      small.textContent = sub;
      this.roomEl.appendChild(small);
    }
    this.roomEl.classList.remove('show');
    void this.roomEl.offsetWidth; // restart the animation
    this.roomEl.classList.add('show');
    clearTimeout(this.roomTimer);
    this.roomTimer = window.setTimeout(() => this.roomEl.classList.remove('show'), 2600);
  }

  // ------------------------------------------------------------ prompt
  /** Photo souvenir (camera button / C): set by the view. */
  onPhoto?: () => void;

  setPrompt(item: Interactable | null): void {
    if (item && item !== this.lastPrompt && !this.panelOpen) sfx('focus');
    this.lastPrompt = item;
    this.setCartel(item);
    if (!item) {
      this.promptEl.hidden = true;
      return;
    }
    const ex = exhibitContent(String(item.prop.props.exhibit ?? ''));
    const exItem = ex?.items?.find((i) => i.id === item.prop.props.item);
    const zone = item.prop.props.zone ? zoneContent(String(item.prop.props.zone)) : undefined;
    const title =
      (exItem ? `${exItem.name} · ${ex!.name}` : ex?.name) || zone?.title || item.prop.title || KIND_LABEL[item.kind];
    this.promptEl.innerHTML = `<kbd>E</kbd><span class="verb"></span><span class="what"></span>`;
    this.promptEl.querySelector('.verb')!.textContent = KIND_VERB[item.kind];
    this.promptEl.querySelector('.what')!.textContent = title;
    this.promptEl.hidden = false;
  }

  /** The museum label (cartel) of the exhibit the visitor stands next to: name + 2-4 sentences. */
  private setCartel(item: Interactable | null): void {
    const ex = item ? exhibitContent(String(item.prop.props.exhibit ?? '')) : undefined;
    if (!ex || this.panelOpen) {
      this.cartelEl.hidden = true;
      return;
    }
    const exItem = ex.items?.find((i) => i.id === item!.prop.props.item);
    this.cartelEl.replaceChildren();
    const name = document.createElement('strong');
    name.textContent = exItem ? `${exItem.name}` : ex.name;
    const tag = document.createElement('span');
    tag.className = 'hud-cartel-tag';
    tag.textContent = isDiscovered(ex.id) ? '✓ découvert' : 'nouveau';
    const p = document.createElement('p');
    p.textContent = exItem ? exItem.subtitle ?? ex.label : ex.label;
    this.cartelEl.append(name, tag, p);
    this.cartelEl.hidden = false;
  }

  // ------------------------------------------------------------ panel
  /** While a panel or modal is open, the prompt and the zone intro step aside (CSS). */
  private syncBusy(): void {
    document.body.classList.toggle('hud-busy', this.panelOpen);
  }

  /** True while the reading panel or a modal is open (movement is paused). */
  get panelOpen(): boolean {
    return !this.panelEl.hidden || this.modal !== null;
  }

  openPanel(c: PanelContent): void {
    if (!this.panelOpen) sfx('open');
    this.closeModal(false);
    this.cartelEl.hidden = true;
    if (this.panelEl.hidden) this.lastFocus = document.activeElement;
    this.panelTitle.textContent = c.title;
    this.panelSub.textContent = c.subtitle ?? '';
    this.panelBody.textContent = c.body;
    this.panelList.replaceChildren(
      ...(c.list ?? []).map((t) => {
        const li = document.createElement('li');
        li.textContent = t;
        return li;
      }),
    );
    this.panelList.hidden = !c.list?.length;
    this.panelNote.textContent = c.note ?? '';
    this.panelNote.hidden = !c.note;
    this.panelActions.replaceChildren(
      ...(c.actions ?? []).map((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'panel-action';
        b.textContent = a.label;
        b.addEventListener('click', () => {
          this.closePanel(false);
          a.onClick();
          if (!this.panelOpen) this.onPanelClosed();
        });
        return b;
      }),
    );
    this.panelEl.hidden = false;
    this.syncBusy();
    (this.panelEl.querySelector('.panel-action, .panel-close') as HTMLButtonElement).focus();
  }

  /** `notify` = false when another panel/modal opens right after (movement stays paused). */
  closePanel(notify = true): void {
    if (this.panelEl.hidden) return;
    this.panelEl.hidden = true;
    this.syncBusy();
    if (notify) {
      sfx('close');
      (this.lastFocus as HTMLElement | null)?.blur?.();
      this.onPanelClosed();
    }
  }

  // ------------------------------------------------------------ modal (intro, timeline…)
  openModal(el: HTMLElement, opts: ModalOptions = {}): void {
    if (!this.panelOpen) sfx('open');
    this.closePanel(false);
    this.cartelEl.hidden = true;
    this.closeModal(false);
    document.getElementById('ui')!.appendChild(el);
    this.modal = { el, opts };
    this.syncBusy();
    (opts.focus ?? el).focus();
  }

  closeModal(notify = true): void {
    const m = this.modal;
    if (!m) return;
    this.modal = null;
    this.syncBusy();
    m.el.remove();
    m.opts.onClose?.();
    if (notify) {
      sfx('close');
      this.onPanelClosed();
    }
  }

  /** Keyboard while the panel or a modal is open. Returns true if the key was used. */
  handleKey(e: KeyboardEvent): boolean {
    const key = e.key.toLowerCase();
    const onButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON';
    if (this.modal) {
      if (this.modal.opts.onKey?.(e)) return true;
      if (key === 'escape') {
        this.closeModal();
        return true;
      }
      return false;
    }
    if (key === 'escape' || key === 'e' || (key === 'enter' && !onButton)) {
      this.closePanel();
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------ toggles
  toggleMinimap(): void {
    this.mapWrap.hidden = !this.mapWrap.hidden;
  }

  toggleInventory(): void {
    this.invEl.hidden = !this.invEl.hidden;
  }

  toggleHelp(): void {
    this.helpEl.hidden = !this.helpEl.hidden;
  }

  // ------------------------------------------------------------ inventory API
  readonly inventory = {
    add: (item: InventoryItem) => {
      if (this.items.some((i) => i.id === item.id) || this.items.length >= SLOTS) return;
      this.items.push(item);
      this.renderInventory();
      this.invEl.hidden = false;
    },
    remove: (id: string) => {
      this.items = this.items.filter((i) => i.id !== id);
      this.renderInventory();
    },
    has: (id: string) => this.items.some((i) => i.id === id),
  };

  private renderInventory(): void {
    const slots = this.invEl.querySelectorAll('.slot');
    slots.forEach((s, i) => {
      const it = this.items[i];
      s.textContent = it ? it.icon ?? it.name.slice(0, 2) : '';
      s.setAttribute('title', it?.name ?? '');
      s.classList.toggle('filled', !!it);
    });
  }

  // ------------------------------------------------------------ minimap
  drawMinimap(dots: MinimapDot[], currentRoomId?: string): void {
    if (this.mapWrap.hidden) return;
    const ctx = this.mapCanvas.getContext('2d')!;
    const s = this.scale;
    const ox = (this.mapCanvas.width - this.mapW * s) / 2;
    const oy = (this.mapCanvas.height - this.mapH * s) / 2;
    ctx.clearRect(0, 0, this.mapCanvas.width, this.mapCanvas.height);
    for (const r of this.rooms) {
      ctx.fillStyle = FLOOR_COLORS[r.floor] ?? '#999';
      ctx.globalAlpha = r.roomId === currentRoomId ? 0.95 : 0.55;
      ctx.fillRect(ox + r.x * s, oy + r.y * s, r.width * s, r.height * s);
    }
    ctx.globalAlpha = 1;
    for (const r of this.rooms) {
      if (r.kind !== 'room') continue;
      ctx.strokeStyle = r.roomId === currentRoomId ? '#e4c98d' : 'rgba(197,160,91,0.55)';
      ctx.lineWidth = r.roomId === currentRoomId ? 2 : 1;
      ctx.strokeRect(ox + r.x * s + 0.5, oy + r.y * s + 0.5, r.width * s - 1, r.height * s - 1);
    }
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(ox + d.x * s, oy + d.y * s, d.self ? 4 : 3, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill();
      ctx.lineWidth = d.self ? 2 : 1;
      ctx.strokeStyle = d.self ? '#fff3cf' : '#101d28';
      ctx.stroke();
    }
  }
}
