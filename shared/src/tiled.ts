/**
 * Minimal Tiled JSON (.tmj) types + helpers used by both client and server.
 *
 * Map conventions (see ART_GUIDE.md "The map"):
 *  - tile layer  "collision": any non-zero tile = wall (solid). Walls are DRAWN from this
 *    layer automatically: a solid tile with floor below it shows a wall face, the rest a wall top.
 *  - object layer "rooms":   rectangles, type "room" (named area) or "passage"
 *                            (properties: roomId, title, floor, wall = art styles)
 *  - object layer "objects": points, type "spawn", "prop" (property prop = catalogue key) or "light"
 */
import { PROP_CATALOG, type InteractKind, type PropDef } from './propCatalog';

export interface TiledProperty {
  name: string;
  type: string;
  value: string | number | boolean;
}

export interface TiledObject {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  point?: boolean;
  properties?: TiledProperty[];
}

export interface TiledTileLayer {
  type: 'tilelayer';
  name: string;
  width: number;
  height: number;
  data: number[];
  visible: boolean;
}

export interface TiledObjectLayer {
  type: 'objectgroup';
  name: string;
  objects: TiledObject[];
}

export type TiledLayer = TiledTileLayer | TiledObjectLayer;

export interface TiledTileset {
  firstgid: number;
  name: string;
  image?: string;
  tilewidth: number;
  tileheight: number;
}

export interface TiledMap {
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  layers: TiledLayer[];
  tilesets: TiledTileset[];
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CollisionGrid {
  width: number;
  height: number;
  tileSize: number;
  /** 1 = solid wall tile, row-major (index = ty * width + tx). */
  solid: Uint8Array;
  /** Extra solid boxes (furniture, locked doors), in px. */
  rects: Rect[];
}

export interface SpawnPoint {
  x: number;
  y: number;
}

export interface RoomArea {
  roomId: string;
  title: string;
  /**
   * room    = a named room (its title is shown on entry)
   * zone    = a part of a room with its own floor/wall style (e.g. the ocean in Nature)
   * passage = door opening / short corridor between rooms
   */
  kind: 'room' | 'passage' | 'zone';
  /** Zones only: id of the zone in shared/content/exhibits.json (Tiled property `zone`). */
  zone?: string;
  /** Art style keys (see manifest floors / walls). */
  floor: string;
  wall: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedProp {
  /** Unique id: Tiled property `id`, else object name, else "prop-<tiled id>". */
  id: string;
  prop: string;
  def: PropDef;
  x: number;
  y: number;
  interact: InteractKind | null;
  title: string;
  description: string;
  locked: boolean;
  /** All custom properties, for narrative hooks. */
  props: Record<string, string | number | boolean>;
}

export interface LightDef {
  x: number;
  y: number;
  radius: number;
  intensity: number;
  color: number;
}

export function getTileLayer(map: TiledMap, name: string): TiledTileLayer | undefined {
  return map.layers.find((l): l is TiledTileLayer => l.type === 'tilelayer' && l.name === name);
}

export function getObjectLayer(map: TiledMap, name: string): TiledObjectLayer | undefined {
  return map.layers.find((l): l is TiledObjectLayer => l.type === 'objectgroup' && l.name === name);
}

export function propsOf(obj: TiledObject): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const p of obj.properties ?? []) out[p.name] = p.value;
  return out;
}

export function getProp<T extends TiledProperty['value']>(obj: TiledObject, name: string, fallback: T): T {
  const p = obj.properties?.find((pr) => pr.name === name);
  return p === undefined ? fallback : (p.value as T);
}

function objects(map: TiledMap, type: string): TiledObject[] {
  return (getObjectLayer(map, 'objects')?.objects ?? []).filter((o) => o.type === type);
}

export function getSpawnPoints(map: TiledMap): SpawnPoint[] {
  const spawns = objects(map, 'spawn').map((o) => ({ x: o.x, y: o.y }));
  if (spawns.length === 0) {
    return [{ x: (map.width * map.tilewidth) / 2, y: (map.height * map.tileheight) / 2 }];
  }
  return spawns;
}

/** A named place visitors can be sent to (Tiled object of type "waypoint"; name = id). */
export interface Waypoint {
  id: string;
  x: number;
  y: number;
}

export function getWaypoints(map: TiledMap): Waypoint[] {
  return objects(map, 'waypoint')
    .filter((o) => o.name)
    .map((o) => ({ id: o.name, x: o.x, y: o.y }));
}

export function getRooms(map: TiledMap): RoomArea[] {
  const objs = getObjectLayer(map, 'rooms')?.objects ?? [];
  return objs
    .filter((o) => o.type === 'room' || o.type === 'passage' || o.type === 'zone')
    .map((o) => ({
      roomId: getProp(o, 'roomId', o.name),
      title: getProp(o, 'title', o.name),
      kind: o.type as RoomArea['kind'],
      zone: getProp(o, 'zone', '') || undefined,
      floor: getProp(o, 'floor', 'terrazzo'),
      wall: getProp(o, 'wall', 'modern'),
      x: o.x,
      y: o.y,
      width: o.width,
      height: o.height,
    }));
}

/** Smallest area containing the point (passages win over the rooms they overlap). */
export function roomAt(rooms: RoomArea[], x: number, y: number): RoomArea | undefined {
  let best: RoomArea | undefined;
  for (const r of rooms) {
    if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) {
      if (!best || r.width * r.height < best.width * best.height) best = r;
    }
  }
  return best;
}

/** Smallest area of one kind containing the point (e.g. the room you are in, ignoring zones). */
export function areaAt(rooms: RoomArea[], x: number, y: number, kind: RoomArea['kind']): RoomArea | undefined {
  return roomAt(
    rooms.filter((r) => r.kind === kind),
    x,
    y,
  );
}

export function getPlacedProps(map: TiledMap): PlacedProp[] {
  const out: PlacedProp[] = [];
  for (const o of objects(map, 'prop')) {
    const props = propsOf(o);
    const key = String(props.prop ?? '');
    const def = PROP_CATALOG[key];
    if (!def) continue; // unknown prop key: ignored (client logs it)
    const interactProp = props.interact;
    const interact =
      interactProp === 'none' ? null : ((interactProp as InteractKind | undefined) ?? def.interact ?? null);
    out.push({
      id: String(props.id ?? (o.name || `prop-${o.id}`)),
      prop: key,
      def,
      x: o.x,
      y: o.y,
      interact,
      title: String(props.title ?? ''),
      description: String(props.description ?? ''),
      locked: props.locked === true,
      props,
    });
  }
  return out;
}

export function getLights(map: TiledMap): LightDef[] {
  return objects(map, 'light').map((o) => ({
    x: o.x,
    y: o.y,
    radius: Number(getProp(o, 'radius', 160)),
    intensity: Number(getProp(o, 'intensity', 1)),
    color: parseInt(String(getProp(o, 'color', '#ffd89a')).replace('#', ''), 16),
  }));
}

/** Collision box of a placed prop, or null if it doesn't block. */
export function propCollider(p: PlacedProp): Rect | null {
  const fp = p.locked ? p.def.lockedFootprint ?? p.def.footprint : p.def.footprint;
  if (!fp) return null;
  if (p.def.layer === 'wall' && !p.locked) return null;
  return { x: p.x - fp[0] / 2, y: p.y - fp[1], w: fp[0], h: fp[1] + (p.def.frontPad ?? 0) };
}

/**
 * Short fingerprint of what movement depends on (size + walls + objects' solid boxes). The
 * server sends it on join: a page built from another map version must be reloaded, or
 * its predicted walls disagree with the server's (the player gets pushed back).
 */
export function mapFingerprint(map: TiledMap): string {
  let h = 0x811c9dc5;
  const add = (n: number) => {
    h ^= n & 0xffff;
    h = Math.imul(h, 0x01000193);
    h ^= n >>> 16;
    h = Math.imul(h, 0x01000193);
  };
  add(map.width);
  add(map.height);
  for (const v of getTileLayer(map, 'collision')?.data ?? []) add(v);
  // the solid boxes of the placed objects (positions and catalogue sizes)
  for (const p of getPlacedProps(map)) {
    const r = propCollider(p);
    if (!r) continue;
    add(Math.round(r.x));
    add(Math.round(r.y));
    add(Math.round(r.w));
    add(Math.round(r.h));
  }
  return (h >>> 0).toString(36);
}

export function buildCollisionGrid(map: TiledMap): CollisionGrid {
  const layer = getTileLayer(map, 'collision');
  if (!layer) throw new Error('Map has no "collision" tile layer');
  const solid = new Uint8Array(map.width * map.height);
  for (let i = 0; i < solid.length; i++) solid[i] = layer.data[i] ? 1 : 0;
  const rects: Rect[] = [];
  for (const p of getPlacedProps(map)) {
    const r = propCollider(p);
    if (r) rects.push(r);
  }
  return { width: map.width, height: map.height, tileSize: map.tilewidth, solid, rects };
}
