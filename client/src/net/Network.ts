import { io, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  InputCommand,
  JoinResult,
  PlayerInfo,
  ServerToClientEvents,
  Welcome,
} from '@museum/shared';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Connection to the game server. Same origin as the page:
 * - dev: Vite (5173) proxies /socket.io to the server (3000)
 * - prod/hosting: the server serves the page itself
 */
export class Network {
  readonly socket: GameSocket;
  private nickname = '';
  /** Everyone currently in the museum (kept up to date even while scenes load). */
  readonly players = new Map<string, PlayerInfo>();
  /** Called with fresh state after every (re)join. */
  onWelcome: (w: Welcome) => void = () => {};
  onStatus: (s: 'connected' | 'reconnecting' | 'rejected', detail?: string) => void = () => {};

  constructor() {
    this.socket = io({ autoConnect: false, transports: ['websocket', 'polling'] });

    this.socket.on('playerJoined', (p) => this.players.set(p.id, p));
    this.socket.on('playerLeft', (id) => this.players.delete(id));
    this.socket.on('disconnect', (reason) => {
      console.warn('[net] disconnected', reason);
      this.onStatus('reconnecting');
    });
    // Automatic rejoin after a reconnection (server restart, wifi hiccup…)
    this.socket.io.on('reconnect', async () => {
      const res = await this.emitJoin();
      if (res.ok) {
        this.onWelcome(res.welcome);
        this.onStatus('connected');
      } else {
        this.onStatus('rejected', res.error);
      }
    });
  }

  get id(): string {
    return this.socket.id ?? '';
  }

  /** First join, from the start screen. */
  async join(nickname: string): Promise<JoinResult> {
    this.nickname = nickname;
    if (!this.socket.connected) {
      this.socket.connect();
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('timeout')), 8000);
        this.socket.once('connect', () => {
          clearTimeout(t);
          resolve();
        });
      }).catch(() => undefined);
      if (!this.socket.connected) return { ok: false, error: 'Serveur injoignable.' };
    }
    return this.emitJoin();
  }

  private async emitJoin(): Promise<JoinResult> {
    const res = await this.socket
      .timeout(5000)
      .emitWithAck('join', { nickname: this.nickname })
      .catch((): JoinResult => ({ ok: false, error: 'Pas de réponse du serveur.' }));
    if (res.ok) {
      this.players.clear();
      for (const p of res.welcome.players) this.players.set(p.id, p);
    }
    return res;
  }

  sendInputs(cmds: InputCommand[]): void {
    if (this.socket.connected && cmds.length > 0) this.socket.emit('input', cmds);
  }
}
