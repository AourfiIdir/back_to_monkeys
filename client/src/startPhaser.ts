/** 2D light mode (Phaser): the original 2.5D renderer, loaded only when chosen. */
import Phaser from 'phaser';
import type { Welcome } from '@museum/shared';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import type { Network } from './net/Network';

export function startPhaser(net: Network, welcome: Welcome): void {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0b1620',
    // smooth 2.5D cartoon art (not pixel art): linear filtering, no pixel snapping
    pixelArt: false,
    antialias: true,
    roundPixels: false,
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    scene: [BootScene, GameScene],
  });
  game.registry.set('net', net);
  game.registry.set('welcome', welcome);
  // Exposed for debugging in the browser console
  (window as unknown as { game: Phaser.Game }).game = game;
}
