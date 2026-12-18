import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { jwtVerify, SignJWT } from "jose";

import { env, isProduction } from "../env.js";

export const SESSION_COOKIE = "infochange_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const ISSUER = "infochange";

export interface SessionClaims {
  userId: number;
  role: "user" | "admin";
  /**
   * Copia de `users.session_version` en el momento de emitir el token. Si la
   * columna cambia (al cerrar sesion), los tokens anteriores dejan de valer.
   */
  version: number;
}

let secretKey: Uint8Array | undefined;

function key(): Uint8Array {
  secretKey ??= new TextEncoder().encode(env().SESSION_SECRET);
  return secretKey;
}

export function resetSessionKeyCache(): void {
  secretKey = undefined;
}

export async function createSessionToken(claims: SessionClaims): Promise<string> {
  return new SignJWT({ role: claims.role, sv: claims.version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(claims.userId))
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(key());
}

export async function readSessionToken(
  token: string,
): Promise<SessionClaims | null> {
  try {
    // El algoritmo se fija en lugar de aceptar el que diga la cabecera del token.
    const { payload } = await jwtVerify(token, key(), {
      issuer: ISSUER,
      algorithms: ["HS256"],
    });
    const userId = Number(payload.sub);
    const role = payload.role;
    const version = payload.sv;

    if (!Number.isInteger(userId) || userId <= 0) return null;
    if (role !== "user" && role !== "admin") return null;
    if (typeof version !== "number" || !Number.isInteger(version) || version < 0) {
      return null;
    }

    return { userId, role, version };
  } catch {
    // Firma invalida, token caducado o manipulado: se trata como "sin sesion".
    return null;
  }
}

/**
 * La sesion viaja en una cookie `httpOnly` para que JavaScript no pueda leerla,
 * y con `SameSite=Lax` para que el navegador no la adjunte en peticiones
 * cruzadas: eso cubre el CSRF de todas las rutas que modifican estado, que
 * ademas son todas POST/PATCH (antes `/logout` era un GET y bastaba con
 * incrustar una imagen para cerrar la sesion de cualquier visitante).
 */
export function setSessionCookie(c: Context, token: string): void {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "Lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
}

/**
 * Acepta tambien `Authorization: Bearer` porque la aplicacion Android empaqueta
 * el frontend con Capacitor y lo sirve desde un origen propio, donde el
 * navegador embebido no adjunta la cookie de sesion.
 */
export async function readSession(c: Context): Promise<SessionClaims | null> {
  const header = c.req.header("Authorization");
  if (header?.startsWith("Bearer ")) {
    const claims = await readSessionToken(header.slice(7).trim());
    if (claims) return claims;
  }

  const cookie = getCookie(c, SESSION_COOKIE);
  return cookie ? readSessionToken(cookie) : null;
}

/**
 * Estado de un inicio de sesion con OAuth mientras el usuario esta en la pagina
 * del proveedor. Viaja en una cookie `httpOnly` firmada con el mismo secreto
 * que la sesion, pero con otra audiencia (`oauth-state`): un token de sesion no
 * vale como estado ni al reves.
 */
export interface OAuthStateClaims {
  provider: string;
  /** Valor aleatorio que el proveedor devuelve tal cual: ata la vuelta a este navegador. */
  state: string;
  /** Verificador PKCE: el codigo de autorizacion solo se canjea con el. */
  verifier: string;
  mode: "login" | "link";
  /** En modo `link`, el usuario que pidio vincular la cuenta. */
  userId?: number;
  /** Ruta interna a la que volver tras entrar. */
  redirect: string;
}

const OAUTH_AUDIENCE = "oauth-state";
export const OAUTH_STATE_MAX_AGE_SECONDS = 10 * 60;

export async function createOAuthStateToken(claims: OAuthStateClaims): Promise<string> {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(OAUTH_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_STATE_MAX_AGE_SECONDS}s`)
    .sign(key());
}

export async function readOAuthStateToken(token: string): Promise<OAuthStateClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(), {
      issuer: ISSUER,
      audience: OAUTH_AUDIENCE,
      algorithms: ["HS256"],
    });
    const { provider, state, verifier, mode, userId, redirect } = payload;
    if (
      typeof provider !== "string" ||
      typeof state !== "string" ||
      typeof verifier !== "string" ||
      (mode !== "login" && mode !== "link") ||
      typeof redirect !== "string"
    ) {
      return null;
    }
    return {
      provider,
      state,
      verifier,
      mode,
      redirect,
      userId: typeof userId === "number" ? userId : undefined,
    };
  } catch {
    return null;
  }
}
