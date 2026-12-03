import Phaser from 'phaser';
import './style.css';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { Network } from './net/Network';
import { showStartScreen, showStatus } from './ui/StartScreen';

async function start(): Promise<void> {
  const net = new Network();
  net.onStatus = (s, detail) => {
    if (s === 'connected') showStatus(null);
    else if (s === 'reconnecting') showStatus('Connexion perdue… reconnexion en cours');
    else showStatus(detail ?? 'Connexion refusée');
  };

  const welcome = await showStartScreen(net);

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
  game.registry.set('net', net);
  game.registry.set('welcome', welcome);

  // Small controls reminder (HTML, so screen readers can read it)
  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.textContent = 'Se déplacer : flèches, WASD ou ZQSD';
  document.getElementById('ui')?.appendChild(hint);

  // Expose for debugging in the browser console
  (window as unknown as { game: Phaser.Game; net: Network }).game = game;
  (window as unknown as { net: Network }).net = net;
}

start().catch((err) => console.error('[main] failed to start', err));
