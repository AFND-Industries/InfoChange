import type { MiddlewareHandler } from "hono";

import { forbidden } from "../lib/errors.js";
import type { AppEnv } from "../types.js";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Origenes de confianza ademas del propio: los mismos que admite CORS. */
function trustedOrigins(): string[] {
  return (process.env.CORS_ORIGIN ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function hostOf(origin: string): string | undefined {
  try {
    return new URL(origin).host;
  } catch {
    return undefined;
  }
}

/**
 * Proteccion CSRF para las rutas que modifican estado.
 *
 * `SameSite=Lax` ya impide que la cookie viaje en un POST de otro sitio, pero
 * no cubre todo: el inicio de sesion no necesita cookie (un atacante puede
 * meter a la victima en su cuenta), cualquier subdominio hermano cuenta como
 * "mismo sitio", y el despliegue con frontend en otro dominio obliga a
 * `SameSite=None`. Ademas la API lee el cuerpo como JSON sin mirar el
 * `Content-Type`, asi que un `<form enctype="text/plain">` bien construido
 * producia un cuerpo valido.
 *
 * El navegador nos dice de donde viene la peticion:
 *
 * 1. `Sec-Fetch-Site` (todos los navegadores actuales): `same-origin` o `none`
 *    pasan; `same-site`/`cross-site` solo si el `Origin` es de confianza.
 * 2. Navegadores sin `Sec-Fetch-Site`: se compara `Origin` con el host.
 * 3. Sin ninguna de las dos cabeceras no es un navegador (curl, tests, apps
 *    nativas) y el CSRF no aplica: no hay cookie ajena que aprovechar.
 */
export const csrfProtection: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!UNSAFE_METHODS.has(c.req.method)) return next();

  const origin = c.req.header("origin");
  const trusted = origin !== undefined && trustedOrigins().includes(origin);
  const fetchSite = c.req.header("sec-fetch-site");

  if (fetchSite) {
    if (fetchSite === "same-origin" || fetchSite === "none" || trusted) return next();
    throw forbidden("Peticion de origen cruzado rechazada.");
  }

  if (origin && origin !== "null") {
    const host = c.req.header("x-forwarded-host") ?? c.req.header("host");
    if (trusted || (host !== undefined && hostOf(origin) === host)) return next();
    throw forbidden("Peticion de origen cruzado rechazada.");
  }

  if (origin === "null") throw forbidden("Peticion de origen cruzado rechazada.");

  return next();
};
