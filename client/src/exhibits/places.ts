/**
 * Entering a room or a zone, the same in both views: big title, the zone's main text
 * (first time in this visit), and the ambient sound of the place.
 */
import { roomContent, zoneContent, type RoomArea } from '@museum/shared';
import { sfx } from '../audio/sfx';
import type { Soundscape } from '../audio/soundscape';
import type { Hud } from '../ui/Hud';

const introduced = new Set<string>();
let lastRoom: string | undefined;

export function enterArea(hud: Hud, sound: Soundscape, room: RoomArea, zone: RoomArea | undefined): void {
  hud.showRoom(roomContent(room.roomId)?.title ?? room.title, zone?.title);
  const zc = zoneContent(zone?.zone);
  if (zc && !introduced.has(zc.id)) {
    introduced.add(zc.id);
    hud.showZoneIntro(zc.title, `${zc.subtitle} · ${zc.year}`, zc.intro);
  }
  sound.setPlace(zone?.zone ?? room.roomId);
  if (lastRoom !== undefined && lastRoom !== room.roomId) sfx('enter');
  lastRoom = room.roomId;
}
