/**
 * Which view to start: the 3D museum (default) or the 2D light mode (Phaser), for
 * modest computers or browsers without WebGL 2. URL ?2d / ?3d wins, then the
 * visitor's saved choice, then what the browser supports.
 */
export type RenderMode = '3d' | '2d';
const KEY = 'musee.renderer';

function webgl2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export function chosenRenderMode(): RenderMode {
  const q = new URLSearchParams(location.search);
  if (q.has('2d')) return '2d';
  if (q.has('3d')) return webgl2() ? '3d' : '2d';
  try {
    const v = localStorage.getItem(KEY);
    if (v === '2d') return '2d';
  } catch {
    /* storage unavailable */
  }
  return webgl2() ? '3d' : '2d';
}

/** Saves the choice and reloads the page in that mode. */
export function switchRenderMode(mode: RenderMode): void {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* storage unavailable: the URL still carries the choice */
  }
  const url = new URL(location.href);
  url.searchParams.delete('2d');
  url.searchParams.delete('3d');
  url.searchParams.set(mode, '');
  location.href = url.toString().replace(/=(&|$)/, '$1');
}
