import Phaser from 'phaser';
import './style.css';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0d0e17',
  pixelArt: true, // nearest-neighbour scaling, no blur
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [BootScene, GameScene],
});

// Small controls reminder (HTML, so screen readers can read it)
const hint = document.createElement('div');
hint.className = 'hint';
hint.textContent = 'Se déplacer : flèches, WASD ou ZQSD';
document.getElementById('ui')?.appendChild(hint);

// Expose for debugging in the browser console
(window as unknown as { game: Phaser.Game }).game = game;
