/**
 * Lighting layer: the whole museum is dimmed (darker corners), then each light
 * from the map "erases" the darkness and adds a warm glow.
 * Static and baked once into two half-resolution textures (cheap to draw every frame).
 * Tune the mood with the constants below, or per light in Tiled (radius, intensity, color).
 */
import Phaser from 'phaser';
import type { LightDef } from '@museum/shared';
import { TEX } from '../assets/manifest';
import { DEPTH } from './depth';

const AMBIENT_COLOR = 0x0a1622;
const AMBIENT_ALPHA = 0.6;
const GLOW_ALPHA = 0.11;
/** Lighting textures are baked at 1/RES_DIV resolution (soft gradients don't need more). */
const RES_DIV = 2;

export class Lighting {
  private layers: Phaser.GameObjects.RenderTexture[] = [];

  constructor(
    private scene: Phaser.Scene,
    private width: number,
    private height: number,
  ) {}

  build(lights: LightDef[]): void {
    const { scene } = this;
    const radialSize = scene.textures.getFrame(TEX.lightRadial).width;
    const w = Math.ceil(this.width / RES_DIV);
    const h = Math.ceil(this.height / RES_DIV);
    const brush = scene.make.image({ key: TEX.lightRadial, add: false });

    // warm glows (additive), baked
    const glow = scene.add.renderTexture(0, 0, w, h).setOrigin(0).setScale(RES_DIV).setDepth(DEPTH.glow);
    glow.setBlendMode(Phaser.BlendModes.ADD);
    for (const l of lights) {
      brush
        .setScale((l.radius * 2.1) / radialSize / RES_DIV, (l.radius * 1.8) / radialSize / RES_DIV)
        .setTint(l.color)
        .setAlpha(GLOW_ALPHA * l.intensity);
      glow.draw(brush, l.x / RES_DIV, l.y / RES_DIV);
    }

    // darkness with holes where the lights are
    const dark = scene.add.renderTexture(0, 0, w, h).setOrigin(0).setScale(RES_DIV).setDepth(DEPTH.lighting);
    dark.fill(AMBIENT_COLOR, AMBIENT_ALPHA);
    brush.clearTint();
    for (const l of lights) {
      brush.setScale((l.radius * 2) / radialSize / RES_DIV).setAlpha(Math.min(1, l.intensity));
      dark.erase(brush, l.x / RES_DIV, l.y / RES_DIV);
    }
    brush.destroy();
    this.layers = [glow, dark];
  }

  /** Accessibility / debugging: show the museum evenly lit. */
  setEnabled(on: boolean): void {
    for (const l of this.layers) l.setVisible(on);
  }
}
