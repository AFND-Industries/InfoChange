import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Inicio de sesion con proveedores externos (OAuth 2.0 / OpenID Connect).
 *
 * Flujo de codigo de autorizacion con PKCE y `state`:
 *
 * 1. `GET /api/auth/oauth/:proveedor` genera `state` y un verificador PKCE, los
 *    guarda firmados en una cookie `httpOnly` y redirige al proveedor.
 * 2. El proveedor vuelve a `/callback` con `code` y `state`. Si `state` no
 *    coincide con el de la cookie, se rechaza: asi nadie puede colar en el
 *    navegador de otro el codigo de su propia cuenta (CSRF de inicio de sesion).
 * 3. El codigo se canjea en el servidor, con el secreto del cliente y el
 *    verificador PKCE, y con el token resultante se pide el perfil.
 *
 * Un proveedor solo esta disponible si tiene su `CLIENT_ID` y `CLIENT_SECRET`
 * definidos. Anadir otro (Discord, GitLab...) es anadir una entrada a
 * `PROVIDERS` con sus tres URL y la funcion que traduce su perfil.
 */

export type ProviderId = "google" | "github";

export interface OAuthProfile {
  /** Identificador estable de la cuenta en el proveedor (`sub` o `id`). */
  id: string;
  email: string | null;
  /** Solo se aceptan correos que el proveedor declara verificados. */
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  /** Sugerencia de nombre de usuario (el `login` de GitHub, por ejemplo). */
  username: string | null;
}

interface ProviderDefinition {
  id: ProviderId;
  name: string;
  authorizeUrl: string;
  scopes: string[];
  extraAuthorizeParams?: Record<string, string>;
  envPrefix: string;
  exchangeCode(params: {
    code: string;
    verifier: string;
    redirectUri: string;
    clientId: string;
    clientSecret: string;
  }): Promise<string>;
  fetchProfile(accessToken: string): Promise<OAuthProfile>;
}

/** Tiempo maximo de cada llamada al proveedor, por debajo del limite de la funcion. */
const TIMEOUT_MS = 8000;

export class OAuthProviderError extends Error {}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new OAuthProviderError(`Sin respuesta de ${new URL(url).host}`);
  }
  if (!response.ok) {
    throw new OAuthProviderError(`${new URL(url).host} respondio ${response.status}`);
  }
  return (await response.json()) as T;
}

function splitName(full: string | null | undefined): [string | null, string | null] {
  const trimmed = full?.trim();
  if (!trimmed) return [null, null];
  const [first, ...rest] = trimmed.split(/\s+/);
  return [first ?? null, rest.length > 0 ? rest.join(" ") : null];
}

const google: ProviderDefinition = {
  id: "google",
  name: "Google",
  envPrefix: "GOOGLE",
  authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
  scopes: ["openid", "email", "profile"],
  // Deja elegir cuenta aunque solo haya una abierta en el navegador.
  extraAuthorizeParams: { prompt: "select_account" },

  async exchangeCode({ code, verifier, redirectUri, clientId, clientSecret }) {
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    });
    const token = await call<{ access_token?: string }>("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!token.access_token) throw new OAuthProviderError("Google no devolvio token");
    return token.access_token;
  },

  async fetchProfile(accessToken) {
    // El perfil se pide al endpoint `userinfo` por TLS con el token recien
    // canjeado: no hace falta validar la firma del `id_token` a mano.
    const info = await call<{
      sub?: string;
      email?: string;
      email_verified?: boolean;
      given_name?: string;
      family_name?: string;
      name?: string;
    }>("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!info.sub) throw new OAuthProviderError("Perfil de Google sin identificador");

    const [first, last] = splitName(info.name);
    return {
      id: info.sub,
      email: info.email ?? null,
      emailVerified: info.email_verified === true,
      firstName: info.given_name ?? first,
      lastName: info.family_name ?? last,
      username: info.email ? info.email.split("@")[0]! : null,
    };
  },
};

const GITHUB_API_HEADERS = {
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  // GitHub rechaza las peticiones sin User-Agent.
  "user-agent": "InfoChange",
};

const github: ProviderDefinition = {
  id: "github",
  name: "GitHub",
  envPrefix: "GITHUB",
  authorizeUrl: "https://github.com/login/oauth/authorize",
  scopes: ["read:user", "user:email"],

  async exchangeCode({ code, verifier, redirectUri, clientId, clientSecret }) {
    const body = new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    });
    // GitHub responde 200 incluso con error; el fallo viene en el cuerpo.
    const token = await call<{ access_token?: string; error?: string }>(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/x-www-form-urlencoded",
        },
        body,
      },
    );
    if (!token.access_token) {
      throw new OAuthProviderError(`GitHub no devolvio token (${token.error ?? "sin detalle"})`);
    }
    return token.access_token;
  },

  async fetchProfile(accessToken) {
    const headers = { ...GITHUB_API_HEADERS, authorization: `Bearer ${accessToken}` };
    const [user, emails] = await Promise.all([
      call<{ id?: number; login?: string; name?: string | null }>("https://api.github.com/user", {
        headers,
      }),
      // El correo del perfil puede ser privado o no estar verificado; la lista
      // de correos dice cual es el principal y si esta verificado.
      call<Array<{ email: string; primary: boolean; verified: boolean }>>(
        "https://api.github.com/user/emails",
        { headers },
      ),
    ]);
    if (typeof user.id !== "number") throw new OAuthProviderError("Perfil de GitHub sin identificador");

    const chosen =
      emails.find((entry) => entry.primary && entry.verified) ??
      emails.find((entry) => entry.verified);
    const [first, last] = splitName(user.name);

    return {
      id: String(user.id),
      email: chosen?.email ?? null,
      emailVerified: chosen !== undefined,
      firstName: first,
      lastName: last,
      username: user.login ?? null,
    };
  },
};

const PROVIDERS: Record<ProviderId, ProviderDefinition> = { google, github };

export interface ConfiguredProvider extends ProviderDefinition {
  clientId: string;
  clientSecret: string;
}

/** El proveedor, solo si esta configurado en el entorno. */
export function getProvider(id: string): ConfiguredProvider | undefined {
  const definition = PROVIDERS[id as ProviderId];
  if (!definition) return undefined;
  const clientId = process.env[`${definition.envPrefix}_CLIENT_ID`]?.trim();
  const clientSecret = process.env[`${definition.envPrefix}_CLIENT_SECRET`]?.trim();
  if (!clientId || !clientSecret) return undefined;
  return { ...definition, clientId, clientSecret };
}

export function enabledProviders(): Array<{ id: ProviderId; name: string }> {
  return (Object.keys(PROVIDERS) as ProviderId[])
    .map((id) => getProvider(id))
    .filter((provider): provider is ConfiguredProvider => provider !== undefined)
    .map(({ id, name }) => ({ id, name }));
}

export function buildAuthorizeUrl(
  provider: ConfiguredProvider,
  params: { redirectUri: string; state: string; challenge: string },
): string {
  const url = new URL(provider.authorizeUrl);
  url.search = new URLSearchParams({
    client_id: provider.clientId,
    redirect_uri: params.redirectUri,
    response_type: "code",
    scope: provider.scopes.join(" "),
    state: params.state,
    code_challenge: params.challenge,
    code_challenge_method: "S256",
    ...provider.extraAuthorizeParams,
  }).toString();
  return url.toString();
}

/** Valor aleatorio apto para URL (`state` y verificador PKCE). */
export const randomToken = (): string => randomBytes(32).toString("base64url");

/** Reto PKCE S256: SHA-256 del verificador en base64url. */
export const pkceChallenge = (verifier: string): string =>
  createHash("sha256").update(verifier).digest("base64url");

export function sameToken(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Nombre de usuario a partir de lo que de el proveedor: solo los caracteres que
 * admite el alta (letras, numeros, `_` y `-`), entre 3 y 24.
 */
export function usernameBase(profile: OAuthProfile): string {
  const raw = profile.username ?? profile.email?.split("@")[0] ?? "";
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);
  return clean.length >= 3 ? clean : `usuario${clean}`;
}
