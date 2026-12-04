/**
 * The 3D museum (default view). Same server, protocol and netcode as the 2D light
 * mode (scenes/GameScene.ts): fixed-step prediction + reconciliation for the local
 * player, 100 ms interpolation for the others, the same HTML HUD, panels, intro,
 * timeline and narrative hooks (interactions/registry.ts). Only the drawing changes.
 */
import * as THREE from 'three';
import {
  FACINGS,
  INTERP_DELAY_MS,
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
  type CollisionGrid,
  type InputCommand,
  type PlayerInfo,
  type PlayerInput,
  type PlayerMoveState,
  type PlayerSnap,
  type RoomArea,
  type Snapshot,
  type Welcome,
} from '@museum/shared';
import { closestInteractable, interactableOf, type Interactable } from '../interactions/interactable';
import { installMuseumHandlers } from '../interactions/museum';
import { installExhibitHandlers } from '../interactions/exhibits';
import { ExhibitUi } from '../exhibits/ExhibitUi';
import { enterArea } from '../exhibits/places';
import { Footsteps } from '../audio/sfx';
import { Soundscape } from '../audio/soundscape';
import { setSound, settings } from '../settings';
import { dispatchInteract, emitFocus, type InteractionContext } from '../interactions/registry';
import { MAP_DATA } from '../map';
import type { Network } from '../net/Network';
import { switchRenderMode } from '../renderMode';
import { Hud, KIND_LABEL, type MinimapDot, type PanelContent } from '../ui/Hud';
import { openIntro } from '../ui/Intro';
import { openTimeline } from '../ui/Timeline';
import { openShare } from '../share/ShareUi';
import { Keyboard, isTyping } from './keyboard';
import { Ambience, buildGroundCover } from './ambience';
import { LightRig } from './lights';
import { Mochi } from './mochi';
import { buildProp, setHighlight, type Prop3D } from './props';
import { viewer } from './tech/common';
import { buildSurfaces } from './textures';
import { View3D, saveQuality, savedQuality, type Quality } from './view';
import { buildWorld3D, type World3D } from './world';

/** Unacknowledged inputs kept for replay (~2 s). */
const MAX_PENDING = 120;

interface Item3D extends Interactable {
  model: Prop3D;
  /** Where the floating marker hovers (world units). */
  marker: THREE.Vector3;
}

interface Sample {
  t: number;
  x: number;
  y: number;
  f: number;
  m: 0 | 1;
}

/** Another player, drawn INTERP_DELAY_MS in the past, interpolated between snapshots. */
class Remote3D {
  readonly view: Mochi;
  private buffer: Sample[] = [];

  constructor(scene: THREE.Scene, info: PlayerInfo, snap: PlayerSnap) {
    this.view = new Mochi({ color: info.color, look: info.look, nickname: info.nickname, facing: FACINGS[snap.f] });
    scene.add(this.view.root);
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

  dispose(): void {
    this.view.dispose();
  }
}

export async function startGame3D(net: Network, welcome: Welcome): Promise<void> {
  const loading = document.createElement('div');
  loading.className = 'loading3d';
  loading.setAttribute('role', 'status');
  loading.textContent = 'Ouverture du musée…';
  document.getElementById('ui')!.appendChild(loading);
  // let the message paint before the (short) build of textures and models
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  try {
    const game = new Game3D(net, welcome);
    // exposed for debugging and automated tests
    (window as unknown as { game3d: Game3D }).game3d = game;
  } finally {
    loading.remove();
  }
}

export class Game3D {
  readonly view: View3D;
  readonly hud: Hud;
  readonly controls = new Keyboard();
  private grid: CollisionGrid;
  private rooms: RoomArea[];
  private world: World3D;
  private lights: LightRig;
  private ambience: Ambience;
  private items: Item3D[] = [];
  private animated: ((t: number) => void)[] = [];
  private marker: THREE.Mesh;
  private ctx: InteractionContext;
  readonly exhibits: ExhibitUi;
  private readonly soundscape = new Soundscape();
  private readonly footsteps = new Footsteps();
  focused: Item3D | null = null;
  private focusT = 0;
  private bright = false;

  // local player (predicted)
  myId = '';
  me?: Mochi;
  state: PlayerMoveState = { x: 0, y: 0, facing: 'down', moving: false };
  private prev = { x: 0, y: 0 };
  private accumulator = 0;
  private seq = 0;
  private pending: { seq: number; input: PlayerInput }[] = [];
  private outbox: InputCommand[] = [];

  // other players (interpolated)
  readonly remotes = new Map<string, Remote3D>();

  private currentArea?: string;
  private currentRoom?: string;
  private minimapTimer = 0;
  private lastFrameAt = 0;
  private snapCamera = true;
  private readonly startedAt = performance.now();
  private perf = { n: 0, sum: 0, done: false };
  private toastEl?: HTMLElement;
  private toastTimer = 0;

  constructor(
    private net: Network,
    welcome: Welcome,
  ) {
    const container = document.getElementById('game')!;
    // first, because it is what fails without WebGL (main.ts then starts the 2D mode)
    this.view = new View3D(container, savedQuality() ?? 'high');
    container.classList.add('view3d');
    const scene = this.view.scene;

    // ------------------------------------------------------------ world, props, lights
    this.grid = buildCollisionGrid(MAP_DATA);
    this.rooms = getRooms(MAP_DATA);
    this.world = buildWorld3D(this.grid, this.rooms, buildSurfaces(this.view.maxAnisotropy));
    scene.add(this.world.group);
    this.ambience = new Ambience(this.rooms);
    scene.add(this.ambience.group);
    const placed = getPlacedProps(MAP_DATA);
    scene.add(buildGroundCover(this.rooms, placed.map((p) => ({ x: p.x / 32, z: p.y / 32 }))));
    for (const p of placed) {
      const model = buildProp(p);
      scene.add(model.object);
      if (model.animate) this.animated.push(model.animate);
      const it = interactableOf(p);
      if (it) this.items.push({ ...it, model, marker: markerPosition(model) });
    }
    const budget = this.view.budget;
    this.lights = new LightRig(scene, this.view.renderer, getLights(MAP_DATA), budget.lamps, budget.shadow);

    this.marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      new THREE.MeshStandardMaterial({ color: 0xe4c98d, emissive: 0xffd98a, emissiveIntensity: 1.8, metalness: 0.5, roughness: 0.3 }),
    );
    this.marker.scale.y = 1.4;
    this.marker.visible = false;
    scene.add(this.marker);

    // ------------------------------------------------------------ HUD and narrative hooks (shared with 2D)
    const mapW = MAP_DATA.width * MAP_DATA.tilewidth;
    const mapH = MAP_DATA.height * MAP_DATA.tileheight;
    this.hud = new Hud(this.rooms, mapW, mapH);
    this.hud.addHelpEntry('Molette · + −', 'Zoom');
    this.hud.addHelpEntry('G', 'Qualité graphique (haute / légère)');
    this.hud.addHelpEntry('C', 'Photo souvenir (télécharger ou partager)');
    this.hud.onPhoto = () => this.openPhoto();
    this.hud.addHelpButton('Passer à la version 2D légère', () => switchRenderMode('2d'));
    installMuseumHandlers();
    installExhibitHandlers();
    this.exhibits = new ExhibitUi(this.hud, this.rooms, {
      warp: (w) => {
        this.net.warp(w);
        this.snapCamera = true;
      },
      here: () => ({ x: this.state.x, y: this.state.y }),
      sound: this.soundscape,
      onOpen: () => (this.controls.enabled = false),
    });
    this.ctx = {
      openPanel: (c) => this.openPanel(c),
      closePanel: () => this.hud.closePanel(),
      openTimeline: () => this.openModal(() => openTimeline(this.hud)),
      openIntro: () => this.openModal(() => openIntro(this.hud)),
      openExhibit: (id, item) => this.exhibits.openExhibit(id, item),
      openZone: (id) => this.exhibits.openZone(id),
      openPlan: (room) => this.exhibits.openPlan(room),
      inventory: this.hud.inventory,
    };
    this.hud.onReplayIntro = () => this.ctx.openIntro();
    this.hud.onPanelClosed = () => (this.controls.enabled = true);
    window.addEventListener('keydown', (e) => this.onKey(e));

    // ------------------------------------------------------------ network
    const s = net.socket;
    s.on('snapshot', (snap: Snapshot) => this.onSnapshot(snap));
    s.on('playerLeft', (id: string) => this.removeRemote(id));
    net.onWelcome = (w) => this.applyWelcome(w);
    this.applyWelcome(welcome);
    // First visit with this browser: the story of 2020–2046 before the doors open
    if (!welcome.visitor?.returning) this.ctx.openIntro();

    this.view.follow(this.state.x / 32, this.state.y / 32, 16, true);
    this.view.renderer.compile(scene, this.view.camera);
    requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------ input / UI
  private onKey(e: KeyboardEvent): void {
    if (isTyping(e.target)) return;
    if (this.hud.panelOpen) {
      if (this.hud.handleKey(e)) e.preventDefault();
      return;
    }
    const key = e.key.toLowerCase();
    if (key === 'e' || key === ' ' || key === 'enter') {
      e.preventDefault();
      this.trigger();
    } else if (key === 'm') this.hud.toggleMinimap();
    else if (key === 'i') this.hud.toggleInventory();
    else if (key === 'h' || key === '?') this.hud.toggleHelp();
    else if (key === 'l') this.toggleBright();
    else if (key === 'g') this.toggleQuality();
    else if (key === 'p') this.exhibits.openPlan();
    else if (key === 'c') this.openPhoto();
    else if (key === 'v') setSound(!settings.sound);
    else if (key === '+' || key === '=') this.view.zoomBy(1 / 1.15);
    else if (key === '-' || key === '_') this.view.zoomBy(1.15);
  }

  private trigger(): void {
    const item = this.focused;
    if (!item) return;
    if (!dispatchInteract(item, this.ctx)) this.defaultInteraction(item);
  }

  private openPanel(c: PanelContent): void {
    this.controls.enabled = false;
    this.hud.openPanel(c);
  }

  /** Full-screen overlays (intro, timeline): movement pauses until they close. */
  /** Photo souvenir: render one frame and copy the canvas right away (no preserveDrawingBuffer). */
  private openPhoto(): void {
    void openShare(this.hud, {
      capture: async () => {
        this.view.render();
        const src = this.view.renderer.domElement;
        const c = document.createElement('canvas');
        c.width = src.width;
        c.height = src.height;
        c.getContext('2d')!.drawImage(src, 0, 0);
        return c;
      },
      place: () => ({
        room: this.currentRoom,
        zone: areaAt(this.rooms, this.state.x, this.state.y, 'zone')?.zone,
        exhibit: this.focused?.model.prop.props.exhibit !== undefined ? String(this.focused.model.prop.props.exhibit) : undefined,
      }),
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

  private toggleBright(): void {
    this.bright = !this.bright;
    this.lights.setBright(this.bright);
    this.toast(this.bright ? 'Éclairage uniforme' : "Éclairage d'ambiance");
  }

  private setQuality(q: Quality): void {
    this.view.setQuality(q);
    const b = this.view.budget;
    this.lights.setBudget(b.lamps, b.shadow);
  }

  private toggleQuality(): void {
    const q: Quality = this.view.quality === 'high' ? 'low' : 'high';
    this.setQuality(q);
    saveQuality(q);
    this.toast(q === 'high' ? 'Graphismes : qualité haute' : 'Graphismes : version légère');
  }

  private toast(text: string): void {
    if (!this.toastEl) {
      this.toastEl = document.createElement('div');
      this.toastEl.className = 'toast3d';
      this.toastEl.setAttribute('role', 'status');
      document.getElementById('ui')!.appendChild(this.toastEl);
    }
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl?.classList.remove('show'), 2800);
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

    this.me?.dispose();
    this.me = new Mochi({ color: myInfo?.color, look: myInfo?.look, nickname: myInfo?.nickname, isLocal: true, facing: this.state.facing });
    this.me.setState(this.state.x, this.state.y, this.state.facing, false);
    this.view.scene.add(this.me.root);
    this.snapCamera = true;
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
      const r = this.remotes.get(ps.id);
      if (r) {
        r.push(ps, now);
        continue;
      }
      const info = this.net.players.get(ps.id);
      if (info) this.remotes.set(ps.id, new Remote3D(this.view.scene, info, ps));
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
    this.remotes.get(id)?.dispose();
    this.remotes.delete(id);
  }

  // ------------------------------------------------------------ frame
  private frame = (): void => {
    requestAnimationFrame(this.frame);
    if (!this.me) return;
    // real wall-clock time (no smoothed delta: it lies on slow machines)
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
    this.me.setState(rx, ry, this.state.facing, this.state.moving);
    this.me.update(deltaMs);
    for (const r of this.remotes.values()) r.update(nowMs, deltaMs);

    this.updateFocus(rx, ry, deltaMs);
    this.updateRoomTitle(rx, ry);
    this.updateMinimap(rx, ry, deltaMs);

    this.view.follow(rx / 32, ry / 32, deltaMs, this.snapCamera);
    this.snapCamera = false;
    this.lights.update(this.view.focus, nowMs);
    const t = nowMs / 1000;
    this.world.update(t);
    // reduced motion: no floating particles (the exhibits' own animations stay, slowed down)
    this.ambience.group.visible = !settings.reducedMotion;
    if (!settings.reducedMotion) this.ambience.update(t, this.view.focus);
    viewer.x = rx / 32;
    viewer.z = ry / 32;
    for (const fn of this.animated) fn(t);
    this.view.render();
    this.watchPerformance(deltaMs, nowMs);
  };

  private updateFocus(px: number, py: number, dtMs: number): void {
    const best = closestInteractable(this.items, px, py);
    if (best !== this.focused) {
      if (this.focused) setHighlight(this.focused.model, 0);
      this.focused = best;
      this.focusT = 0;
      this.marker.visible = !!best;
      this.hud.setPrompt(best);
      emitFocus(best);
    }
    if (!best) return;
    this.focusT += dtMs / 1000;
    const t = this.focusT;
    this.marker.position.copy(best.marker);
    this.marker.position.y += Math.sin(t * 3.2) * 0.08;
    this.marker.rotation.y = t * 1.8;
    setHighlight(best.model, 0.55 + Math.sin(t * 3.4) * 0.35);
  }

  /** Room title (texts from shared/content/rooms.json win over the map's), with the zone if any. */
  private updateRoomTitle(x: number, y: number): void {
    const room = areaAt(this.rooms, x, y, 'room');
    if (!room) return;
    const zone = areaAt(this.rooms, x, y, 'zone');
    const area = `${room.roomId}|${zone?.title ?? ''}`;
    if (area === this.currentArea) return;
    this.currentArea = area;
    this.currentRoom = room.roomId;
    enterArea(this.hud, this.soundscape, room, zone);
  }

  private updateMinimap(x: number, y: number, dtMs: number): void {
    this.minimapTimer -= dtMs;
    if (this.minimapTimer > 0) return;
    this.minimapTimer = 120;
    const dots: MinimapDot[] = [];
    for (const [id, r] of this.remotes) {
      const color = this.net.players.get(id)?.color ?? PLAYER_COLORS[0];
      dots.push({ x: r.view.x, y: r.view.y, color: `#${color.toString(16).padStart(6, '0')}` });
    }
    dots.push({ x, y, color: '#C5A05B', self: true });
    this.hud.drawMinimap(dots, this.currentRoom);
  }

  /** If the visitor never chose a quality and this machine struggles, switch to the light one once. */
  private watchPerformance(dtMs: number, now: number): void {
    if (this.perf.done) return;
    if (this.view.quality === 'low' || savedQuality() !== null) {
      this.perf.done = true;
      return;
    }
    const since = now - this.startedAt;
    if (since < 2500 || dtMs > 200) return;
    this.perf.n++;
    this.perf.sum += dtMs;
    if (since < 6500) return;
    this.perf.done = true;
    if (this.perf.sum / this.perf.n > 34) {
      this.setQuality('low');
      this.toast('Graphismes allégés pour rester fluide · G pour changer');
    }
  }
}

/** Where the floating marker of an interactive prop hovers: just above its top. */
function markerPosition(p: Prop3D): THREE.Vector3 {
  const box = new THREE.Box3().setFromObject(p.object);
  if (box.isEmpty()) return new THREE.Vector3(p.prop.x / 32, 1.9, p.prop.y / 32);
  const c = box.getCenter(new THREE.Vector3());
  const z = p.prop.def.layer === 'wall' ? box.max.z + 0.15 : c.z;
  return new THREE.Vector3(c.x, box.max.y + 0.35, z);
}
