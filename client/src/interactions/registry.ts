/**
 * NARRATIVE HOOKS: plug story, puzzles and events into interactive objects here,
 * without touching the engine.
 *
 *   import { onInteract } from './interactions/registry';
 *   onInteract('archive-terminal', (item, ctx) => { ctx.openPanel({ title: 'Mot de passe ?', body: '…' }); return true; });
 *   onInteract('painting', (item, ctx) => { ... });   // every painting
 *
 * Handlers registered for an object id run first, then those for its kind.
 * Return true to say "handled" (the default panel is then not shown).
 * The Musée 2046 hall itself is wired this way: see interactions/museum.ts.
 */
import { INTERACT_KINDS, type InteractKind } from '@museum/shared';
import type { PanelContent } from '../ui/Hud';
import type { Interactable } from './interactable';

export interface InteractionContext {
  /** Reading panel: title, subtitle, body, optional bullet list, note and action buttons. */
  openPanel(content: PanelContent): void;
  closePanel(): void;
  /** The hall's interactive timeline ("La frise du futur"). */
  openTimeline(): void;
  /** Replays the narrative introduction. */
  openIntro(): void;
  /** Exhibit panel (shared/content/exhibits.json), optionally with an item preselected. */
  openExhibit(id: string, item?: string): void;
  /** Overview of an exhibition zone (at a lab's door). */
  openZone(id: string): void;
  /** Plan of a room (default: the one the visitor is in): zones, back to the entrance, back to the hall. */
  openPlan(roomId?: string): void;
  /** Optional inventory (hidden until used). */
  inventory: {
    add(item: { id: string; name: string; icon?: string }): void;
    remove(id: string): void;
    has(id: string): boolean;
  };
}

export type InteractionHandler = (item: Interactable, ctx: InteractionContext) => boolean | void;

const byId = new Map<string, InteractionHandler[]>();
const byKind = new Map<InteractKind, InteractionHandler[]>();
const focusListeners: ((item: Interactable | null) => void)[] = [];

export function onInteract(idOrKind: string, handler: InteractionHandler): () => void {
  const isKind = (INTERACT_KINDS as readonly string[]).includes(idOrKind);
  const map = (isKind ? byKind : byId) as Map<string, InteractionHandler[]>;
  const list = map.get(idOrKind) ?? [];
  list.push(handler);
  map.set(idOrKind, list);
  return () => map.set(idOrKind, (map.get(idOrKind) ?? []).filter((h) => h !== handler));
}

/** Called when the player gets close to / walks away from an object. */
export function onFocus(listener: (item: Interactable | null) => void): void {
  focusListeners.push(listener);
}

export function emitFocus(item: Interactable | null): void {
  for (const l of focusListeners) l(item);
}

/** Runs id handlers, then kind handlers; returns true if one handled it. */
export function dispatchInteract(item: Interactable, ctx: InteractionContext): boolean {
  for (const h of byId.get(item.id) ?? []) if (h(item, ctx) === true) return true;
  for (const h of byKind.get(item.kind) ?? []) if (h(item, ctx) === true) return true;
  return false;
}
