/**
 * Where the game server is. Empty (default): the server that serves this page (npm run host,
 * Docker image). When the page is hosted elsewhere (Vercel), set VITE_GAME_SERVER_URL at build
 * time, e.g. https://musee2046.onrender.com, and add the page's origin to the server's CORS_ORIGINS.
 */
export const GAME_SERVER = (import.meta.env.VITE_GAME_SERVER_URL ?? '').trim().replace(/\/$/, '');

/** Absolute URL of a game server path (/api/share, /health…). */
export const serverUrl = (path: string): string => `${GAME_SERVER}${path}`;
