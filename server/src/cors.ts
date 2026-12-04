/**
 * Cross-origin access, for a page hosted elsewhere (e.g. the client on Vercel, this server on a
 * Docker host). CORS_ORIGINS = comma-separated origins allowed to use the game server, e.g.
 *   CORS_ORIGINS=https://musee2046.vercel.app,https://musee2046-*.vercel.app
 * A `*` matches one host label part (preview deployments). Empty (default): same origin only.
 */
import type { IncomingMessage } from 'node:http';

function patterns(): RegExp[] {
  return (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean)
    .map((o) => new RegExp(`^${o.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+')}$`, 'i'));
}

export function corsEnabled(): boolean {
  return patterns().length > 0;
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  return !!origin && patterns().some((p) => p.test(origin));
}

/** Headers to add to an HTTP answer for this request (none if the origin is not allowed). */
export function corsHeaders(req: IncomingMessage): Record<string, string> {
  const origin = req.headers.origin;
  if (!isAllowedOrigin(origin)) return {};
  return {
    'access-control-allow-origin': origin!,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-visitor-token',
    'access-control-max-age': '600',
    vary: 'Origin',
  };
}
