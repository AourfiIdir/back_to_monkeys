import type { TiledMap } from '@museum/shared';
// The same .tmj file is read by the server (for collisions). Vite inlines it as text.
import museumRaw from '@museum/shared/maps/museum.tmj?raw';

export const MAP_KEY = 'museum';
export const MAP_DATA: TiledMap = JSON.parse(museumRaw) as TiledMap;
