/**
 * What the exhibit panel tells the room: "run the print cycle", "show this dream",
 * "light up this brain region"… The 3D models listen (three/tech.ts) and animate;
 * the 2D light mode simply ignores them.
 */
export interface ExhibitEvent {
  exhibit: string;
  /** action = the panel's main button; select = an item was picked; step = a step is shown; close = panel closed. */
  type: 'action' | 'select' | 'step' | 'close';
  item?: string;
  step?: number;
}

const listeners: ((e: ExhibitEvent) => void)[] = [];

export function onExhibitEvent(l: (e: ExhibitEvent) => void): () => void {
  listeners.push(l);
  return () => {
    const i = listeners.indexOf(l);
    if (i >= 0) listeners.splice(i, 1);
  };
}

export function emitExhibitEvent(e: ExhibitEvent): void {
  for (const l of [...listeners]) l(e);
}
