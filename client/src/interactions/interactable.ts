/**
 * Interactive objects, independent of the renderer (3D view or 2D light mode).
 * Positions are world pixels, like the map and the server.
 */
import type { InteractKind, PlacedProp } from '@museum/shared';

export interface Interactable {
  id: string;
  kind: InteractKind;
  prop: PlacedProp;
  /** Where the player must be near. */
  x: number;
  y: number;
  radius: number;
  /** Where the 2D floating marker is drawn. */
  markerX: number;
  markerY: number;
}

/** Interaction data of a placed prop, or null if it is not interactive. */
export function interactableOf(p: PlacedProp, markerY = p.y - 54): Interactable | null {
  if (!p.interact) return null;
  const off = p.def.interactOffset ?? [0, 0];
  return {
    id: p.id,
    kind: p.interact,
    prop: p,
    x: p.x + off[0],
    y: p.y + off[1],
    radius: p.def.interactRadius ?? 44,
    markerX: p.x,
    markerY,
  };
}

/** The interactable closest to (px, py) among those whose radius contains it. */
export function closestInteractable<T extends Interactable>(items: readonly T[], px: number, py: number): T | null {
  let best: T | null = null;
  let bestD = Infinity;
  for (const it of items) {
    const d = Math.hypot(it.x - px, it.y - py);
    if (d <= it.radius && d < bestD) {
      best = it;
      bestD = d;
    }
  }
  return best;
}
