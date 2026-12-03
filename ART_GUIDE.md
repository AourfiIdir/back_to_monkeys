# Art guide: replacing the placeholder graphics

Everything the game draws is listed in **one file**:
[`client/src/assets/manifest.ts`](client/src/assets/manifest.ts).
Images live in **`client/public/assets/`**. To replace a graphic:

1. Export a PNG in the format below.
2. Put it in `client/public/assets/...`. Keep the same file name to replace a placeholder, or use a new name.
3. If you changed the name or the frame size, edit the matching entry in `manifest.ts`.
4. Reload the browser. `npm run dev` hot-reloads.

General rules:

- **Pixel art, 16×16 px grid.** The game scales by whole numbers (×2, ×3, ×4…) with no smoothing.
- PNG with transparency. No margins or spacing between frames.
- Use only original art. No assets taken from existing games.

---

## 1. Tileset: `assets/tiles/tileset.png`

- Tiles of **16×16 px**, **8 columns**, no spacing or margin. The placeholder is 128×64, which is 4 rows.
- The map refers to tiles **by position**, so keep each tile at the same index when you redraw it.
- To add new tiles, extend the image downwards (more rows) and update `imageheight` and `tilecount` in the map's tileset (Tiled does this for you).

| Index | (col,row) | Meaning                          |
|------:|-----------|----------------------------------|
| 0     | (0,0)     | Lobby floor                      |
| 1     | (1,0)     | Energy room floor                |
| 2     | (2,0)     | Health room floor                |
| 3     | (3,0)     | Space room floor                 |
| 4     | (4,0)     | Crazy inventions room floor      |
| 5     | (5,0)     | Door / threshold                 |
| 6     | (6,0)     | Wall, front face (seen from the room) |
| 7     | (7,0)     | Wall, top                        |
| 8     | (0,1)     | Exhibit pedestal                 |
| 9     | (1,1)     | Red carpet                       |
| 15    | (7,1)     | Collision marker (editor only, never drawn in the game) |

## 2. Characters: `assets/sprites/player.png`

A sprite sheet laid out as a grid:

```
            col 0     col 1     col 2     col 3
row 0  ->   down-0    down-1    down-2    down-3
row 1  ->   left-0    left-1    left-2    left-3
row 2  ->   right-0   right-1   right-2   right-3
row 3  ->   up-0      up-1      up-2      up-3
```

- **Rows = directions**, in this order: **down, left, right, up**.
- **Columns = walk animation frames**. **Column 0 is also the idle pose.**
- Placeholder frame size: **16×16**. Taller characters such as **16×24** or **16×32** work too: set `frameWidth` and `frameHeight` in the manifest.
- The **feet must touch the bottom edge of the frame**. The game aligns the bottom of the frame with the player's collision box, which is 10×8 px.
- In multiplayer each player gets a colour tint (`setTint`), which multiplies the colours. Draw in **light, fairly neutral colours** (whites and light greys) so the tint shows. If you prefer fixed colours, tell the devs and we'll turn tinting off.
- Want a different number of frames? Change `walkFrames` (number of columns) and `frameRate` in the manifest.

## 3. Exhibits: `assets/sprites/exhibit.png` and `assets/exhibits/*.png`

- Default exhibit: `assets/sprites/exhibit.png`, **16×16**. The object sits on its pedestal, with its bottom about 4 px above the bottom of the tile.
- Per-exhibit art: add a PNG (for example `assets/exhibits/solar-paint.png`) and register it in `MANIFEST.exhibits` under the **exhibit id** (the same id as in `shared/data/exhibits.json`):

  ```ts
  exhibits: {
    'solar-paint': { key: 'ex-solar-paint', url: 'assets/exhibits/solar-paint.png', frameWidth: 16, frameHeight: 16 },
  },
  ```

- Do not draw the "fading memory" effect (blur, grey). The game applies it automatically.

## 4. The map (for level designers)

- File: `shared/maps/museum.tmj` (Tiled JSON). Open it with [Tiled](https://www.mapeditor.org/) 1.10 or newer.
- The client (display) and the server (collisions) both read it.
- Required layers:
  - `floor` (tiles), drawn first
  - `walls` (tiles), drawn on top of the floor (walls, pedestals, decoration)
  - `collision` (tiles, hidden in the game): **any tile = solid**. Paint tile 15 (red X) wherever players must not walk.
  - `objects` (objects): points of type `spawn` (where players appear) and `exhibit` (custom property `exhibitId`)
  - `rooms` (objects): rectangles of type `room` (properties `roomId`, `title`)
- In the game, press **`** (backtick) or **F2** to show the collision overlay.
- `npm run gen:assets` regenerates the placeholders only if they are missing. `--force` overwrites everything, **your Tiled edits included**.
