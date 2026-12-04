# CLAUDE.md: project brief and status (read this first)

Several teammates work on this repo, each with their own Claude session, during the Nuit de l'Info 2026 (one night; deadline ~08:00).
**Keep the "Status" section below up to date in every commit that finishes or changes a milestone.**

## Project: "Musée 2046 — Le futur est devenu notre histoire"

National theme: we came back from 2046 and must build a museum of humanity's achievements from 2006–2046 (inventions, discoveries, human adventures), with themed rooms, guided tours, and permanent and temporary exhibitions. The museum must be open and accessible to as many people as possible.

Our answer is a multiplayer **3D cartoon museum** (with a 2D light mode), played in real time in the browser. The full team brief ("PROJET — MUSÉE 2046") was validated on 2026-12-03 with these decisions (the plan doc, with architecture, journeys and decisions, lives in the team's Claude Doc: https://claude.ai/artifact/8rVkafQXPSiYFdo5rKMHdU):
- **Story (D1):** AI's drawbacks (2020–2029) led humanity to a responsible "partner AI" (2030), then 15 years of inventions told by the museum. Slogan « Le futur est devenu notre histoire. » The old "fading memory" idea stays as a *light* mechanic: exhibits fade and activities restore them for everyone (Lot 3).
- **Spaces:** Hall d'accueil (intro, interactive timeline, two counters) → Technologie & Progrès humain (BioPrint 24, DreamVision, Animalink, MemoTaste) · Nature & Grandes Découvertes (forest → observation station → ocean: dodo 2037, natural hybrids, Bermuda giant) · Renaissance & Avancées culturelles (languages revived by a video game, Miaou-Pop) with the calm memorial garden « L'héritage des vies » behind it.
- **Two ways to visit:** *Discovery Tour* (guided, no competition) and *Mission 2046* (groups of 1–4, missions, XP, skills, leaderboards, 2v2 duels if time allows). One shared museum; groups are a layer on top (D3).
- **Fully distinct rooms (D10):** each space has its own palette and materials. No generic neon futurism.
- **No accounts (D7):** an anonymous visitor token (server-issued, kept in localStorage) + a JSON store on the server.
- **Content is data:** all texts live in `shared/content/*.json` (editable without code, checked by `npm run content:check`). Claude drafts the exhibit texts, marked as drafts for the narrative team (D8). French first (D11).
- **Honesty rule (from the brief):** never present a feature as working when it is not. Placeholders say so on screen ("en préparation", "bientôt").

**Art direction (v3, 3D, branch `feature/3d` until the team validates it):**
- Real-time 3D (three.js), stylised shapes with realistic light: PBR materials, soft shadows, ambient occlusion, bloom on screens and lamps, a vignette. Fixed elevated three-quarter camera, north up (like the map), zoom with the mouse wheel or + / −.
- Cutaway "dollhouse" architecture (no ceilings): walls are extruded from the collision layer; walls on the camera side (a floor just north of them) are cut low so they never hide visitors; light rims outline the wall tops.
- Each space has its own procedural floor/wall materials (`client/src/three/textures.ts`), light colours (map `light` objects) and ambient particles / walk-through grass (`three/ambience.ts`).
- The 2D light mode (`?2d`, or the help box button) keeps the v2 look: stylised hand-drawn 2D cartoon, thick outlines, cel shading.
- Base palette: `#142635` midnight, `#28605C` green, `#C5A05B` gold, `#E9DEC8` marble, `#793D49` burgundy. Room accents: tech mint `#3fae98`, nature green `#4d9a4f`, culture terracotta `#b5542d`, garden lavender `#9b84cf`.
- The readability and room/corridor architecture are inspired by Among Us, but the visual identity is **100% original**: never copy Among Us characters or any other game's assets.

**Characters:** original round "mochi" visitors with accessories (3D: `three/mochi.ts`, same 6 accessories as the 2D sheets).

**Narrative hooks:** the story team plugs into `client/src/interactions/registry.ts`; the hall itself is wired that way (`interactions/museum.ts`). Keep the world configurable (map data, prop catalogue, content JSON).

## Tech stack (do not add frameworks without asking the team)

- npm workspaces monorepo: `client/`, `server/`, `shared/`. TypeScript everywhere.
- Client: Vite + three.js (3D view, default; added 2026-12-04 at the user's request, on branch `feature/3d`) + Phaser 3 (2D light mode, loaded only when chosen). Server: Node.js + Socket.IO, server-authoritative (unchanged by the 3D view).
- Maps: Tiled JSON (`shared/maps/museum.tmj`), read by the client (rendering) and the server (collisions).
- `shared/`: types, constants (tile size, speed, tick rate), Tiled helpers, deterministic movement physics, and (from M2) message definitions.

## Milestones (stop after each one, test with 2 browser windows, then commit)

**M1: Solo movement.** DONE
Movement with arrows, WASD or ZQSD in 4 facings (diagonal movement allowed), wall collisions, camera follow. The map is now 60x45 with 32 px tiles; pixel art was replaced by the v2 art direction.

**M2: Multiplayer.** DONE
- Start screen with a nickname. Players see each other move in real time.
- Server-authoritative: the client sends inputs, the server simulates at 20 ticks/s and broadcasts snapshots.
- Client-side prediction for the local player, interpolation for other players.
- Clean join, leave and disconnect handling. Nickname shown above each player.
- Server-side validation: max speed, input rate limit, nickname length and content sanitized.
- How it works: the client samples input at the fixed 60 Hz step (`SIM_DT`) and sends `{seq, k}` commands (`k` is a bitmask; idle steps are not sent). The server (`server/src/game.ts`) validates them, rate-limits with a token bucket (110 % of the sim rate), applies at most 6 per 20 Hz tick with the shared `applyInput()`, and puts the last applied `seq` for each player in its snapshots. The client (`GameScene.reconcile`) resets to the server position and replays its unacked inputs. Remote players (`RemotePlayer`) are drawn 100 ms in the past and interpolated between snapshots.
- Protocol: `shared/src/protocol.ts` (events, types, `sanitizeNickname`). `Network` (client) keeps the player list and rejoins automatically after a reconnect.
- Hosting: `npm run host` builds the client, and the server serves it plus Socket.IO on one port (3000). In dev, Vite on 5173 proxies `/socket.io` to 3000. `CLIENT_DIST` overrides the folder the server serves. Tunnel and WSL LAN steps are in README.md. Always online: `Dockerfile` (server + client, `/data` volume) on a long-running host; the client can also be on Vercel (`vercel.json`, `VITE_GAME_SERVER_URL` at build, `CORS_ORIGINS` on the server). The game server itself cannot run on Vercel (README "Always online").

**Musée 2046 plan** (replaces the old M3/M4; validate each lot with 2 browsers, then commit + push)

**Lot 1: foundations + new hall.** DONE (2026-12-03, 23:10)
- Content as data: `shared/content/museum.json` (name, slogan, intro, modes, texts), `rooms.json`, `timeline.json`; types and `validateContent()` in `shared/src/content.ts`; `npm run content:check`. The server logs content problems at startup.
- Visitor token: `JoinRequest {nickname, token?}`, `Welcome.visitor {id, token, returning, visits}`, `sanitizeToken`. Server: `server/src/visitors.ts` (JSON file `DATA_DIR/visitors.json`, default `server/data/`, gitignored, atomic writes, capped at 20 000). Client: `Network` stores the token in localStorage `musee.visitor`.
- New map 70×47 (`tools/art/map.mjs`): hall in the centre, airlocks ("sas") to Tech (west), Nature (north, 3 zones) and Culture (east), garden behind Culture. Rooms layer has a new kind `zone` (part of a room with its own floor/wall; its `roomId` is the room's). `areaAt(rooms, x, y, kind)` in `shared/src/tiled.ts`.
- 8 floor + 8 wall styles (`tools/art/surfaces.mjs`), 16 new props (`tools/art/props-2046.mjs`): counters, info desk, timeline wall, leaderboard screen (shows "BIENTÔT"), hourglass sculpture, slogan in the floor, meeting point, modern bench/planter, portal to Nature, 4 signposts, "salle en préparation" easel.
- Client: intro (4 tableaux + welcome, skippable, auto on first visit, replay from H or the welcome desk) `ui/Intro.ts`; interactive timeline `ui/Timeline.ts` (← →, room colours, filiation); hall handlers `interactions/museum.ts`; rich panels (list, note, action buttons) and one modal slot in `ui/Hud.ts`; room + zone titles from content.
- Rooms are intentionally empty (easel "en préparation"); counters present both modes and say registration is not open yet.

**Lot 2: modes + groups.** TODO (next)
- Counter registration for real: choose Discovery Tour / Mission 2046, create / list / join groups (max 4), a lobby, leave/disconnect handling, incomplete groups. New socket events in `shared/src/protocol.ts` first; server module `server/src/groups.ts`.
- Virtual guide NPC for Discovery Tour (D4). XP and levels in the visitor store (D7).

**Lot 3: rooms + exhibits.** IN PROGRESS. The team asked for the rooms before Lot 2 (2026-12-04, 03:00): room by room, no ticketing, groups or game features without their validation.
- **Room 1, Technology & Human Progress: DONE** (branch `feature/3d`). 4 labs around a "Galerie des inventions": BioPrint 24 (2031), DreamVision (2033), Animalink (2035), MemoTaste (2041). Each has its own floor/wall (`medlab`, `dreamlab`, `vetlab`, `tastelab`), light, Web Audio ambience and 6 exhibits (24 in all).
- Exhibit system (shared by every room): texts in `shared/content/exhibits.json` (`zones` + `exhibits`: label of 2–4 sentences, items, steps, document, action, visual, objectives, `draft`). Map props carry `exhibit` (+ `item`) properties; `npm run content:check` cross-checks the map. Client: `exhibits/ExhibitUi.ts` (side panel, zone panel, room plan), `exhibits/discovery.ts` (discovered state, localStorage), `exhibits/events.ts` (panel → 3D model events), `exhibits/visuals.ts` (canvas animations), `exhibits/places.ts` (zone intro + ambience on entry), `audio/soundscape.ts`, `settings.ts` (sound, reduced motion). 3D models: `three/tech/*.ts` (all procedural); 2D mode shows labelled "maquette 2D" blocks.
- Navigation: lab doors (number, name, year; E = zone panel), plan lectern, **P** = room plan with "vous êtes ici", "Y aller", back to the room entrance, back to the hall. Server event `warp(waypoint)` (map objects of type `waypoint`, validated, 1/s max).
- Rooms done: Technology (branch feature/3d), garden (feature/3d_new), Nature with its activities (feature/nature). Next: Culture, same system (zones + exhibits + activities in JSON, models in `three/<room>/`).
- Still to do in Lot 3: fading memory (light), debate corner.

**Lot 4: activities.** TODO
- One activity per room (D5), skills/badges, leaderboard on the hall screen; 2v2 duel only if time is left.

**Freeze (before 07:30):** high-contrast toggle, sound on/off (done: V or the speaker button, plus "reduce animations"), `/collection` plain HTML page, chat if time, stable deploy (Render/Railway, D12).

## Architecture rules

- Game logic in `shared/` is reused by the server (truth) and the client (prediction). Keep `shared/src/physics.ts` pure and deterministic.
- All art goes through `client/src/assets/manifest.ts`, with files in `client/public/assets/`. The format is documented in `ART_GUIDE.md`.
- `server/src/integrations/zernio.ts` talks to the Zernio API for real since 2026-12-04 (`publishImage`, `announceExhibit`); `getEngagement` is still not implemented (returns 0, says so in the log). API keys go only in server-side `.env`, never in the client, never committed. Keep `.env.example` up to date.
- Log server errors with timestamps and context (there's a logs challenge later).
- Texts belong in `shared/content/*.json`, not in code. Insert them with `textContent` (never `innerHTML`). Run `npm run content:check` after editing.
- New interactive behaviour goes through `onInteract()` (registry), not into `GameScene` / `Game3D`.
- Two views, one game: `client/src/three/Game3D.ts` (3D) and `scenes/GameScene.ts` (2D) share the network code, prediction, HUD, panels, intro, timeline and narrative hooks. `main.ts` picks the view (`renderMode.ts`: `?2d` / `?3d`, saved choice, WebGL 2 support) and falls back to 2D if WebGL fails.
- 3D props: add a builder to `MODELS` in `client/src/three/props.ts` (local frame: origin = the prop's map point, +z = south/front; floor props stand on their footprint, wall props hang on the wall face). A prop without a model shows its 2D art as a cut-out, so the artists' files keep working in 3D. Prop texts come from `shared/content/*.json`.
- Honesty: anything not implemented must say so on screen.
- Prefer working code over perfect code.

## Status (update me)

- **3D view (2026-12-04, 02:00), merged into `main` at 06:50 with the user's go-ahead** (with the rooms, photo sharing, sound effects and deployment files). Tested with headless Chromium (software GL, 2 players): intro, every hall interaction, all 6 rooms and zones reachable with the right titles, remote sync exact, no console errors. Software GL runs at 2–6 fps, so the automatic check switches it to light quality; real GPUs are far faster. Keys: G = graphics quality (high / light, saved), L = even lighting, wheel / + / − = zoom.
- Lot 1 (first on `main`): **Musée 2046, Lot 1** (see the plan above). Tested with headless Chromium, 2 players on a local server: intro on first visit only, token kept across reloads, all 14 hall/room interactions, 6 room/zone titles, remote player sync, no console errors. `mapcheck`: every room and interactable reachable.
- **Branch `feature/3d` (2026-12-04, 04:00): Lot 3, room 1 (Technology) built.** Tested with headless Chromium: all 24 exhibits open from their spot with the right cartel and panel, actions and steps run (printer, dream projection, animal translation, MemoTaste reconstruction), 4 lab door panels, plan lectern, P → room entrance and → hall warps, sound/animation buttons saved, 2D placeholders, no console errors. **The map changed** (Tech room rebuilt, H = 50): tell the team chat before anyone edits `museum.tmj`.
- **Hall (2026-12-04, 04:30):** the team's fresco of humanity (`client/public/assets/props/hall_fresco.jpg`, prop `hall_fresco`, texts `museum.json` → `fresco`) hangs on the north wall, left of the Nature portal; the 2006–2046 timeline moved to the right of the portal; the leaderboard placeholder is now a free-standing screen (`leaderboard_kiosk`, same id `hall-leaderboard`) next to the Mission counter.
- **Map version check:** the server sends `Welcome.mapVersion` (`mapFingerprint()`: walls + placed objects). A page built from another map shows a "reload" banner instead of fighting the server's collisions (symptom before: "I can't enter a room" after a server update with an old tab open).
- **Tech room glitch fixes (2026-12-04, 05:00):** collision margins in front of floor exhibits (`frontPad` in the catalogue) so round visitors no longer sink into objects; lab door signs fade while a visitor stands behind them (`viewer` position in `three/tech/common.ts`, set by Game3D each frame); printer roof is an open frame; glass, steel, caps and implant glow toned down (no more white bloom blobs); matte partition rails; the light pool fades lamps out before handing them over (no popping); door prompts show the lab name; panels hide the prompt/cartel underneath; minimap title no longer runs under the M hint.
- **Memorial garden « L'héritage des vies » (2026-12-04, 05:00): built** (asked by the user, following the plan doc: calm, water, evening light, no macabre symbol). 4 stelae against the north wall with a screen showing the portrait of a FICTIONAL life (Inès Belkacem, Samuel Okoro, Odette Marchal, Tavita Faleolo), its unfinished project and who took it up (steps "Le relais"), the message stone at the entrance (walkable), the consent charter (2044), a reflecting pool, trees, lanterns, lights. Texts: `exhibits.json` zone `heritage` (drafts). Portraits: original SVG illustrations from `tools/art/garden-portraits.mjs` → `client/public/assets/garden/` (artists can replace them, same names). New exhibit field `image {src, alt, caption}` (panel picture). 3D: `three/garden/index.ts`. 2D: "maquette 2D" placeholders for the stelae. Not done: the garden's collaborative activity (propose the next step of a project) and its sound ambience. **Map changed again.**
- **Branch `feature/nature` (2026-12-04, 05:50): Nature & Grandes Découvertes built, with its 4 activities** (asked by the user). Branched from `feature/3d_new`.
  - Zones (map areas now carry `zone`): **forest** (dodo, 2037): enclosure with 2 dodos + chick, tracks, feathers, tambalacoque seeds, ornithologists' camp, protection board; **station** (hybrids, 2040): compatibility wall screen, 4 specimen tanks (pizzly, narluga, coyloup, fictional morpho azur), identification desk, ethics board; **ocean** (Bermuda, 2043): big window with the creature's silhouette passing (~every 45 s, or on demand), sonar console, hydrophones (new `waves` visual), map of disappearances, expedition archives. 15 exhibits in `exhibits.json`; low rock partitions between zones (`NATURE_WALLS` in map.mjs, north half only).
  - **Activities** (`shared/content/activities.json`, engine `client/src/activities/ActivityUi.ts`): an exhibit with `activity: <id>` shows an "Activité" card in its panel. Kinds: `quiz` (one right answer per question, explained; wrong answers can be retried; local result "x/y du premier coup") and `dilemma` (no right answer, consequences of each choice). `clues` = exhibits to examine first; `reveal` = exhibit whose 3D model reacts at the end (dodos call, creature passes). Results stay in localStorage `musee.activities`: **no XP, skills or leaderboard** (still waiting for the team's validation). Activities: Retrouver le dodo (camp), Identifier les hybrides (identification desk), Trancher un dilemme (ethics board), Analyser les données de l'expédition (sonar).
  - Web Audio ambiences for forest, station, ocean and garden. 3D models: `three/nature/index.ts` (tree crowns fade when the visitor is behind them).
  - Tested (headless Chromium): every Nature exhibit opens from its spot, the 4 activities play to the end (wrong then right answers, dilemma consequences), results saved, window silhouette passes, no console errors; all interactables of the museum reachable. **Map changed** (Nature + 3 Tech exhibits moved 6 px north).
- **Photo souvenir + Instagram (branch `feature/nature`, 2026-12-04, 06:20)** (asked by the user). Camera button / **C** in 3D and 2D: `client/src/share/ShareUi.ts` composes a 1600×1000 JPEG (view + museum band; HUD and nicknames are not in the canvas) → download, or publish on **@back.to.menkeys2046** via `POST /api/share` (`server/src/share.ts`, `shared/src/share.ts`). The server writes the caption from content ids (`museum.json` → `share`), checks the visitor token, JPEG size, per-visitor cooldown, 20 s gap, daily cap, and logs everything to `DATA_DIR/shares.json`. After `publishNow`, it polls the post for up to 24 s for the Instagram link; if Instagram is still processing, the panel says "Envoyée !… dans quelques instants", not "Publiée". Env: `ZERNIO_API_KEY`, `ZERNIO_INSTAGRAM_USERNAME`, `ZERNIO_INSTAGRAM_ACCOUNT_ID`, `SHARE_MODE` (publish/draft), `SHARE_DRY_RUN`, `SHARE_DISABLED`, `SHARE_COOLDOWN_S`, `SHARE_GAP_S`, `SHARE_DAILY_CAP` (see `.env.example`; the real `.env` is on the host machine only). **Social agent** `tools/social-agent.ts` (`npm run social-agent`, Playwright, devDependency): a "Guide-bot 2046" visitor that walks to the next exhibit, takes the photo with the same button and publishes (same server checks). Tested: dry runs (UI + agent), then ONE real post approved by the user (https://www.instagram.com/p/Dgg7yOIjGVG/). The Zernio workspace has a second Instagram account: never post to it (the account id is pinned in `.env`).
- **Sound effects (branch `feature/sfx`, 2026-12-04, 06:40)** (asked by the user): `client/src/audio/sfx.ts`, synthesised with Web Audio like the ambiences (no files, no licence), through the Soundscape's output, so V mutes them. Footsteps every 40 px whose sound follows the floor (stone, leaves in the forest, gravel in the garden, metal grating in the station/ocean, carpet in DreamVision), one bump when walking into a wall, glow tick when an exhibit/door becomes active, panel open/close, page turns (intro, timeline), airlock + bell when entering another room (not after a teleport), teleport shimmer, camera shutter, quiz right/wrong, publish success/error, a soft chime when another visitor arrives or leaves. `window.sfxPlayed` counts them (tests). Tested headless: every effect fires once per event, peaks 0.02–0.035 (ambience 0.012), nothing plays with sound off.
- **Deployment (branch `feature/vercel`, 2026-12-04, 06:50)** (asked by the user: "Vercel, always online"): `Dockerfile` + `.dockerignore` (node 22, npm ci, content check, client build, prune, non-root, `/data` volume, healthcheck on `/health`); `vercel.json` (client only; `tools/vercel-check.mjs` stops the build without an https `VITE_GAME_SERVER_URL`); `client/src/net/server.ts` (`GAME_SERVER`, `serverUrl()` used by Network and ShareUi); `server/src/cors.ts` (`CORS_ORIGINS`, globs, OPTIONS preflight, Socket.IO polling CORS). Tested: image built and run, cross-origin page with 3 players + photo panel, foreign origin refused. NOT deployed: no Vercel/Render login in this session; the user connects the repo (README "Always online").
- Next: Culture room (languages, Miaou-Pop) with its activities; garden activity (collaborative, non-scored). Lot 2 (counters, groups) only after the team validates.
- The game loop uses `performance.now()` for its timestep. Phaser's smoothed `delta` caused slow motion at low FPS, so don't go back to it.
- The server is run with `tsx` (no compile step), in dev and in prod.
- Known notes:
  - npm installed TypeScript 7 and Vite 8, and both work. If an editor has trouble, pin `typescript@^5`.
  - `tools/generate-assets.mjs` never overwrites existing art or the map without `--force` / `--force-map`. The generator is deterministic: `--force` on untouched files changes nothing.
  - SVG art: an attribute must never appear twice in one element (invalid XML: the browser draws the image only up to the error). The `label()` helper in `props-2046.mjs` handles font overrides.
  - The old classic props (columns, paintings, sarcophagus…) are still generated and loaded, for reuse in room décors.
  - Phaser keyboard capture (`controls.ts`, 2D) calls preventDefault on movement letters: a future chat input must disable it while typing. The 3D `three/keyboard.ts` already ignores keys typed in text fields.
  - 3D model animations must be time-based, never "x += (target - x) * 0.1" per frame (software GL runs at 2–6 fps): use `approach()` / `clock()` from `three/tech/common.ts`. Materials a model animates itself (glow, clipping planes) need `userData.keep = true`, or the focus highlight clones and freezes them.
  - 3D: point lights come from a fixed pool given to the lamps nearest the camera (changing the light count recompiles shaders). The map's `light` objects keep working as-is.

## Useful commands

```bash
npm install
npm run dev          # server :3000 + client http://localhost:5173
npm run host         # build + single-port server for other players (http://localhost:3000)
npm run typecheck
npm run content:check  # validate shared/content/*.json (texts, rooms, timeline)
npm run build
npm run gen:assets   # placeholder art and map, non-destructive
```

## Team workflow

- Pull before you start (`git pull --rebase`). Make small commits and push often.
- Avoid two people editing `shared/maps/museum.tmj` at the same time: JSON map merges are painful. Say it in the team chat before you touch it.
- Artists only touch `client/public/assets/` and `client/src/assets/manifest.ts`.
- Don't run `gen:assets --force` / `--force-map` once artists or level designers have replaced files: it overwrites them.
