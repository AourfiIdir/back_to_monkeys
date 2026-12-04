/**
 * Visitor comfort settings, kept in localStorage and shared by both views:
 * sound on/off and reduced animations (defaults to the system's "reduce motion").
 */
const SOUND_KEY = 'musee.sound';
const MOTION_KEY = 'musee.motion';

type Listener = () => void;
const listeners: Listener[] = [];

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // private mode: the setting lasts for this visit only
  }
}

const systemReduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const settings = {
  sound: read(SOUND_KEY) !== 'off',
  reducedMotion: read(MOTION_KEY) ? read(MOTION_KEY) === 'reduced' : systemReduced,
};

export function setSound(on: boolean): void {
  settings.sound = on;
  write(SOUND_KEY, on ? 'on' : 'off');
  listeners.forEach((l) => l());
}

/** CSS hook: `html.reduce-motion` turns off the interface animations. */
function applyMotionClass(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('reduce-motion', settings.reducedMotion);
}
applyMotionClass();

export function setReducedMotion(on: boolean): void {
  settings.reducedMotion = on;
  write(MOTION_KEY, on ? 'reduced' : 'full');
  applyMotionClass();
  listeners.forEach((l) => l());
}

export function onSettingsChange(l: Listener): void {
  listeners.push(l);
}
