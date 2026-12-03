/**
 * Minimal Tiled JSON (.tmj) types + helpers used by both client and server.
 *
 * Map conventions (see README "Editing the map"):
 *  - tile layers:  "floor", "walls" (drawn), "collision" (any non-zero tile = solid, hidden)
 *  - object layer "objects": points with type "spawn" or "exhibit" (property exhibitId)
 *  - object layer "rooms":   rectangles with type "room" (properties roomId, title)
 */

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

export interface CollisionGrid {
  width: number;
  height: number;
  tileSize: number;
  /** 1 = solid, row-major (index = ty * width + tx). */
  solid: Uint8Array;
}

export interface SpawnPoint {
  x: number;
  y: number;
}

export interface ExhibitPlacement {
  exhibitId: string;
  x: number;
  y: number;
}

export interface RoomArea {
  roomId: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getTileLayer(map: TiledMap, name: string): TiledTileLayer | undefined {
  return map.layers.find(
    (l): l is TiledTileLayer => l.type === 'tilelayer' && l.name === name,
  );
}

export function getObjectLayer(map: TiledMap, name: string): TiledObjectLayer | undefined {
  return map.layers.find(
    (l): l is TiledObjectLayer => l.type === 'objectgroup' && l.name === name,
  );
}

export function getProp<T extends TiledProperty['value']>(
  obj: TiledObject,
  name: string,
  fallback: T,
): T {
  const p = obj.properties?.find((pr) => pr.name === name);
  return p === undefined ? fallback : (p.value as T);
}

export function buildCollisionGrid(map: TiledMap): CollisionGrid {
  const layer = getTileLayer(map, 'collision');
  if (!layer) throw new Error('Map has no "collision" tile layer');
  const solid = new Uint8Array(map.width * map.height);
  for (let i = 0; i < solid.length; i++) solid[i] = layer.data[i] ? 1 : 0;
  return { width: map.width, height: map.height, tileSize: map.tilewidth, solid };
}

export function getSpawnPoints(map: TiledMap): SpawnPoint[] {
  const objs = getObjectLayer(map, 'objects')?.objects ?? [];
  const spawns = objs.filter((o) => o.type === 'spawn').map((o) => ({ x: o.x, y: o.y }));
  if (spawns.length === 0) {
    // Fallback: centre of the map, so a broken map is still playable.
    return [{ x: (map.width * map.tilewidth) / 2, y: (map.height * map.tileheight) / 2 }];
  }
  return spawns;
}

export function getExhibitPlacements(map: TiledMap): ExhibitPlacement[] {
  const objs = getObjectLayer(map, 'objects')?.objects ?? [];
  return objs
    .filter((o) => o.type === 'exhibit')
    .map((o) => ({ exhibitId: getProp(o, 'exhibitId', o.name), x: o.x, y: o.y }));
}

export function getRooms(map: TiledMap): RoomArea[] {
  const objs = getObjectLayer(map, 'rooms')?.objects ?? [];
  return objs
    .filter((o) => o.type === 'room')
    .map((o) => ({
      roomId: getProp(o, 'roomId', o.name),
      title: getProp(o, 'title', o.name),
      x: o.x,
      y: o.y,
      width: o.width,
      height: o.height,
    }));
}

export function roomAt(rooms: RoomArea[], x: number, y: number): RoomArea | undefined {
  return rooms.find((r) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height);
}
