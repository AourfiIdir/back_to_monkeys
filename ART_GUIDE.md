# Art guide: replacing the placeholder graphics

> **3D view (default since branch `feature/3d`).** The 3D museum builds its floors, walls, visitors and the hall's props in code (`client/src/three/`: `textures.ts`, `mochi.ts`, `props.ts`). The 2D files below are still used: by the **2D light mode** (`?2d`), and **in 3D for every prop that has no 3D model yet**, shown as a cut-out standing in the room (wall art hangs on the wall, decals lie on the floor). So a new exhibit drawn here appears in both views; a developer can give it a 3D model later in `three/props.ts`.

**Style (2D files):** stylised, hand-drawn 2D cartoon in a 2.5D look, with a fixed elevated three-quarter top-down camera. Use thick clean outlines (dark navy `#101d28`) and soft cel shading (light from the top-left). Show visible wall faces and object depth. No ceilings, no pixel art, no photorealism, no 3D renders. Everything must be original.

**Palette:**

| | |
|---|---|
| Midnight blue | `#142635` |
| Deep museum green | `#28605C` |
| Antique gold | `#C5A05B` |
| Warm marble | `#E9DEC8` |
| Burgundy | `#793D49` |

Everything the game draws is listed in **one file**, [`client/src/assets/manifest.ts`](client/src/assets/manifest.ts). Files go in **`client/public/assets/`**. **SVG or PNG** both work.

## Units: world pixels

All sizes are in **world pixels: 1 floor tile = 32 px**. A character is about 40×52. The file's own resolution doesn't matter:
- **SVG** files are rasterised at 3× (`ART_SCALE`), so they stay sharp.
- **PNG** files: export at **3× the world size** (for example a 40×124 column becomes a 120×372 PNG), then put the **world size** in the manifest.

Replacing a placeholder:
- **Same file name and same world size:** drop the file in. Nothing else to do.
- **Different name, format or size:** override the entry in `manifest.ts`.

To reload, refresh the browser (`npm run dev` hot-reloads).

## Layers (drawn in this order)

1. **Floors:** `assets/floors/<style>.svg`. Tileable 64×64 patterns. Each room picks a style in the map.
2. **Decals:** flat on the floor (rugs).
3. **Contact shadows:** `walls/contact-shadow.svg`, at the foot of the walls.
4. **Y-sorted world:** wall faces, props and characters, sorted by the line where they touch the floor. This is what lets players walk in front of and behind objects.
5. **Lighting:** a darkness layer plus warm glows, computed from the lights in the map. **Don't paint lighting into the art**, apart from soft shading.
6. **HTML interface:** HUD, panels, minimap.

## 1. Floors: `assets/floors/<style>.svg`

64×64, must tile seamlessly in both directions. Current styles:

Each space has its own palette and material (Musée 2046, "fully distinct rooms"):

| Style | Used for |
|---|---|
| `terrazzo` | hall d'accueil (warm pale terrazzo, brass joints) |
| `labtile` | Technologie & Progrès humain (clean lab tiles, mint studs) |
| `moss` | Nature, forest zone |
| `deck` | Nature, observation station zone (boardwalk) |
| `ocean` | Nature, ocean zone (deep blue, caustics) |
| `culture` | Renaissance & Avancées culturelles (terracotta, geometric inlays) |
| `garden` | Jardin de mémoire — L'héritage des vies (grass, stepping stones) |
| `sas` | airlocks between spaces |

To add a style, add the file and use its name in the map. For the generated placeholders, edit `tools/art/surfaces.mjs`; the floor and wall lists in `generated.ts` follow it.

## 2. Walls: `assets/walls/`

- **`<style>.svg`, the wall face:** 32 wide × 64 tall (two tiles high), tiles **horizontally**. The top edge meets the wall top; the bottom edge meets the floor. Current styles: `modern` (hall), `lab`, `foliage` (forest), `station`, `aquarium` (ocean), `culture`, `garden`, `sas`.
- **`cap.svg`, the wall top seen from above:** 32×32, seamless. It's dark because it's a cutaway (no ceilings).
- **`contact-shadow.svg`:** 32×24, a vertical gradient on the floor.

The game builds walls **automatically from the collision layer**:
- A wall tile with floor directly below it shows a face.
- The other wall tiles show caps.

So when level designers edit walls in Tiled, the art follows.

## 3. Characters: `assets/characters/`

Every character sheet uses the **same grid**:

```
            col 0     col 1     col 2     col 3
row 0  ->   down-0    down-1    down-2    down-3
row 1  ->   left-0    left-1    left-2    left-3
row 2  ->   right-0   right-1   right-2   right-3
row 3  ->   up-0      up-1      up-2      up-3
```

- **Frame: 40×52 world px.** The feet touch the floor at y = 49 (`anchorY` ≈ 0.94).
- **Column 0 is the idle pose.** Columns 1 to 3 are the walk cycle, played at 8 fps.

The character is drawn in layers that use the same frame:

| File | Content | Notes |
|---|---|---|
| `body.svg` | Rounded body, feet, arms | **Draw it light grey/white**: it is **tinted** with the player's colour. The dark outline stays dark. |
| `face.svg` | Eyes, cheeks, mouth | Not tinted. The `up` row is empty (back of the head). |
| `acc-0.svg` … `acc-5.svg` | One accessory each | Explorer hat, beret, top hat, scarf, glasses + bow tie, sprout. Not tinted. The server gives each player one. |
| `shadow.svg` | Soft ellipse under the feet | 32×12 |

To add accessories, add files, raise `PLAYER_LOOKS` in `shared/src/constants.ts`, and extend `accessories` in the manifest.

## 4. Props: `assets/props/<key>.svg`

Every object in the museum is a **prop** with a key (for example `column`, `sarcophagus`, `painting_sea`):
- **Gameplay data** lives in [`shared/src/propCatalog.ts`](shared/src/propCatalog.ts): collision footprint, whether it hangs on a wall, how you interact with it.
- **Art** lives in `MANIFEST.props[key]`: `{ url, width, height, anchorY }`.
- **`anchorY`** is the fraction of the height where the object touches the floor (its base line). For example, a column drawn 124 px tall whose base is at y = 116 has `anchorY = 116/124`. Leave room below the base for the soft shadow.

Other rules:
- **Wall-mounted props** (paintings, panels, lamps, signs): `anchorY` is the bottom of the art.
- **Locked doors** use `<key>_locked` art (for example `arch_2_locked`) if it exists.
- **Interactive props** get a **golden outline** automatically when the player is near. Don't draw it yourself.

Today's placeholder sizes are listed in `client/src/assets/generated.ts`, which is generated, so don't edit it; override entries in `manifest.ts` instead.

## 5. The map (for level designers)

- File: `shared/maps/museum.tmj` (Tiled JSON). Open it with [Tiled](https://www.mapeditor.org/) 1.10 or newer.
- The client (drawing) and the server (collisions) both read it.

| Layer | Type | Content |
|---|---|---|
| `collision` | tiles | Any tile = wall. Walls are drawn from this layer. |
| `rooms` | rectangles | type `room` (named area: its title appears on screen) or `passage`. Properties: `roomId`, `title`, `floor` (floor style), `wall` (style of the wall faces seen from this area). |
| `objects` | points | type `spawn`, `light` (`radius`, `intensity`, `color`) or `prop` (`prop` = catalogue key; optional `id`, `title`, `description`, `interact` (kind or `none`), `locked`, plus any custom property for the narrative team). |

- A prop's point is the **bottom-centre of its footprint**, where it touches the floor.
- In the game: **L** toggles the lighting, **M** the minimap.
- `npm run gen:assets` regenerates missing placeholders. `--force` overwrites the art; `--force-map` overwrites the map, **erasing Tiled edits**.

## 6. Hall fresco

`client/public/assets/props/hall_fresco.jpg` (2048×677, resized from the 3584×1184 original) is the fresco of humanity provided by the team on 2026-12-04. It is shown in 3D on the hall's north wall (model `hallFresco` in `three/props.ts`) and in 2D through `MANIFEST.props.hall_fresco`. **Note its author and licence here** before any public release.

## 7. Technology room (Lot 3): what is provisional, what we still need

Everything in the Technology room is **procedural**: three.js primitives and canvas textures (`client/src/three/tech/*.ts`, `three/textures.ts`), Web Audio synthesis (`client/src/audio/soundscape.ts`), and SVG surfaces from `tools/art/surfaces.mjs`. No external model, texture or sound file is used, so there is no licence to track yet. These are working stand-ins, not final art.

| Zone | Procedural today | Resources that would replace it |
|---|---|---|
| Gallery | lab doors, glass partitions, plan lectern | — (fine as is) |
| BioPrint 24 | printer with a heart printed layer by layer, 4 organ cases, cell bench, control screen, archives, limits panel | 3D models of the organs (heart, kidney, liver, lungs), a lab ambience sound (soft hum, pumps), a short "printing" video loop for the control screen |
| DreamVision | sleeping figure with a neural helmet, dream library, recording station, brain model, safe, notebook | brain and helmet models, 4 short dream videos (city, forest, childhood, ocean) to replace the canvas animations, a calm night ambience |
| Animalink | Pixel the cat and Biscuit the dog (simple round shapes), implant, translation station, archives, vet desk, charter | rigged cat and dog models with idle/happy animations, recorded animal sounds (purr, meow, bark), an implant model |
| MemoTaste | reconstruction machine, the three dishes, sensory helmet, flavour library, dishes table, notebooks, screen | dish models (cake, chorba, galette), kitchen ambience (simmering, cutlery), a cosy music loop |
| 2D light mode | labelled coloured blocks marked "maquette 2D" | 2D art for each exhibit prop (`assets/props/<key>.svg`, keys `bp_*`, `dv_*`, `al_*`, `mt_*`) |

To plug in a real model: replace the builder in `client/src/three/tech/index.ts` (same local frame: origin = the prop's map point, +z = front/south, 1 unit = 1 tile). Keep the exhibit events (`listen()` in `three/tech/common.ts`) so the model still reacts to the panel. If you add files, note their source and licence next to them.
