import './style.css';
import { Network } from './net/Network';
import { chosenRenderMode } from './renderMode';
import { showStartScreen, showStatus } from './ui/StartScreen';

async function start(): Promise<void> {
  const net = new Network();
  net.onStatus = (s, detail) => {
    if (s === 'connected') showStatus(null);
    else if (s === 'reconnecting') showStatus('Connexion perdue… reconnexion en cours');
    else showStatus(detail ?? 'Connexion refusée');
  };
  (window as unknown as { net: Network }).net = net;

  // The view's code downloads while the visitor types a nickname.
  const mode = chosenRenderMode();
  const load3d = () => import('./three/Game3D').then((m) => m.startGame3D);
  const load2d = () => import('./startPhaser').then((m) => m.startPhaser);
  const loading = mode === '3d' ? load3d() : load2d();

  const welcome = await showStartScreen(net);
  try {
    await (await loading)(net, welcome);
  } catch (err) {
    if (mode !== '3d') throw err;
    // No usable WebGL (old GPU, disabled acceleration…): fall back to the 2D light mode.
    console.error('[main] 3D view failed, starting the 2D light mode', err);
    document.getElementById('game')!.replaceChildren();
    (await load2d())(net, welcome);
  }
}

start().catch((err) => console.error('[main] failed to start', err));
