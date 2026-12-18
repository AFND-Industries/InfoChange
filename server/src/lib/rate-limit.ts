import type { Context, MiddlewareHandler } from "hono";

import { tooManyRequests } from "./errors.js";

interface Window {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Window>();

/**
 * Contador por ventana fija en memoria. En serverless el estado vive en cada
 * instancia (el limite efectivo se multiplica por las instancias calientes y
 * se reinicia en cada arranque en frio), de modo que es aproximado: no sustituye a un
 * limitador distribuido, pero corta en seco el caso que importa aqui, que es
 * alguien probando contrasenas en bucle contra `/auth/login`. Antes no habia
 * ningun tipo de limite.
 */
export function rateLimit(options: {
  name: string;
  limit: number;
  windowMs: number;
  message?: string;
}): MiddlewareHandler {
  const { name, limit, windowMs } = options;
  const message =
    options.message ?? "Demasiados intentos. Espera un momento e intentalo de nuevo.";

  return async (c, next) => {
    const key = `${name}:${clientKey(c)}`;
    const now = Date.now();
    const current = buckets.get(key);

    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      pruneOccasionally(now);
      await next();
      return;
    }

    current.count += 1;
    if (current.count > limit) {
      c.header("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
      throw tooManyRequests(message);
    }

    await next();
  };
}

/**
 * IP del cliente. El orden importa:
 *
 * - `x-vercel-forwarded-for` lo escribe Vercel y el cliente no puede fijarlo.
 * - `x-real-ip` lo fijan Vercel y la mayoria de proxys inversos.
 * - `x-forwarded-for` solo como ultimo recurso: su primer valor lo controla
 *   quien hace la peticion, salvo que un proxy de confianza lo reescriba (Vercel
 *   lo hace, pero no conviene depender de ello si algun dia hay otro proxy).
 *
 * Sin ninguna cabecera (servidor de desarrollo, tests) todos comparten cubo.
 */
function clientKey(c: Context): string {
  const vercel = c.req.header("x-vercel-forwarded-for");
  if (vercel) return vercel.split(",")[0]!.trim();

  const realIp = c.req.header("x-real-ip");
  if (realIp) return realIp.trim();

  const forwarded = c.req.header("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();

  return "unknown";
}

let lastPrune = 0;

function pruneOccasionally(now: number): void {
  if (now - lastPrune < 60_000) return;
  lastPrune = now;
  for (const [key, window] of buckets) {
    if (window.resetAt <= now) buckets.delete(key);
  }
}

export function resetRateLimits(): void {
  buckets.clear();
  lastPrune = 0;
}
