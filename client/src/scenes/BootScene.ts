import Phaser from 'phaser';
import { createFxTextures, preloadManifest, sliceSheets } from '../assets/loader';

/** Loads every asset listed in the manifest, then starts the game. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    const { width, height } = this.scale;
    const label = this.add
      .text(width / 2, height / 2, 'Ouverture du musée…', { fontFamily: 'Georgia, serif', fontSize: '22px', color: '#C5A05B' })
      .setOrigin(0.5);
    this.load.on('progress', (p: number) => label.setText(`Ouverture du musée… ${Math.round(p * 100)} %`));
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.error('[assets] failed to load', file.key, file.url));
    preloadManifest(this);
  }

  create(): void {
    sliceSheets(this);
    createFxTextures(this);
    this.scene.start('game');
  }
}
