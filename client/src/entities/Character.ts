/**
 * A museum visitor, drawn in layers that share one frame index:
 *   shadow (floor) -> body (tinted with the player's colour) -> face -> accessory -> name label.
 * Position (x, y) is the centre of the collision box at the feet.
 */
import Phaser from 'phaser';
import { PLAYER_HITBOX, type Facing } from '@museum/shared';
import { MANIFEST, TEX } from '../assets/manifest';
import { frameScale } from '../assets/loader';
import { DEPTH } from '../world/depth';

const C = MANIFEST.character;
const LABEL_RES = Math.max(3, Math.ceil(window.devicePixelRatio * 3));

export class Character {
  private shadow: Phaser.GameObjects.Image;
  private body: Phaser.GameObjects.Sprite;
  private face: Phaser.GameObjects.Sprite;
  private acc?: Phaser.GameObjects.Sprite;
  private label?: Phaser.GameObjects.Text;
  private facing: Facing = 'down';
  private moving = false;
  private animTime = 0;
  private frameH: number;
  x = 0;
  y = 0;

  constructor(scene: Phaser.Scene, opts: { color?: number; look?: number; nickname?: string; isLocal?: boolean }) {
    const scale = frameScale(scene, TEX.body, C.body.frameWidth);
    this.frameH = C.body.frameHeight;
    const mk = (key: string) => scene.add.sprite(0, 0, key, 0).setOrigin(0.5, C.anchorY).setScale(scale);

    const sh = C.shadow;
    this.shadow = scene.add.image(0, 0, TEX.shadow).setDisplaySize(sh.width, sh.height).setDepth(DEPTH.characterShadow);
    this.body = mk(TEX.body);
    if (opts.color !== undefined) this.body.setTint(opts.color);
    this.face = mk(TEX.face);
    const look = opts.look ?? 0;
    if (scene.textures.exists(TEX.acc(look))) this.acc = mk(TEX.acc(look));

    if (opts.nickname) {
      this.label = scene.add
        .text(0, 0, opts.nickname, {
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontSize: '9px',
          fontStyle: opts.isLocal ? 'bold' : 'normal',
          color: opts.isLocal ? '#f3dfae' : '#ffffff',
          stroke: '#101d28',
          strokeThickness: 3,
        })
        .setResolution(LABEL_RES)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.label);
    }
  }

  /** Position + pose. Call every frame. */
  setState(x: number, y: number, facing: Facing, moving: boolean): void {
    this.x = x;
    this.y = y;
    if (moving && !this.moving) this.animTime = 0;
    this.facing = facing;
    this.moving = moving;
    const feetY = y + PLAYER_HITBOX.height / 2;
    this.shadow.setPosition(x, feetY - 1);
    for (const s of this.layers()) s.setPosition(x, feetY);
    this.body.setDepth(feetY);
    this.face.setDepth(feetY + 0.01);
    this.acc?.setDepth(feetY + 0.02);
    this.label?.setPosition(x, feetY - this.frameH * C.anchorY - 2);
  }

  /** Advance the walk animation. */
  update(dtMs: number): void {
    const row = Math.max(0, C.directions.indexOf(this.facing));
    let col = 0;
    if (this.moving) {
      this.animTime += dtMs;
      col = Math.floor((this.animTime / 1000) * C.frameRate) % C.body.frames;
    }
    const frame = row * C.body.frames + col;
    for (const s of this.layers()) s.setFrame(frame);
  }

  private layers(): Phaser.GameObjects.Sprite[] {
    return this.acc ? [this.body, this.face, this.acc] : [this.body, this.face];
  }

  destroy(): void {
    this.shadow.destroy();
    for (const s of this.layers()) s.destroy();
    this.label?.destroy();
  }
}
