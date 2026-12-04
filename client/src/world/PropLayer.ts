/** Creates the sprites for every placed prop and describes the interactive ones. */
import Phaser from 'phaser';
import { exhibitContent, type PlacedProp } from '@museum/shared';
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
    } else if (p.def.footprint && p.props.exhibit) {
      placeholder(scene, p);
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

/** Zone colours of the Technology labs (same as the 3D labels). */
const ZONE_COLOR: Record<string, number> = { bioprint: 0x5fb7d8, dreamvision: 0x7b7fe6, animalink: 0x7fb36a, memotaste: 0xe09a52 };

/**
 * Exhibits that have a 3D model but no 2D art yet: a plain labelled block, marked as a
 * placeholder ("maquette 2D"), so the light mode stays honest and playable.
 */
function placeholder(scene: Phaser.Scene, p: PlacedProp): void {
  const [w, h] = p.def.footprint!;
  const ex = exhibitContent(String(p.props.exhibit));
  const name = ex?.items?.find((i) => i.id === p.props.item)?.name ?? ex?.name ?? p.title ?? p.prop;
  const color = ZONE_COLOR[ex?.zone ?? ''] ?? 0x3fae98;
  const tall = 26;
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.16).fillEllipse(p.x, p.y, w + 8, 10);
  g.fillStyle(color, 0.85).fillRoundedRect(p.x - w / 2, p.y - h - tall, w, h + tall, 5);
  g.fillStyle(0xffffff, 0.35).fillRoundedRect(p.x - w / 2 + 3, p.y - h - tall + 3, w - 6, h - 2, 4);
  g.lineStyle(2, 0x142635, 0.9).strokeRoundedRect(p.x - w / 2, p.y - h - tall, w, h + tall, 5);
  g.setDepth(p.y);
  const label = scene.add
    .text(p.x, p.y - tall / 2 - 2, name, { fontFamily: 'Verdana, sans-serif', fontSize: '9px', color: '#142635', align: 'center', resolution: 4, wordWrap: { width: Math.max(40, w + 20) } })
    .setOrigin(0.5, 0.5)
    .setDepth(p.y + 0.1);
  scene.add
    .text(p.x, p.y + 2, 'maquette 2D', { fontFamily: 'Verdana, sans-serif', fontSize: '7px', color: '#ffffff', backgroundColor: '#142635aa', resolution: 4 })
    .setOrigin(0.5, 0)
    .setDepth(p.y + 0.1);
  void label;
}
