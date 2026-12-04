import { sfx } from '../audio/sfx';
import { io, type Socket } from 'socket.io-client';
import { GAME_SERVER } from './server';
import { CONTENT, mapFingerprint } from '@museum/shared';
import { MAP_DATA } from '../map';
import type {
  ClientToServerEvents,
  InputCommand,
  JoinResult,
  PlayerInfo,
  ServerToClientEvents,
  VisitorInfo,
  Welcome,
} from '@museum/shared';

/** localStorage key of the anonymous visitor token (issued by the server). */
const TOKEN_KEY = 'musee.visitor';

/** This page's map version (same fingerprint as the server's). */
const LOCAL_MAP_VERSION = mapFingerprint(MAP_DATA);

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Connection to the game server. Same origin as the page:
 * - dev: Vite (5173) proxies /socket.io to the server (3000)
 * - prod/hosting: the server serves the page itself
 */
export class Network {
  readonly socket: GameSocket;
  private nickname = '';
  /** This browser's anonymous visitor identity (set after the first join). */
  visitor: VisitorInfo | null = null;
  /** Everyone currently in the museum (kept up to date even while scenes load). */
  readonly players = new Map<string, PlayerInfo>();
  /** Called with fresh state after every (re)join. */
  onWelcome: (w: Welcome) => void = () => {};
  onStatus: (s: 'connected' | 'reconnecting' | 'rejected', detail?: string) => void = () => {};

  constructor() {
    const opts = { autoConnect: false, transports: ['websocket', 'polling'] };
    this.socket = GAME_SERVER ? io(GAME_SERVER, opts) : io(opts);

    this.socket.on('playerJoined', (p) => {
      this.players.set(p.id, p);
      sfx('join');
    });
    this.socket.on('playerLeft', (id) => {
      if (this.players.delete(id)) sfx('leave');
    });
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
      .emitWithAck('join', { nickname: this.nickname, token: readToken() })
      .catch((): JoinResult => ({ ok: false, error: 'Pas de réponse du serveur.' }));
    if (res.ok) {
      const remote = res.welcome.mapVersion;
      if (remote && remote !== LOCAL_MAP_VERSION) {
        console.warn('[net] the server runs another map version', { server: remote, page: LOCAL_MAP_VERSION });
        showOutdated();
      }
      this.visitor = res.welcome.visitor ?? null; // (older servers send no visitor)
      if (this.visitor) writeToken(this.visitor.token);
      this.players.clear();
      for (const p of res.welcome.players) this.players.set(p.id, p);
    }
    return res;
  }

  /** Room plan: ask the server to move us to a named waypoint (see shared protocol `warp`). */
  warp(waypoint: string): void {
    if (this.socket.connected) this.socket.emit('warp', waypoint);
  }

  sendInputs(cmds: InputCommand[]): void {
    if (this.socket.connected && cmds.length > 0) this.socket.emit('input', cmds);
  }
}

function readToken(): string | undefined {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? undefined;
  } catch {
    return undefined; // storage blocked (private mode…): anonymous each time
  }
}

function writeToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage blocked */
  }
}

/**
 * The server was updated while this page was open (or the page is cached): its walls and
 * objects no longer match. A banner asks for a reload (texts in museum.json).
 */
function showOutdated(): void {
  if (document.querySelector('.outdated')) return;
  const t = CONTENT.museum.outdated;
  const box = document.createElement('div');
  box.className = 'outdated';
  box.setAttribute('role', 'alertdialog');
  box.setAttribute('aria-labelledby', 'outdated-title');
  const title = document.createElement('strong');
  title.id = 'outdated-title';
  title.textContent = t.title;
  const body = document.createElement('p');
  body.textContent = t.body;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = t.button;
  btn.addEventListener('click', () => location.reload());
  box.append(title, body, btn);
  document.body.append(box);
  btn.focus();
}
