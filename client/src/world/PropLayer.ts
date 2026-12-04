/** Creates the sprites for every placed prop and describes the interactive ones. */
import Phaser from 'phaser';
import type { PlacedProp } from '@museum/shared';
import { MANIFEST, TEX } from '../assets/manifest';
import type { Interactable as BaseInteractable } from '../interactions/interactable';
import { DEPTH } from './depth';

/** 2D (light mode) interactable: the shared data plus its sprite, for the golden outline. */
export interface Interactable extends BaseInteractable {
  sprite?: Phaser.GameObjects.Image;
}

export function createProps(scene: Phaser.Scene, placed: PlacedProp[]): Interactable[] {
  const out: Interactable[] = [];
  for (const p of placed) {
    const artKey = p.locked && MANIFEST.props[`${p.prop}_locked`] ? `${p.prop}_locked` : p.prop;
    const art = MANIFEST.props[artKey];
    let sprite: Phaser.GameObjects.Image | undefined;
    if (art && scene.textures.exists(TEX.prop(artKey))) {
      sprite = scene.add
        .image(p.x, p.y, TEX.prop(artKey))
        .setOrigin(0.5, art.anchorY ?? 1)
        .setDisplaySize(art.width, art.height);
      const depth =
        p.def.layer === 'decal' ? DEPTH.decal : p.def.layer === 'wall' ? p.y + (p.def.depthOffset ?? 0) : p.y;
      sprite.setDepth(depth);
    } else if (art) {
      console.warn('[props] missing texture for', artKey);
    }

    if (p.interact) {
      const off = p.def.interactOffset ?? [0, 0];
      const top = sprite ? p.y - (art!.anchorY ?? 1) * art!.height : p.y - 48;
      out.push({
        id: p.id,
        kind: p.interact,
        prop: p,
        sprite,
        x: p.x + off[0],
        y: p.y + off[1],
        radius: p.def.interactRadius ?? 44,
        markerX: p.x,
        markerY: top - 6,
      });
    }
  }
  return out;
}
