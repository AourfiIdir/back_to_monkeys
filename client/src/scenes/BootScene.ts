import Phaser from 'phaser';
import { MANIFEST } from '../assets/manifest';
import { MAP_DATA, MAP_KEY } from '../map';

/** Loads every asset listed in the manifest, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    const { width, height } = this.scale;
    const label = this.add
      .text(width / 2, height / 2, 'Chargement…', { fontFamily: 'system-ui', fontSize: '20px', color: '#f5f1e8' })
      .setOrigin(0.5);
    this.load.on('progress', (p: number) => label.setText(`Chargement… ${Math.round(p * 100)} %`));
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.error('[assets] failed to load', file.key, file.url));

    this.load.image(MANIFEST.tileset.key, MANIFEST.tileset.url);
    const sheets = [MANIFEST.player, MANIFEST.exhibitDefault, ...Object.values(MANIFEST.exhibits)];
    for (const s of sheets) {
      this.load.spritesheet(s.key, s.url, { frameWidth: s.frameWidth, frameHeight: s.frameHeight });
    }
  }

  create(): void {
    this.cache.tilemap.add(MAP_KEY, { format: Phaser.Tilemaps.Formats.TILED_JSON, data: MAP_DATA });
    this.scene.start('game');
  }
}
