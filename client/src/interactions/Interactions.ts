/**
 * Finds the interactive object closest to the local player, highlights it
 * (golden outline + floating marker) and triggers it on E / Space / Enter.
 */
import Phaser from 'phaser';
import { TEX } from '../assets/manifest';
import { DEPTH } from '../world/depth';
import type { Interactable } from '../world/PropLayer';
import { dispatchInteract, emitFocus, type InteractionContext } from './registry';

const GOLD = 0xc5a05b;

export class Interactions {
  private current: Interactable | null = null;
  private glow?: Phaser.FX.Glow;
  private marker: Phaser.GameObjects.Image;
  private t = 0;

  constructor(
    private scene: Phaser.Scene,
    private items: Interactable[],
    private ctx: InteractionContext,
    private fallback: (item: Interactable, ctx: InteractionContext) => void,
  ) {
    this.marker = scene.add.image(0, 0, TEX.marker).setDepth(DEPTH.marker).setScale(0.45).setVisible(false);
  }

  get focused(): Interactable | null {
    return this.current;
  }

  update(px: number, py: number, dtMs: number): void {
    let best: Interactable | null = null;
    let bestD = Infinity;
    for (const it of this.items) {
      const d = Math.hypot(it.x - px, it.y - py);
      if (d <= it.radius && d < bestD) {
        best = it;
        bestD = d;
      }
    }
    if (best !== this.current) this.setFocus(best);

    if (this.current) {
      this.t += dtMs;
      const bob = Math.sin(this.t / 260) * 2.5;
      this.marker.setPosition(this.current.markerX, this.current.markerY + bob);
      if (this.glow) this.glow.outerStrength = 2.2 + Math.sin(this.t / 300) * 0.8;
    }
  }

  trigger(): void {
    const item = this.current;
    if (!item) return;
    if (!dispatchInteract(item, this.ctx)) this.fallback(item, this.ctx);
  }

  private setFocus(item: Interactable | null): void {
    if (this.current?.sprite && this.glow) {
      this.current.sprite.preFX?.remove(this.glow);
      this.glow = undefined;
    }
    this.current = item;
    if (item?.sprite?.preFX) {
      // golden outline (WebGL only; the marker still shows on Canvas)
      item.sprite.preFX.padding = 6;
      this.glow = item.sprite.preFX.addGlow(GOLD, 2.4, 0, false, 0.12, 10);
    }
    this.marker.setVisible(!!item);
    this.t = 0;
    emitFocus(item);
  }
}
