# CLAUDE.md: project brief and status (read this first)

Several teammates work on this repo, each with their own Claude session, during the Nuit de l'Info 2026 (one night; deadline ~08:00).
**Keep the "Status" section below up to date in every commit that finishes or changes a milestone.**

## Project: "Le Musée qui s'efface"

National theme: we came back from 2046 and must build a museum of humanity's achievements from 2006–2046 (inventions, discoveries, human adventures), with themed rooms, guided tours, and permanent and temporary exhibitions. The twist: our memories of the future are fading and time is running out. The museum must be open and accessible to as many people as possible.

Our answer is a top-down 2D multiplayer game, played in real time in the browser. It has the feel of classic top-down adventure games, but **100% original art and names**: no Nintendo or other third-party assets, characters or names.

## Tech stack (do not add frameworks without asking the team)

- npm workspaces monorepo: `client/`, `server/`, `shared/`. TypeScript everywhere.
- Client: Vite + Phaser 3. Server: Node.js + Socket.IO, server-authoritative.
- Maps: Tiled JSON (`shared/maps/museum.tmj`), read by the client (rendering) and the server (collisions).
- `shared/`: types, constants (tile size, speed, tick rate), Tiled helpers, deterministic movement physics, and (from M2) message definitions.

## Milestones (stop after each one, test with 2 browser windows, then commit)

**M1: Solo movement.** DONE
40x30 map with 16 px tiles: floor, walls, collision layer, objects (spawns, exhibits), rooms layer. Movement with arrows, WASD or ZQSD in 4 facings (diagonal movement allowed). Wall collisions, camera follow, pixel-art scaling.

**M2: Multiplayer.** DONE
- Start screen with a nickname. Players see each other move in real time.
- Server-authoritative: the client sends inputs, the server simulates at 20 ticks/s and broadcasts snapshots.
- Client-side prediction for the local player, interpolation for other players.
- Clean join, leave and disconnect handling. Nickname shown above each player.
- Server-side validation: max speed, input rate limit, nickname length and content sanitized.
- How it works: the client samples input at the fixed 60 Hz step (`SIM_DT`) and sends `{seq, k}` commands (`k` is a bitmask; idle steps are not sent). The server (`server/src/game.ts`) validates them, rate-limits with a token bucket (110 % of the sim rate), applies at most 6 per 20 Hz tick with the shared `applyInput()`, and puts the last applied `seq` for each player in its snapshots. The client (`GameScene.reconcile`) resets to the server position and replays its unacked inputs. Remote players (`RemotePlayer`) are drawn 100 ms in the past and interpolated between snapshots.
- Protocol: `shared/src/protocol.ts` (events, types, `sanitizeNickname`). `Network` (client) keeps the player list and rejoins automatically after a reconnect.
- Hosting: `npm run host` builds the client, and the server serves it plus Socket.IO on one port (3000). In dev, Vite on 5173 proxies `/socket.io` to 3000. Tunnel and WSL LAN steps are in README.md.

**M3: Museum gameplay.** TODO
- `shared/data/exhibits.json` (id, title, year, room, inventor, short story, image path, memory level 0–100) with 6 placeholder exhibits. The ids already exist in the map: solar-paint, fusion-spark, crispr-cure, mars-landing, orbital-garden, memory-hat.
- Walk near an exhibit and press E or Space to open a readable panel. The panel is an HTML overlay in `#ui` (not canvas text). Esc closes it.
- Themed rooms connected by doors (already in the map): lobby, energy, health, space, crazy inventions.
- Fading memory: each exhibit's memory level slowly decreases on the server, and goes back up the more players look at it. The sprite gets blurry or greyed out as memory drops. The state is shared by all players.
- Chat: Enter to type, a bubble above the player for 5 s, sanitized and rate-limited.

**M4: Polish and deploy.** TODO
- Minimap or room name on screen, sound on/off toggle.
- Accessibility: full keyboard play, readable font sizes, a high-contrast toggle, and a plain HTML page `/collection` listing all exhibits (for people who can't play the game).
- `npm run dev` starts both the client and the server.
- Production build: the Node server also serves the built client on one port, ready for Render or Railway. The steps go in README.md.

## Architecture rules

- Game logic in `shared/` is reused by the server (truth) and the client (prediction). Keep `shared/src/physics.ts` pure and deterministic.
- All art goes through `client/src/assets/manifest.ts`, with files in `client/public/assets/`. The format is documented in `ART_GUIDE.md`.
- Keep a stub module `server/src/integrations/zernio.ts` with `announceExhibit` and `getEngagement` and no real calls yet. The Zernio social API comes later. API keys go only in server-side `.env`, never in the client. Provide `.env.example`.
- Log server errors with timestamps and context (there's a logs challenge later).
- Prefer working code over perfect code.

## Status (update me)

- Last completed: **M2** (multiplayer + hosting), tested with 2 headless Chromium players, in dev mode and single-port host mode.
- Next: **M3** (exhibits data, interaction panel, fading memory, chat). Add new socket events to `shared/src/protocol.ts` first.
- The server is run with `tsx` (no compile step), in dev and in prod.
- Known notes:
  - npm installed TypeScript 7 and Vite 8, and both work. If an editor has trouble, pin `typescript@^5`.
  - `tools/generate-assets.mjs` never overwrites existing PNGs or the map without `--force`.

## Useful commands

```bash
npm install
npm run dev          # server :3000 + client http://localhost:5173
npm run host         # build + single-port server for other players (http://localhost:3000)
npm run typecheck
npm run build
npm run gen:assets   # placeholder art and map, non-destructive
```

## Team workflow

- Pull before you start (`git pull --rebase`). Make small commits and push often.
- Avoid two people editing `shared/maps/museum.tmj` at the same time: JSON map merges are painful. Say it in the team chat before you touch it.
- Artists only touch `client/public/assets/` and `client/src/assets/manifest.ts`.
