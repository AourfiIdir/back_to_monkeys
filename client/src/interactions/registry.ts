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
 */
import type { InteractKind } from '@museum/shared';
import type { Interactable } from '../world/PropLayer';

export interface InteractionContext {
  openPanel(content: { title: string; subtitle?: string; body: string }): void;
  closePanel(): void;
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
  const kinds: string[] = ['door', 'painting', 'statue', 'display_case', 'book', 'terminal'];
  const map = (kinds.includes(idOrKind) ? byKind : byId) as Map<string, InteractionHandler[]>;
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
