/**
 * Tiny structured logger: one line per event, ISO timestamp, level, message,
 * JSON context. Easy to grep and to ship to a log service later.
 */
type Level = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const MIN = ORDER[(process.env.LOG_LEVEL as Level) ?? 'info'] ?? ORDER.info;

function serialize(ctx: Record<string, unknown>): string {
  return JSON.stringify(ctx, (_k, v) =>
    v instanceof Error ? { name: v.name, message: v.message, stack: v.stack } : v,
  );
}

function write(level: Level, msg: string, ctx?: Record<string, unknown>): void {
  if (ORDER[level] < MIN) return;
  const line = `${new Date().toISOString()} [${level.toUpperCase()}] ${msg}${ctx ? ' ' + serialize(ctx) : ''}`;
  if (level === 'error' || level === 'warn') console.error(line);
  else console.log(line);
}

export const log = {
  debug: (msg: string, ctx?: Record<string, unknown>) => write('debug', msg, ctx),
  info: (msg: string, ctx?: Record<string, unknown>) => write('info', msg, ctx),
  warn: (msg: string, ctx?: Record<string, unknown>) => write('warn', msg, ctx),
  error: (msg: string, ctx?: Record<string, unknown>) => write('error', msg, ctx),
};
