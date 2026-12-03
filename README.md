# Le Musée qui s'efface

Nuit de l'Info 2026. A top-down 2D multiplayer game: visitors from 2046 walk through a museum of humanity's achievements from 2006–2046 while their memories of it fade.

## Stack

- npm workspaces monorepo: `client/` (Vite + Phaser 3), `server/` (Node + Socket.IO, from M2), `shared/` (types, constants, movement physics, map, data)
- Map: Tiled JSON (`shared/maps/museum.tmj`), read by the client and the server
- Art: `client/public/assets/` + `client/src/assets/manifest.ts` (see [ART_GUIDE.md](ART_GUIDE.md))

## Run in dev

```bash
npm install
npm run dev          # http://localhost:5173
```

Other commands:

```bash
npm run typecheck    # TypeScript check for all packages
npm run build        # production build of the client
npm run gen:assets   # regenerate missing placeholder art / map (never overwrites; --force does)
```

## Controls

| Action | Keys |
|---|---|
| Move | Arrows, WASD (QWERTY), ZQSD (AZERTY) |
| Debug: show collisions | ` or F2 |

## Milestones

- [x] **M1** Solo movement: Tiled map, collisions, camera, pixel-art scaling
- [ ] **M2** Multiplayer: nickname, server-authoritative at 20 Hz, prediction + interpolation
- [ ] **M3** Exhibits, themed rooms, fading memory, chat
- [ ] **M4** HUD, accessibility, `/collection`, production deploy
