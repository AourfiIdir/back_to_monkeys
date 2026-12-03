import Phaser from 'phaser';
import type { PlayerInput } from '@museum/shared';

const K = Phaser.Input.Keyboard.KeyCodes;

/**
 * Arrows + WASD (QWERTY) + ZQSD (AZERTY). Both letter layouts are bound at
 * once, so nobody has to pick their keyboard layout.
 */
const BINDINGS: Record<keyof PlayerInput, number[]> = {
  up: [K.UP, K.W, K.Z],
  down: [K.DOWN, K.S],
  left: [K.LEFT, K.A, K.Q],
  right: [K.RIGHT, K.D],
};

export class Controls {
  private keys: Record<keyof PlayerInput, Phaser.Input.Keyboard.Key[]>;
  /** When false (e.g. chat or a panel is open) movement input reads as idle. */
  enabled = true;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (!kb) throw new Error('Keyboard input not available');
    const make = (codes: number[]) => codes.map((c) => kb.addKey(c, true, false));
    this.keys = {
      up: make(BINDINGS.up),
      down: make(BINDINGS.down),
      left: make(BINDINGS.left),
      right: make(BINDINGS.right),
    };
  }

  read(): PlayerInput {
    if (!this.enabled) return { up: false, down: false, left: false, right: false };
    const any = (ks: Phaser.Input.Keyboard.Key[]) => ks.some((k) => k.isDown);
    return {
      up: any(this.keys.up),
      down: any(this.keys.down),
      left: any(this.keys.left),
      right: any(this.keys.right),
    };
  }
}
