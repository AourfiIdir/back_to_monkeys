/**
 * Minimal, immersive HUD in HTML (accessible, selectable text):
 * room title, interaction prompt, minimap (M), inventory (I), help (H), reading panel.
 */
import type { InteractKind, RoomArea } from '@museum/shared';
import type { Interactable } from '../world/PropLayer';

export const KIND_VERB: Record<InteractKind, string> = {
  door: 'Examiner la porte',
  painting: 'Observer',
  statue: 'Examiner',
  display_case: 'Examiner la vitrine',
  book: 'Consulter',
  terminal: 'Utiliser',
};

export const KIND_LABEL: Record<InteractKind, string> = {
  door: 'Porte',
  painting: 'Œuvre murale',
  statue: 'Sculpture',
  display_case: 'Vitrine',
  book: 'Document',
  terminal: 'Terminal',
};

const FLOOR_COLORS: Record<string, string> = {
  marble: '#d9ccb0',
  checker: '#b9ab8e',
  sandstone: '#c9a774',
  parquet: '#8a5c3b',
  stone: '#6f8b84',
  planks: '#56402e',
};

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
  private mapWrap: HTMLElement;
  private mapCanvas: HTMLCanvasElement;
  private mapRoomEl: HTMLElement;
  private invEl: HTMLElement;
  private helpEl: HTMLElement;
  private panelEl: HTMLElement;
  private panelTitle: HTMLElement;
  private panelSub: HTMLElement;
  private panelBody: HTMLElement;
  private lastFocus: Element | null = null;
  private items: InventoryItem[] = [];
  private scale: number;
  onPanelClosed: () => void = () => {};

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
        <dt>L</dt><dd>Éclairage d'ambiance</dd>
        <dt>H</dt><dd>Aide</dd>
      </dl></div>`);
    el(`<button class="hud-help-btn" type="button" aria-label="Aide (H)">?</button>`).addEventListener('click', () =>
      this.toggleHelp(),
    );

    this.panelEl = el(`<div class="panel-backdrop" hidden>
      <section class="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title">
        <p class="panel-sub"></p>
        <h2 id="panel-title" class="panel-title"></h2>
        <div class="panel-body"></div>
        <button type="button" class="panel-close">Fermer <kbd>Échap</kbd></button>
      </section></div>`);
    this.panelTitle = this.panelEl.querySelector('.panel-title')!;
    this.panelSub = this.panelEl.querySelector('.panel-sub')!;
    this.panelBody = this.panelEl.querySelector('.panel-body')!;
    this.panelEl.querySelector('.panel-close')!.addEventListener('click', () => this.closePanel());
    this.panelEl.addEventListener('click', (e) => {
      if (e.target === this.panelEl) this.closePanel();
    });
  }

  // ------------------------------------------------------------ room title
  showRoom(title: string): void {
    this.mapRoomEl.textContent = title;
    this.roomEl.textContent = title;
    this.roomEl.classList.remove('show');
    void this.roomEl.offsetWidth; // restart the animation
    this.roomEl.classList.add('show');
    clearTimeout(this.roomTimer);
    this.roomTimer = window.setTimeout(() => this.roomEl.classList.remove('show'), 2600);
  }

  // ------------------------------------------------------------ prompt
  setPrompt(item: Interactable | null): void {
    if (!item) {
      this.promptEl.hidden = true;
      return;
    }
    const title = item.prop.title || KIND_LABEL[item.kind];
    this.promptEl.innerHTML = `<kbd>E</kbd><span class="verb"></span><span class="what"></span>`;
    this.promptEl.querySelector('.verb')!.textContent = KIND_VERB[item.kind];
    this.promptEl.querySelector('.what')!.textContent = title;
    this.promptEl.hidden = false;
  }

  // ------------------------------------------------------------ panel
  get panelOpen(): boolean {
    return !this.panelEl.hidden;
  }

  openPanel(c: { title: string; subtitle?: string; body: string }): void {
    this.lastFocus = document.activeElement;
    this.panelTitle.textContent = c.title;
    this.panelSub.textContent = c.subtitle ?? '';
    this.panelBody.textContent = c.body;
    this.panelEl.hidden = false;
    (this.panelEl.querySelector('.panel-close') as HTMLButtonElement).focus();
  }

  closePanel(): void {
    if (this.panelEl.hidden) return;
    this.panelEl.hidden = true;
    (this.lastFocus as HTMLElement | null)?.blur?.();
    this.onPanelClosed();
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
