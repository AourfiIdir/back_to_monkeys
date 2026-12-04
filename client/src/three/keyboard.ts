/**
 * Movement keys for the 3D view: arrows + WASD (QWERTY) + ZQSD (AZERTY), all bound at
 * once so nobody has to pick a layout. Ignored while typing in a text field (chat…).
 */
import type { PlayerInput } from '@museum/shared';

const KEYS: Record<keyof PlayerInput, string[]> = {
  up: ['arrowup', 'w', 'z'],
  down: ['arrowdown', 's'],
  left: ['arrowleft', 'a', 'q'],
  right: ['arrowright', 'd'],
};
const MOVE = new Set(Object.values(KEYS).flat());

export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

export class Keyboard {
  /** When false (a panel is open…) movement reads as idle. */
  enabled = true;
  private down = new Set<string>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (!MOVE.has(k)) return;
      this.down.add(k);
      if (this.enabled && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault(); // no page scrolling
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.down.delete(k);
      // Shift released before the letter: drop both spellings
      if (k.length === 1) this.down.delete(k.toUpperCase());
    });
    const clear = () => this.down.clear();
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
  }

  read(): PlayerInput {
    if (!this.enabled) return { up: false, down: false, left: false, right: false };
    const any = (ks: string[]) => ks.some((k) => this.down.has(k));
    return { up: any(KEYS.up), down: any(KEYS.down), left: any(KEYS.left), right: any(KEYS.right) };
  }
}
