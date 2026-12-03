import Phaser from 'phaser';
import { FACINGS, INTERP_DELAY_MS, type PlayerInfo, type PlayerSnap } from '@museum/shared';
import { Character } from './Character';

interface Sample {
  t: number;
  x: number;
  y: number;
  f: number;
  m: 0 | 1;
}

/**
 * Another player, drawn INTERP_DELAY_MS in the past and interpolated between
 * the two snapshots around that time (smooth even though the server sends 20/s).
 */
export class RemotePlayer {
  readonly view: Character;
  private buffer: Sample[] = [];

  constructor(scene: Phaser.Scene, info: PlayerInfo, snap: PlayerSnap) {
    this.view = new Character(scene, { color: info.color, look: info.look, nickname: info.nickname });
    this.push(snap, performance.now());
    this.view.setState(snap.x, snap.y, FACINGS[snap.f] ?? 'down', false);
  }

  push(s: PlayerSnap, receivedAt: number): void {
    this.buffer.push({ t: receivedAt, x: s.x, y: s.y, f: s.f, m: s.m });
    if (this.buffer.length > 30) this.buffer.splice(0, this.buffer.length - 30);
  }

  update(now: number, dtMs: number): void {
    const b = this.buffer;
    const renderAt = now - INTERP_DELAY_MS;
    while (b.length >= 2 && b[1].t <= renderAt) b.shift();
    const a = b[0];
    const n = b[1];
    if (!n || renderAt <= a.t) {
      this.view.setState(a.x, a.y, FACINGS[a.f] ?? 'down', a.m === 1 && !!n);
    } else {
      const k = Math.min(1, (renderAt - a.t) / (n.t - a.t || 1));
      this.view.setState(a.x + (n.x - a.x) * k, a.y + (n.y - a.y) * k, FACINGS[n.f] ?? 'down', n.m === 1);
    }
    this.view.update(dtMs);
  }

  destroy(): void {
    this.view.destroy();
  }
}
