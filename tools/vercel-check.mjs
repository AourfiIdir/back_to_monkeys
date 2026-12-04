/**
 * Vercel build guard: the page on Vercel is only the client. The multiplayer game server
 * (Socket.IO, 20 ticks/s, one shared museum) runs on a long-running host (see Dockerfile and
 * README "Always online"). Without its address the page would only say "Serveur injoignable",
 * so the build stops with an explanation instead.
 */
const url = (process.env.VITE_GAME_SERVER_URL ?? '').trim();
if (!url) {
  console.error(
    '\n[vercel-check] VITE_GAME_SERVER_URL is not set.\n' +
      'Set it in Vercel → Project → Settings → Environment Variables to the game server address\n' +
      '(e.g. https://musee2046.onrender.com), and add this site to the server\'s CORS_ORIGINS.\n',
  );
  process.exit(1);
}
if (!/^https:\/\//.test(url)) {
  console.error(`\n[vercel-check] VITE_GAME_SERVER_URL must start with https:// (got "${url}"): a page served over HTTPS cannot connect to an http:// server.\n`);
  process.exit(1);
}
console.log(`[vercel-check] game server: ${url}`);
