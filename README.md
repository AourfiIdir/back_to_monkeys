# Musée 2046 — Le futur est devenu notre histoire

## ▶ Jouer maintenant

**Lien public : https://nxkjk-88-164-91-203.free.pinggy.net**

- Le musée tourne sur l'ordinateur de l'équipe, ouvert au public par un tunnel gratuit (Pinggy). **Lien temporaire** : il expire vers 16 h 08 (heure de Paris) le 5 décembre 2026, et change si le tunnel est relancé. Pour un serveur toujours en ligne, voir « Always online » plus bas.
- Une page d'avertissement de Pinggy s'affiche d'abord : cliquez sur **« Enter site »**.
- Choisissez un pseudo et entrez. Ouvrez le lien dans un deuxième onglet, ou envoyez-le à quelqu'un, pour vous voir bouger en direct.
- Ordinateur modeste ? Ajoutez `?2d` à la fin du lien pour le mode 2D léger.
- Une photo publiée (touche **C**, puis « Publier sur Instagram ») part vraiment sur le compte du musée **@back.to.menkeys2046**.

## 🎬 Vidéo de présentation

[![Vidéo de présentation du Musée 2046 : cliquez pour la lire](media/apercu-video.jpg)](media/musee2046-presentation.mp4)

*3 min 20 s, 9 Mo : une visite de toutes les fonctionnalités, enregistrée en direct dans le jeu, avec des sous-titres en français et le son du jeu. Cliquez sur l'image, puis sur « View raw » pour la lire ou la télécharger : [media/musee2046-presentation.mp4](media/musee2046-presentation.mp4).*

## En français

**Musée 2046** est un musée en 3D, multijoueur, qui se visite dans le navigateur. Nous sommes en 2046 : après les dérives de l'intelligence artificielle dans les années 2020, l'humanité a choisi une IA partenaire et responsable, et le musée raconte les inventions et les découvertes des années qui ont suivi. *Fiction : les inventions et découvertes après 2026 sont imaginées.*

Ce que l'on peut faire aujourd'hui :
- **Entrer sans compte** : un pseudo suffit, et la visite est retenue dans le navigateur.
- **Visiter à plusieurs en temps réel** : chaque visiteur voit les autres bouger, avec leur pseudo.
- **Le hall d'accueil** : une introduction en quatre tableaux, la fresque de l'humanité, une frise interactive 2006–2046, et deux guichets qui présentent la Visite découverte et Mission 2046 (inscriptions pas encore ouvertes).
- **Technologie & Progrès humain** : quatre laboratoires (BioPrint 24, DreamVision, Animalink, MemoTaste) et 24 objets exposés, chacun avec son cartel, ses étapes et une action qui anime la maquette 3D.
- **Nature & Grandes Découvertes** : la forêt du dodo retrouvé, la station d'observation des hybrides, l'océan des Bermudes, et quatre activités (quiz que l'on peut réessayer, dilemme éthique).
- **Le jardin « L'héritage des vies »** : un lieu calme, quatre vies imaginées et le projet que d'autres ont repris.
- **Photo souvenir** (touche C) : à télécharger, ou à publier sur l'Instagram du musée. Un petit agent, Guide-bot 2046, y publie aussi une œuvre par heure.
- **Pour tout le monde** : ambiances et effets sonores (V pour couper), animations réduites, qualité graphique réglable, tout au clavier, et un mode 2D léger.

En préparation : la salle Culture, l'inscription aux visites et aux missions, les classements.

Nuit de l'Info 2026. A multiplayer 3D cartoon museum in the browser (with a 2D light mode for modest computers). We are in 2046: after the drawbacks of AI in the 2020s, humanity chose a responsible, partner AI, and the museum tells the inventions, discoveries and cultural revivals of the years that followed. Visitors meet in a contemporary hall (intro, interactive timeline, two counters), then explore three rooms with their own look: Technology, Nature (forest → station → ocean) and Culture, with the memory garden « L'héritage des vies ». *Fiction: the inventions shown are imaginary.*

Two ways to visit are planned: **Discovery Tour** (guided, no competition) and **Mission 2046** (groups of up to 4, missions, XP, leaderboards). In this version the counters present them; registration and groups come next (the game says so on screen).

## Stack

- npm workspaces monorepo: `client/` (Vite + three.js for the 3D view, Phaser 3 for the 2D light mode), `server/` (Node + Socket.IO, run with tsx), `shared/` (types, constants, movement physics, map, data)
- Map: Tiled JSON (`shared/maps/museum.tmj`), read by the client and the server
- Art: `client/public/assets/` + `client/src/assets/manifest.ts` (see [ART_GUIDE.md](ART_GUIDE.md)). The placeholder SVGs come from `tools/generate-assets.mjs`.
- Content: `shared/content/*.json` (museum texts, rooms, timeline), shared by client and server.

## Client modules (independent layers)

| Module | Role |
|---|---|
| `three/Game3D.ts` | **3D view (default)**: game loop, prediction, interpolation, interactions, HUD wiring (same netcode as the 2D scene) |
| `three/world.ts`, `three/textures.ts` | Floors and walls extruded from the map, cut low on the camera side; procedural materials per room style |
| `three/props.ts` | 3D models of the props (texts from the content JSON); a prop without a model shows its 2D art as a cut-out |
| `three/mochi.ts`, `three/lights.ts`, `three/ambience.ts`, `three/view.ts` | 3D visitors, lights and shadows, particles and grass, camera and post-processing (quality G) |
| `renderMode.ts`, `startPhaser.ts` | Choice of view (`?2d` / `?3d`, saved) and the 2D light mode below |
| `world/WorldBuilder.ts` | Floors, wall faces, wall tops, contact shadows (from the collision layer and the rooms layer) |
| `world/PropLayer.ts` | Prop sprites and depth, plus the list of interactive objects |
| `world/Lighting.ts` | Darkness and warm glows, baked once from the map's lights |
| `entities/Character.ts` | Layered character: shadow, tinted body, face, accessory, name |
| `interactions/` | Proximity, golden highlight, E to interact; **`registry.ts` = hooks for the narrative team**; `museum.ts` = what the hall's objects do |
| `ui/Hud.ts` | Room/zone title, prompt, minimap, inventory, help, reading panel (list, note, buttons), one modal slot |
| `ui/Intro.ts`, `ui/Timeline.ts` | Narrative introduction (first visit, replayable) and the interactive timeline of the hall |
| `shared/src/propCatalog.ts` | Gameplay data for every prop (collision, interaction kind) |
| `shared/src/content.ts` | Content types, `CONTENT`, `validateContent()` |
| `server/src/visitors.ts` | Anonymous visitor tokens, stored in `server/data/visitors.json` (`DATA_DIR` to change) |

### Editing the museum's texts (no code)

All texts are in `shared/content/`: `museum.json` (name, slogan, introduction, the two modes, desk texts), `rooms.json` (titles, descriptions, status `open` / `preparation`) and `timeline.json` (the dates of the frise, in order). After editing:

```bash
npm run content:check   # lists every problem (empty text, unknown room, dates out of order…)
```

The server also checks the content at startup and logs problems.

Exhibits are in `shared/content/exhibits.json`: `zones` (title, year, intro shown on entry) and `exhibits` (the 2–4 sentence label shown next to the object, items to pick, steps, a document, an action button, `draft: true` while the narrative team hasn't validated the text). Each exhibit is placed on the map by a prop with an `exhibit` property (and `item` for one item of a group). `npm run content:check` checks both the texts and that the map and the texts agree.

### Plugging in narrative (for the story team)

```ts
// client/src/narrative.ts (import it from main.ts)
import { onInteract } from './interactions/registry';

onInteract('hall-sculpture', (item, ctx) => {            // one object, by id (set in Tiled)
  ctx.openPanel({
    title: 'Le Sablier de 2046',
    body: 'Texte…',
    list: ['Un point', 'Un autre'],                      // optional
    note: 'Bientôt : …',                                  // optional, highlighted
    actions: [{ label: 'Voir la frise', onClick: () => ctx.openTimeline() }],
  });
  return true;                                            // handled: no default panel
});
onInteract('painting', (item, ctx) => { /* every painting */ });
```

Object ids, titles and descriptions are Tiled properties in `shared/maps/museum.tmj` (generated by `tools/art/map.mjs`). Room ids: `hall`, `tech`, `nature` (zones `forest`, `station`, `ocean`), `culture`, `garden`.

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

## Always online (deployment)

The game is **one long-running Node server**: Socket.IO, a 20 ticks/s simulation, ONE shared museum in memory, and JSON files for visitors and photos. It needs a host that keeps one process running all the time.

**Can it all run on Vercel? No, not the game server.** Vercel Functions can hold WebSockets, but each connection closes at the function's maximum duration (5 min on Hobby, ~13 min on Pro), two visitors can land on two different instances (they would no longer see each other), instances scale to zero (the simulation stops) and the disk is not kept. Vercel Daemons run all the time but cannot receive traffic. So:

- **Game server, always on: the Docker image** (`Dockerfile`), on Render, Railway, Fly.io or any VPS (the team's D12 choice: Render/Railway). Free plans that sleep when idle are not "always on": take an always-on plan. Mount a volume on `/data` to keep visitors and the photo log across deploys.
  ```bash
  docker build -t musee2046 .
  docker run -p 3000:3000 -v musee-data:/data --env-file .env musee2046
  ```
  This image alone is a complete site (it serves the client too): `https://<your-host>/`.
- **Optional, the page on Vercel** (CDN, your Vercel domain), connected to that server:
  1. On vercel.com: *Add New → Project → Import* this GitHub repo. `vercel.json` sets everything (install, build, `client/dist`). Every push to `main` then deploys.
  2. In the Vercel project: *Settings → Environment Variables* → `VITE_GAME_SERVER_URL` = `https://<your-game-server>` (the build stops with an explanation if it is missing or not https).
  3. On the game server: `CORS_ORIGINS=https://<your-project>.vercel.app` (add `https://<your-project>-*.vercel.app` for previews).
  4. Deploy the server and the Vercel page from the **same commit**: a page built from another map shows "reload" and the server refuses its moves.

Tested locally: the image builds and runs; a page built with `VITE_GAME_SERVER_URL` on another origin plays with 3 players (3D + 2D) through the container over WebSocket, photo panel included; foreign origins get no CORS headers.

## Other commands

```bash
npm run typecheck    # TypeScript check for all packages
npm run build        # production build of the client (client/dist)
npm start            # run the server (serves client/dist if built); PORT env var to change the port
npm run content:check  # validate the museum texts (shared/content/*.json)
npm run gen:assets   # regenerate missing placeholder art / map (never overwrites; --force / --force-map do)
```

Config: copy `.env.example` to `.env` (server-side only). Server logs: one line per event, with an ISO timestamp and JSON context.

## Photo souvenir and Instagram (Zernio)

The camera button (top right) or **C** takes a 1600×1000 photo of the view (the HUD and nicknames are not in it) with the museum's band. The visitor can **download** it, or **publish** it on the museum's Instagram account through the game server.

- Setup in `.env` (never commit it, never put the key in the client): `ZERNIO_API_KEY`, `ZERNIO_INSTAGRAM_USERNAME` and/or `ZERNIO_INSTAGRAM_ACCOUNT_ID`. Without a key, the button only offers the download, and the panel says so.
- The server writes the caption itself from the exhibit's texts (`museum.json` → `share`): a visitor cannot post their own text.
- Limits: a known visitor token, a real 1600×1000 JPEG, one post per visitor every `SHARE_COOLDOWN_S` (120 s), 20 s between any two posts, at most `SHARE_DAILY_CAP` (30) per 24 h. Every attempt is logged and kept in `server/data/shares.json`.
- `SHARE_MODE=draft`: posts are saved as Zernio drafts for the team to check and publish. `SHARE_DRY_RUN=1`: uploads the image, publishes nothing. `SHARE_DISABLED=1`: download only.

**Social agent** (a visitor bot that posts the museum's exhibits one by one): it joins like a visitor in headless Chromium, goes to the next exhibit, takes the photo with the same button and presses Publish, so the same server checks and limits apply.

```bash
npx playwright install chromium            # once
npm run social-agent -- --dry              # take the photo only (server/data/social-agent/)
npm run social-agent                       # one photo of the next exhibit, published
npm run social-agent -- --every 60         # one every 60 minutes (min 10)
npm run social-agent -- --exhibit nat-dodo # a chosen exhibit
```

## Controls

| Action | Keys |
|---|---|
| Move | Arrows, WASD (QWERTY), ZQSD (AZERTY) |
| Interact (when an object glows gold) | E, Space, Enter |
| Close a panel | Esc |
| Minimap / inventory / help (replay the intro from the help) | M / I / H |
| Even lighting on/off | L |
| Zoom (3D) | Mouse wheel, + / − |
| Graphics quality high / light (3D) | G |
| Switch 3D ↔ 2D light mode | button in the help (H), or `?2d` / `?3d` in the URL |
| Timeline / intro | ← → to browse, Esc to close |
| Room plan (where am I, go to a lab, back to the entrance / hall) | P |
| Sound on/off (ambiences and sound effects) · fewer animations | V · buttons at the top right |
| Exhibit panel | ← → steps or items, Esc to close |
| Photo souvenir (download or publish on Instagram) | C, or the camera button |

## Milestones

- [x] **M1** Solo movement: Tiled map, collisions, camera, pixel-art scaling
- [x] **M2** Multiplayer: nickname, server-authoritative at 20 Hz, prediction + interpolation, hosting
- [x] **Art direction v2**: 2.5D cartoon museum (5 rooms + gallery), layered characters, lighting, interactive props, minimal HUD
- [x] **Musée 2046, Lot 1**: content in JSON, visitor token, new map (hall + 3 distinct rooms + garden), intro, interactive timeline, counters
- [x] **3D view** (branch `feature/3d`, to validate): three.js museum built from the same map, soft shadows, ambient occlusion, bloom, 3D visitors, 2D light mode kept
- [ ] **Lot 2** Counter registration, groups (max 4), guide, XP
- [~] **Lot 3** Rooms and exhibits: **Technology room done** (4 labs, 24 exhibits, cartels, animations, ambience, room plan); Nature and Culture next; fading memory later
- [ ] **Lot 4** One activity per room, skills, leaderboard (2v2 duel if time)
- [ ] **Freeze** High contrast, sound toggle, `/collection`, chat, deploy
