# Le Musée qui s'efface

Nuit de l'Info 2026. A top-down 2D multiplayer game: visitors from 2046 walk through a museum of humanity's achievements from 2006–2046 while their memories of it fade.

## Stack

- npm workspaces monorepo: `client/` (Vite + Phaser 3), `server/` (Node + Socket.IO, run with tsx), `shared/` (types, constants, movement physics, map, data)
- Map: Tiled JSON (`shared/maps/museum.tmj`), read by the client and the server
- Art: `client/public/assets/` + `client/src/assets/manifest.ts` (see [ART_GUIDE.md](ART_GUIDE.md))

## Run in dev (for coding)

```bash
npm install
npm run dev          # server on :3000 + client on http://localhost:5173 (hot reload)
```

Open http://localhost:5173 in **two browser windows** and pick two nicknames: each window sees the other player move.

## Host a game for other people (from your computer)

```bash
npm run host         # builds the client, then serves game + server on ONE port: http://localhost:3000
```

Other players open the URL in their browser. How they reach your machine:

**A. Public link (works from anywhere, easiest, nothing to configure):** a Cloudflare quick tunnel (free, no account).
```bash
# once, inside WSL/Linux (installs outside the repo: don't commit this 40 MB binary):
mkdir -p ~/.local/bin
curl -L -o ~/.local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
chmod +x ~/.local/bin/cloudflared
# each time, in a second terminal while "npm run host" is running:
~/.local/bin/cloudflared tunnel --url http://localhost:3000
```
It prints a link like `https://something-random.trycloudflare.com`. Send it to the others. The link changes every time you restart the tunnel.

**B. Same Wi-Fi / LAN:** players open `http://<your-computer-IP>:3000`.
- Plain Linux/macOS: the server logs your network IPs at startup.
- **Windows + WSL2:** the IP that WSL prints (172.x) is *not* reachable from other machines. In an **admin PowerShell** on Windows:
  ```powershell
  wsl hostname -I        # first IP = <WSL_IP>
  netsh interface portproxy add v4tov4 listenport=3000 listenaddress=0.0.0.0 connectport=3000 connectaddress=<WSL_IP>
  New-NetFirewallRule -DisplayName "Musee 3000" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
  ipconfig               # your Windows Wi-Fi IPv4 = the address to share: http://<that-IP>:3000
  ```
  (The WSL IP changes after a reboot: rerun the `netsh` line. To undo: `netsh interface portproxy delete v4tov4 listenport=3000 listenaddress=0.0.0.0`.)
- Event/school Wi-Fi often blocks connections between devices ("client isolation"). If so, use option A.

Health check: `http://localhost:3000/health` gives the player count.

## Other commands

```bash
npm run typecheck    # TypeScript check for all packages
npm run build        # production build of the client (client/dist)
npm start            # run the server (serves client/dist if built); PORT env var to change the port
npm run gen:assets   # regenerate missing placeholder art / map (never overwrites; --force does)
```

Config: copy `.env.example` to `.env` (server-side only). Server logs: one line per event, with an ISO timestamp and JSON context.

## Controls

| Action | Keys |
|---|---|
| Move | Arrows, WASD (QWERTY), ZQSD (AZERTY) |
| Debug: show collisions | ` or F2 |

## Milestones

- [x] **M1** Solo movement: Tiled map, collisions, camera, pixel-art scaling
- [x] **M2** Multiplayer: nickname, server-authoritative at 20 Hz, prediction + interpolation, hosting
- [ ] **M3** Exhibits, themed rooms, fading memory, chat
- [ ] **M4** HUD, accessibility, `/collection`, production deploy
