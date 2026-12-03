import Phaser from 'phaser';
import {
  SIM_DT,
  applyInput,
  buildCollisionGrid,
  getExhibitPlacements,
  getSpawnPoints,
  type CollisionGrid,
  type PlayerMoveState,
} from '@museum/shared';
import { MANIFEST } from '../assets/manifest';
import { Controls } from '../input/controls';
import { PlayerSprite, registerPlayerAnimations } from '../entities/PlayerSprite';
import { MAP_DATA, MAP_KEY } from '../map';

/** How many tiles we want to see vertically/horizontally at minimum; zoom is the largest integer that fits. */
const VIEW_TILES_W = 24;
const VIEW_TILES_H = 14;

export class GameScene extends Phaser.Scene {
  private grid!: CollisionGrid;
  private controls!: Controls;
  private player!: PlayerSprite;
  private state!: PlayerMoveState;
  private prev = { x: 0, y: 0 };
  private accumulator = 0;
  private collisionLayer?: Phaser.Tilemaps.TilemapLayer | null;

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

    // --- player
    registerPlayerAnimations(this);
    const spawns = getSpawnPoints(MAP_DATA);
    const spawn = spawns[Math.floor(Math.random() * spawns.length)];
    this.state = { x: spawn.x, y: spawn.y, facing: 'down', moving: false };
    this.prev = { x: spawn.x, y: spawn.y };
    this.player = new PlayerSprite(this, spawn.x, spawn.y);
    this.controls = new Controls(this);

    // --- camera
    const cam = this.cameras.main;
    cam.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    cam.startFollow(this.player.sprite, true);
    cam.setRoundPixels(true);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this));

    // --- debug: backtick (`) or F2 toggles the collision overlay
    const toggleDebug = () => this.collisionLayer?.setVisible(!this.collisionLayer.visible);
    this.input.keyboard?.on('keydown-BACKTICK', toggleDebug);
    this.input.keyboard?.on('keydown-F2', toggleDebug);
  }

  private applyZoom(): void {
    const { width, height } = this.scale;
    const ts = this.grid.tileSize;
    const zoom = Math.max(1, Math.floor(Math.min(width / (VIEW_TILES_W * ts), height / (VIEW_TILES_H * ts))));
    this.cameras.main.setZoom(zoom);
  }

  update(_time: number, deltaMs: number): void {
    // Fixed-step simulation (same step as the server), rendered with interpolation.
    this.accumulator += Math.min(deltaMs / 1000, 0.25);
    while (this.accumulator >= SIM_DT) {
      this.prev.x = this.state.x;
      this.prev.y = this.state.y;
      applyInput(this.state, this.controls.read(), SIM_DT, this.grid);
      this.accumulator -= SIM_DT;
    }
    const a = this.accumulator / SIM_DT;
    const rx = this.prev.x + (this.state.x - this.prev.x) * a;
    const ry = this.prev.y + (this.state.y - this.prev.y) * a;
    this.player.setState(rx, ry, this.state.facing, this.state.moving);
  }
}
