/**
 * Discovery state of the exhibits ("découvert" once its panel has been opened), kept in
 * this browser. Ready for the future game modes: missions can ask what was discovered.
 */
import { exhibitsOfZone } from '@museum/shared';

const KEY = 'musee.discovered';
let seen: Set<string> | null = null;
const listeners: ((id: string) => void)[] = [];

function load(): Set<string> {
  if (seen) return seen;
  try {
    seen = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    seen = new Set();
  }
  return seen;
}

export function isDiscovered(exhibitId: string): boolean {
  return load().has(exhibitId);
}

/** Returns true the first time. */
export function markDiscovered(exhibitId: string): boolean {
  const s = load();
  if (s.has(exhibitId)) return false;
  s.add(exhibitId);
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    // private mode: remembered for this visit only
  }
  listeners.forEach((l) => l(exhibitId));
  return true;
}

export function zoneProgress(zoneId: string): { found: number; total: number } {
  const list = exhibitsOfZone(zoneId);
  return { found: list.filter((e) => isDiscovered(e.id)).length, total: list.length };
}

export function onDiscovered(l: (id: string) => void): void {
  listeners.push(l);
}
