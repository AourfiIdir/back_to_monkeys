import Phaser from 'phaser';
import {
  FACINGS,
  MAX_INPUTS_PER_MESSAGE,
  SIM_DT,
  applyInput,
  buildCollisionGrid,
  encodeInput,
  getExhibitPlacements,
  type CollisionGrid,
  type InputCommand,
  type PlayerInput,
  type PlayerMoveState,
  type Snapshot,
  type Welcome,
} from '@museum/shared';
import { MANIFEST } from '../assets/manifest';
import { Controls } from '../input/controls';
import { PlayerSprite, registerPlayerAnimations } from '../entities/PlayerSprite';
import { RemotePlayer } from '../entities/RemotePlayer';
import { MAP_DATA, MAP_KEY } from '../map';
import type { Network } from '../net/Network';

/** How many tiles we want to see at minimum; zoom is the largest integer that fits. */
const VIEW_TILES_W = 24;
const VIEW_TILES_H = 14;
/** Unacknowledged inputs kept for replay (~2 s). */
const MAX_PENDING = 120;

export class GameScene extends Phaser.Scene {
  private grid!: CollisionGrid;
  private controls!: Controls;
  private net!: Network;
  private collisionLayer?: Phaser.Tilemaps.TilemapLayer | null;

  // local player (predicted)
  private myId = '';
  private player?: PlayerSprite;
  private state: PlayerMoveState = { x: 0, y: 0, facing: 'down', moving: false };
  private prev = { x: 0, y: 0 };
  private accumulator = 0;
  private seq = 0;
  private pending: { seq: number; input: PlayerInput }[] = [];
  private outbox: InputCommand[] = [];

  // other players (interpolated)
  private remotes = new Map<string, RemotePlayer>();

  constructor() {
    super('game');
  }

  create(): void {
    // --- map
    const map = this.make.tilemap({ key: MAP_KEY });
    const tileset = map.addTilesetImage(MANIFEST.tileset.tiledName, MANIFEST.tileset.key);
    if (!tileset) throw new Error(`Tileset "${MANIFEST.tileset.tiledName}" not found in map`);
    map.createLayer('floor', tileset, 0, 0)?.setDepth(-2);
    map.createLayer('walls', tileset, 0, 0)?.setDepth(-1);
    this.collisionLayer = map.createLayer('collision', tileset, 0, 0);
    this.collisionLayer?.setDepth(10_000).setAlpha(0.5).setVisible(false);
    this.grid = buildCollisionGrid(MAP_DATA);

    // --- exhibits (placeholder sprites on their pedestals)
    for (const ex of getExhibitPlacements(MAP_DATA)) {
      const asset = MANIFEST.exhibits[ex.exhibitId] ?? MANIFEST.exhibitDefault;
      this.add
        .sprite(ex.x, ex.y + map.tileHeight / 2 - 4, asset.key, 0)
        .setOrigin(0.5, 1)
        .setDepth(ex.y + map.tileHeight / 2);
    }

    registerPlayerAnimations(this);
    this.controls = new Controls(this);

    // --- camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.setRoundPixels(true);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);

    // --- network
    this.net = this.registry.get('net') as Network;
    const s = this.net.socket;
    const onSnapshot = (snap: Snapshot) => this.onSnapshot(snap);
    const onLeft = (id: string) => this.removeRemote(id);
    s.on('snapshot', onSnapshot);
    s.on('playerLeft', onLeft);
    this.net.onWelcome = (w) => this.applyWelcome(w);
    this.applyWelcome(this.registry.get('welcome') as Welcome);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
      s.off('snapshot', onSnapshot);
      s.off('playerLeft', onLeft);
    });

    // --- debug: backtick (`) or F2 toggles the collision overlay
    const toggleDebug = () => this.collisionLayer?.setVisible(!this.collisionLayer.visible);
    this.input.keyboard?.on('keydown-BACKTICK', toggleDebug);
    this.input.keyboard?.on('keydown-F2', toggleDebug);
  }

  /** (Re)initialise everything from the server's welcome (first join or reconnect). */
  private applyWelcome(w: Welcome): void {
    for (const id of [...this.remotes.keys()]) this.removeRemote(id);

    this.myId = w.id;
    const me = w.snapshot.players.find((p) => p.id === w.id);
    const myInfo = this.net.players.get(w.id);
    this.state = { x: me?.x ?? 0, y: me?.y ?? 0, facing: FACINGS[me?.f ?? 0] ?? 'down', moving: false };
    this.prev = { x: this.state.x, y: this.state.y };
    this.seq = 0;
    this.pending = [];
    this.outbox = [];
    this.accumulator = 0;

    this.player?.destroy();
    this.player = new PlayerSprite(this, this.state.x, this.state.y, myInfo?.color, myInfo?.nickname, true);
    this.cameras.main.startFollow(this.player.sprite, true);

    this.onSnapshot(w.snapshot);
  }

  private onSnapshot(snap: Snapshot): void {
    const now = performance.now();
    const seen = new Set<string>();
    for (const ps of snap.players) {
      seen.add(ps.id);
      if (ps.id === this.myId) {
        this.reconcile(ps.x, ps.y, ps.f, ps.seq);
        continue;
      }
      let r = this.remotes.get(ps.id);
      if (!r) {
        const info = this.net.players.get(ps.id);
        if (!info) continue; // "playerJoined" not received yet
        r = new RemotePlayer(this, info, ps);
        this.remotes.set(ps.id, r);
      } else {
        r.push(ps, now);
      }
    }
    for (const id of this.remotes.keys()) if (!seen.has(id)) this.removeRemote(id);
  }

  /** Server says where we were after input `ackSeq`: start from there and replay newer inputs. */
  private reconcile(x: number, y: number, f: number, ackSeq: number): void {
    const moving = this.state.moving;
    this.state.x = x;
    this.state.y = y;
    this.state.facing = FACINGS[f] ?? this.state.facing;
    this.pending = this.pending.filter((c) => c.seq > ackSeq);
    for (const c of this.pending) applyInput(this.state, c.input, SIM_DT, this.grid);
    this.state.moving = moving;
  }

  private removeRemote(id: string): void {
    this.remotes.get(id)?.destroy();
    this.remotes.delete(id);
  }

  private applyZoom(): void {
    const { width, height } = this.scale;
    const ts = this.grid.tileSize;
    const zoom = Math.max(1, Math.floor(Math.min(width / (VIEW_TILES_W * ts), height / (VIEW_TILES_H * ts))));
    this.cameras.main.setZoom(zoom);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.player) return;

    // Fixed-step prediction (same step as the server), rendered with interpolation.
    this.accumulator += Math.min(deltaMs / 1000, 0.25);
    while (this.accumulator >= SIM_DT) {
      this.prev.x = this.state.x;
      this.prev.y = this.state.y;
      const input = this.controls.read();
      const k = encodeInput(input);
      // Idle steps change nothing, so they are not sent (saves bandwidth).
      if (k !== 0) {
        const seq = ++this.seq;
        this.pending.push({ seq, input });
        this.outbox.push({ seq, k });
        if (this.pending.length > MAX_PENDING) this.pending.shift();
      }
      applyInput(this.state, input, SIM_DT, this.grid);
      this.accumulator -= SIM_DT;
    }
    while (this.outbox.length > 0) this.net.sendInputs(this.outbox.splice(0, MAX_INPUTS_PER_MESSAGE));

    const a = this.accumulator / SIM_DT;
    this.player.setState(
      this.prev.x + (this.state.x - this.prev.x) * a,
      this.prev.y + (this.state.y - this.prev.y) * a,
      this.state.facing,
      this.state.moving,
    );

    const now = performance.now();
    for (const r of this.remotes.values()) r.update(now);
  }
}
