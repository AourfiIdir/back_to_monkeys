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

/** Text is rendered at high resolution so it stays sharp at any camera zoom. */
const LABEL_RESOLUTION = Math.max(4, Math.ceil(window.devicePixelRatio * 4));
const LABEL_DEPTH = 1_000_000;

/**
 * Visual for one player. The logical position (x, y) is the centre of the
 * collision box at the feet; the sprite is drawn so its bottom edge sits on
 * the bottom of that box, whatever the frame size.
 */
export class PlayerSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private label?: Phaser.GameObjects.Text;
  private facing: Facing = 'down';
  private moving = false;

  constructor(scene: Phaser.Scene, x: number, y: number, tint?: number, nickname?: string, isLocal = false) {
    this.sprite = scene.add.sprite(0, 0, P.key, 0).setOrigin(0.5, 1);
    if (tint !== undefined) this.sprite.setTint(tint);
    if (nickname) {
      this.label = scene.add
        .text(0, 0, nickname, {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '7px',
          fontStyle: isLocal ? 'bold' : 'normal',
          color: isLocal ? '#ffe066' : '#ffffff',
          stroke: '#000000',
          strokeThickness: 2,
        })
        .setResolution(LABEL_RESOLUTION)
        .setOrigin(0.5, 1)
        .setDepth(LABEL_DEPTH);
    }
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
    this.label?.setPosition(x, feetY - this.sprite.displayHeight - 1);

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
    this.label?.destroy();
  }
}
