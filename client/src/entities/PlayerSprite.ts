import Phaser from 'phaser';
import { PLAYER_HITBOX, type Facing } from '@museum/shared';
import { MANIFEST } from '../assets/manifest';

const P = MANIFEST.player;

/** Register walk/idle animations once per game (call from a scene's create). */
export function registerPlayerAnimations(scene: Phaser.Scene): void {
  P.directions.forEach((dir, row) => {
    const first = row * P.walkFrames;
    const walkKey = `${P.key}-walk-${dir}`;
    if (!scene.anims.exists(walkKey)) {
      scene.anims.create({
        key: walkKey,
        frames: scene.anims.generateFrameNumbers(P.key, { start: first, end: first + P.walkFrames - 1 }),
        frameRate: P.frameRate,
        repeat: -1,
      });
    }
  });
}

/**
 * Visual for one player. The logical position (x, y) is the centre of the
 * collision box at the feet; the sprite is drawn so its bottom edge sits on
 * the bottom of that box, whatever the frame size.
 */
export class PlayerSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private facing: Facing = 'down';
  private moving = false;

  constructor(scene: Phaser.Scene, x: number, y: number, tint?: number) {
    this.sprite = scene.add.sprite(0, 0, P.key, 0).setOrigin(0.5, 1);
    if (tint !== undefined) this.sprite.setTint(tint);
    this.setState(x, y, 'down', false);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y - PLAYER_HITBOX.height / 2;
  }

  setState(x: number, y: number, facing: Facing, moving: boolean): void {
    const feetY = y + PLAYER_HITBOX.height / 2;
    this.sprite.setPosition(x, feetY);
    this.sprite.setDepth(feetY); // y-sorting: lower on screen = drawn in front

    if (facing !== this.facing || moving !== this.moving) {
      this.facing = facing;
      this.moving = moving;
      if (moving) {
        this.sprite.play(`${P.key}-walk-${facing}`, true);
      } else {
        this.sprite.stop();
        this.sprite.setFrame(P.directions.indexOf(facing) * P.walkFrames);
      }
    }
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
