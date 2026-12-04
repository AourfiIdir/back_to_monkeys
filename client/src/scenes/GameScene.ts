import Phaser from 'phaser';
import {
  FACINGS,
  MAX_INPUTS_PER_MESSAGE,
  PLAYER_COLORS,
  SIM_DT,
  applyInput,
  areaAt,
  buildCollisionGrid,
  encodeInput,
  getLights,
  getPlacedProps,
  getRooms,
  roomContent,
  type CollisionGrid,
  type InputCommand,
  type PlayerInput,
  type PlayerMoveState,
  type RoomArea,
  type Snapshot,
  type Welcome,
} from '@museum/shared';
import { Controls } from '../input/controls';
import { Character } from '../entities/Character';
import { RemotePlayer } from '../entities/RemotePlayer';
import { Interactions } from '../interactions/Interactions';
import { installMuseumHandlers } from '../interactions/museum';
import { installExhibitHandlers } from '../interactions/exhibits';
import { ExhibitUi } from '../exhibits/ExhibitUi';
import { enterArea } from '../exhibits/places';
import { Footsteps } from '../audio/sfx';
import { Soundscape } from '../audio/soundscape';
import { setSound, settings } from '../settings';
import type { InteractionContext } from '../interactions/registry';
import { MAP_DATA } from '../map';
import type { Network } from '../net/Network';
import { Hud, KIND_LABEL, type MinimapDot, type PanelContent } from '../ui/Hud';
import { openIntro } from '../ui/Intro';
import { openTimeline } from '../ui/Timeline';
import { openShare } from '../share/ShareUi';
import { buildWorld } from '../world/WorldBuilder';
import { createProps, type Interactable } from '../world/PropLayer';
import { Lighting } from '../world/Lighting';
import { switchRenderMode } from '../renderMode';

/** Visible area in tiles (at least); zoom adapts to the window. */
const VIEW_TILES_W = 20;
const VIEW_TILES_H = 12;
/** Unacknowledged inputs kept for replay (~2 s). */
const MAX_PENDING = 120;

export class GameScene extends Phaser.Scene {
  private grid!: CollisionGrid;
  private rooms!: RoomArea[];
  private controls!: Controls;
  private net!: Network;
  private hud!: Hud;
  private exhibits!: ExhibitUi;
  private readonly soundscape = new Soundscape();
  private readonly footsteps = new Footsteps();
  private interactions!: Interactions;
  private lighting!: Lighting;
  private currentRoom?: string;
  /** Room + zone the title was last shown for. */
  private currentArea?: string;
  private minimapTimer = 0;

  // local player (predicted)
  private myId = '';
  private player?: Character;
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
    const mapW = MAP_DATA.width * MAP_DATA.tilewidth;
    const mapH = MAP_DATA.height * MAP_DATA.tileheight;
    this.grid = buildCollisionGrid(MAP_DATA);
    this.rooms = getRooms(MAP_DATA);

    // --- layers: environment -> props -> (characters) -> lighting -> HTML interface
    buildWorld(this, this.grid, this.rooms);
    const interactables = createProps(this, getPlacedProps(MAP_DATA));
    this.lighting = new Lighting(this, mapW, mapH);
    this.lighting.build(getLights(MAP_DATA));

    this.hud = new Hud(this.rooms, mapW, mapH);
    this.hud.onPhoto = () => this.openPhoto();
    this.hud.addHelpEntry('C', 'Photo souvenir (télécharger ou partager)');
    this.controls = new Controls(this);
    installMuseumHandlers();
    installExhibitHandlers();
    this.exhibits = new ExhibitUi(this.hud, this.rooms, {
      warp: (w) => this.net.warp(w),
      here: () => ({ x: this.state.x, y: this.state.y }),
      sound: this.soundscape,
      onOpen: () => (this.controls.enabled = false),
    });
    const ctx: InteractionContext = {
      openPanel: (c) => this.openPanel(c),
      closePanel: () => this.hud.closePanel(),
      openTimeline: () => this.openModal(() => openTimeline(this.hud)),
      openIntro: () => this.openModal(() => openIntro(this.hud)),
      openExhibit: (id, item) => this.exhibits.openExhibit(id, item),
      openZone: (id) => this.exhibits.openZone(id),
      openPlan: (room) => this.exhibits.openPlan(room),
      inventory: this.hud.inventory,
    };
    this.hud.onReplayIntro = () => ctx.openIntro();
    this.hud.addHelpButton('Passer à la vue 3D', () => switchRenderMode('3d'));
    this.interactions = new Interactions(this, interactables, ctx, (item) => this.defaultInteraction(item));
    this.hud.onPanelClosed = () => (this.controls.enabled = true);
    const onFocusChange = () => this.hud.setPrompt(this.interactions.focused);
    // refresh prompt when focus changes (cheap: compare each frame)
    let lastFocus: Interactable | null = null;
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, () => {
      if (this.interactions.focused !== lastFocus) {
        lastFocus = this.interactions.focused;
        onFocusChange();
      }
    });

    // --- camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, mapW, mapH);
    cam.setBackgroundColor('#0b1620');
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);

    // --- keyboard (DOM, so it also works while an HTML panel has focus)
    const onKey = (e: KeyboardEvent) => this.onKey(e);
    window.addEventListener('keydown', onKey);

    // --- network
    this.net = this.registry.get('net') as Network;
    const s = this.net.socket;
    const onSnapshot = (snap: Snapshot) => this.onSnapshot(snap);
    const onLeft = (id: string) => this.removeRemote(id);
    s.on('snapshot', onSnapshot);
    s.on('playerLeft', onLeft);
    this.net.onWelcome = (w) => this.applyWelcome(w);
    const welcome = this.registry.get('welcome') as Welcome;
    this.applyWelcome(welcome);
    // First visit with this browser: the story of 2020–2046 before the doors open
    if (!welcome.visitor?.returning) ctx.openIntro();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
      window.removeEventListener('keydown', onKey);
      s.off('snapshot', onSnapshot);
      s.off('playerLeft', onLeft);
    });
  }

  // ------------------------------------------------------------ input / UI
  private onKey(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const key = e.key.toLowerCase();
    if (this.hud.panelOpen) {
      if (this.hud.handleKey(e)) e.preventDefault();
      return;
    }
    if (key === 'e' || key === ' ' || key === 'enter') {
      e.preventDefault();
      this.interactions.trigger();
    } else if (key === 'm') this.hud.toggleMinimap();
    else if (key === 'i') this.hud.toggleInventory();
    else if (key === 'h' || key === '?') this.hud.toggleHelp();
    else if (key === 'l') this.toggleLighting();
    else if (key === 'p') this.exhibits.openPlan();
    else if (key === 'c') this.openPhoto();
    else if (key === 'v') setSound(!settings.sound);
  }

  private lightingOn = true;
  private toggleLighting(): void {
    this.lightingOn = !this.lightingOn;
    this.lighting.setEnabled(this.lightingOn);
  }

  private openPanel(c: PanelContent): void {
    this.controls.enabled = false;
    this.hud.openPanel(c);
  }

  /** Full-screen overlays (intro, timeline): movement pauses until they close. */
  /** Photo souvenir (2D): Phaser's snapshot of the next frame. */
  private openPhoto(): void {
    void openShare(this.hud, {
      capture: () =>
        new Promise((resolve, reject) =>
          this.game.renderer.snapshot((img) => (img instanceof HTMLImageElement ? resolve(img) : reject(new Error('snapshot')))),
        ),
      place: () => {
        const ex = this.interactions.focused?.prop.props.exhibit;
        return {
          room: this.currentRoom,
          zone: areaAt(this.rooms, this.state.x, this.state.y, 'zone')?.zone,
          exhibit: ex !== undefined ? String(ex) : undefined,
        };
      },
      onOpen: () => (this.controls.enabled = false),
    });
  }

  private openModal(open: () => void): void {
    this.controls.enabled = false;
    open();
  }

  /** Shown when no narrative handler claimed the interaction (see interactions/registry.ts). */
  private defaultInteraction(item: Interactable): void {
    const title = item.prop.title || KIND_LABEL[item.kind];
    let body = item.prop.description || 'Contenu à venir : cet élément sera relié à la narration.';
    if (item.kind === 'door') body = item.prop.locked ? 'La porte est verrouillée.' : 'La porte est ouverte.';
    this.openPanel({ title, subtitle: KIND_LABEL[item.kind], body });
  }

  // ------------------------------------------------------------ network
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
    this.player = new Character(this, { color: myInfo?.color, look: myInfo?.look, nickname: myInfo?.nickname, isLocal: true });
    this.player.setState(this.state.x, this.state.y, this.state.facing, false);
    this.cameras.main.startFollow(this.followTarget, false, 0.14, 0.14);
    this.cameras.main.centerOn(this.state.x, this.state.y);
    this.onSnapshot(w.snapshot);
  }

  /** Camera follows a point slightly above the feet (centre of the character). */
  private followTarget = { x: 0, y: 0 };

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
        if (!info) continue;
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
    const zoom = Math.max(1, Math.min(width / (VIEW_TILES_W * ts), height / (VIEW_TILES_H * ts)));
    this.cameras.main.setZoom(zoom);
  }

  // ------------------------------------------------------------ frame
  /** Real wall-clock time of the previous frame (Phaser's own delta is smoothed and lies on slow machines). */
  private lastFrameAt = 0;

  update(): void {
    if (!this.player) return;
    const nowMs = performance.now();
    const deltaMs = this.lastFrameAt ? Math.min(nowMs - this.lastFrameAt, 250) : 16.7;
    this.lastFrameAt = nowMs;

    // Fixed-step prediction (same step as the server), rendered with interpolation.
    this.accumulator += deltaMs / 1000;
    let pressing = false;
    let simSteps = 0;
    while (this.accumulator >= SIM_DT) {
      this.prev.x = this.state.x;
      this.prev.y = this.state.y;
      const input = this.controls.read();
      const k = encodeInput(input);
      pressing = k !== 0;
      simSteps++;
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
    // only on frames that ran a step (fast screens have frames without one)
    if (simSteps > 0) this.footsteps.update(this.state.x, this.state.y, pressing, simSteps * SIM_DT * 1000);

    const a = this.accumulator / SIM_DT;
    const rx = this.prev.x + (this.state.x - this.prev.x) * a;
    const ry = this.prev.y + (this.state.y - this.prev.y) * a;
    this.player.setState(rx, ry, this.state.facing, this.state.moving);
    this.player.update(deltaMs);
    this.followTarget.x = rx;
    this.followTarget.y = ry - 16;

    for (const r of this.remotes.values()) r.update(nowMs, deltaMs);

    // interactions + room name + minimap
    this.interactions.update(rx, ry, deltaMs);
    // Room title (texts from shared/content/rooms.json win over the map's), with the zone if any
    const room = areaAt(this.rooms, rx, ry, 'room');
    if (room) {
      const zone = areaAt(this.rooms, rx, ry, 'zone');
      const area = `${room.roomId}|${zone?.title ?? ''}`;
      if (area !== this.currentArea) {
        this.currentArea = area;
        this.currentRoom = room.roomId;
        enterArea(this.hud, this.soundscape, room, zone);
      }
    }
    this.minimapTimer -= deltaMs;
    if (this.minimapTimer <= 0) {
      this.minimapTimer = 120;
      const dots: MinimapDot[] = [];
      for (const [id, r] of this.remotes) {
        const color = this.net.players.get(id)?.color ?? PLAYER_COLORS[0];
        dots.push({ x: r.view.x, y: r.view.y, color: `#${color.toString(16).padStart(6, '0')}` });
      }
      dots.push({ x: rx, y: ry, color: '#C5A05B', self: true });
      this.hud.drawMinimap(dots, this.currentRoom);
    }
  }
}
