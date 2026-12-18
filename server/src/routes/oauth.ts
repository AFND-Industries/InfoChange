import { randomInt } from "node:crypto";

import { and, eq, sql } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";

import { oauthAccounts, users, wallets, type User } from "../db/schema.js";
import { isProduction } from "../env.js";
import { conflict, notFound } from "../lib/errors.js";
import {
  OAuthProviderError,
  buildAuthorizeUrl,
  enabledProviders,
  getProvider,
  pkceChallenge,
  randomToken,
  sameToken,
  usernameBase,
  type ConfiguredProvider,
  type OAuthProfile,
} from "../lib/oauth.js";
import { rateLimit } from "../lib/rate-limit.js";
import {
  OAUTH_STATE_MAX_AGE_SECONDS,
  createOAuthStateToken,
  createSessionToken,
  readOAuthStateToken,
  setSessionCookie,
} from "../lib/session.js";
import { WELCOME_BALANCE } from "./auth.js";
import { requireAuth, type AppEnv } from "./shared.js";

const STATE_COOKIE = "infochange_oauth";
const STATE_COOKIE_PATH = "/api/auth/oauth";
const DEFAULT_REDIRECT = "/dashboard";
const SETTINGS = "/dashboard?tab=ajustes";

export const oauthRoutes = new Hono<AppEnv>();

/** Proveedores configurados, para que la web pinte solo los botones que funcionan. */
oauthRoutes.get("/", (c) => {
  c.header("Cache-Control", "public, max-age=300");
  return c.json({ providers: enabledProviders() });
});

/** Cuentas externas vinculadas al usuario, para la pantalla de ajustes. */
oauthRoutes.get("/accounts", requireAuth, async (c) => {
  const user = c.get("user");
  const rows = await c
    .get("db")
    .select({
      provider: oauthAccounts.provider,
      email: oauthAccounts.email,
      createdAt: oauthAccounts.createdAt,
    })
    .from(oauthAccounts)
    .where(eq(oauthAccounts.userId, user.id));

  return c.json({
    accounts: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    hasPassword: user.passwordHash !== null,
  });
});

/**
 * Desvincula un proveedor. Una cuenta sin contrasena no puede quedarse sin su
 * ultima forma de entrar.
 */
oauthRoutes.delete("/accounts/:provider", requireAuth, async (c) => {
  const user = c.get("user");
  const db = c.get("db");
  const provider = c.req.param("provider");

  const linked = await db
    .select({ provider: oauthAccounts.provider })
    .from(oauthAccounts)
    .where(eq(oauthAccounts.userId, user.id));

  if (!linked.some((row) => row.provider === provider)) {
    throw notFound("OAUTH_NOT_LINKED", "Ese proveedor no esta vinculado a tu cuenta.");
  }
  if (user.passwordHash === null && linked.length === 1) {
    throw conflict(
      "LAST_LOGIN_METHOD",
      "Es tu unica forma de entrar: vincula otro proveedor antes de quitar este.",
    );
  }

  await db
    .delete(oauthAccounts)
    .where(and(eq(oauthAccounts.userId, user.id), eq(oauthAccounts.provider, provider)));

  return c.json({ ok: true });
});

/** Inicio: guarda el estado firmado y manda al usuario al proveedor. */
oauthRoutes.get(
  "/:provider",
  rateLimit({ name: "oauth-start", limit: 30, windowMs: 10 * 60 * 1000 }),
  async (c) => {
    const provider = getProvider(c.req.param("provider"));
    if (!provider) throw notFound("OAUTH_PROVIDER_UNAVAILABLE", "Proveedor no disponible.");

    const mode = c.req.query("mode") === "link" ? "link" : "login";
    let userId: number | undefined;

    if (mode === "link") {
      const user = await currentUser(c);
      if (!user) return c.redirect(errorRedirect("SESSION_EXPIRED", "link"), 302);
      userId = user.id;
    }

    const state = randomToken();
    const verifier = randomToken();
    const token = await createOAuthStateToken({
      provider: provider.id,
      state,
      verifier,
      mode,
      userId,
      redirect: safeRedirect(c.req.query("redirect")),
    });

    setCookie(c, STATE_COOKIE, token, {
      httpOnly: true,
      secure: isProduction(),
      // Lax: el proveedor vuelve con una navegacion GET de primer nivel, que si
      // lleva la cookie; una peticion incrustada desde otro sitio no.
      sameSite: "Lax",
      path: STATE_COOKIE_PATH,
      maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
    });

    return c.redirect(
      buildAuthorizeUrl(provider, {
        redirectUri: callbackUrl(c, provider),
        state,
        challenge: pkceChallenge(verifier),
      }),
      302,
    );
  },
);

/** Vuelta del proveedor. Siempre termina en una redireccion a la web. */
oauthRoutes.get(
  "/:provider/callback",
  rateLimit({ name: "oauth-callback", limit: 30, windowMs: 10 * 60 * 1000 }),
  async (c) => {
    const cookie = getCookie(c, STATE_COOKIE);
    deleteCookie(c, STATE_COOKIE, { path: STATE_COOKIE_PATH });

    const claims = cookie ? await readOAuthStateToken(cookie) : null;
    const mode = claims?.mode ?? "login";
    const fail = (code: string) => c.redirect(errorRedirect(code, mode), 302);

    const provider = getProvider(c.req.param("provider"));
    if (!provider) return fail("PROVIDER_UNAVAILABLE");

    // El usuario cancelo o el proveedor rechazo la peticion.
    if (c.req.query("error")) return fail("CANCELLED");

    const code = c.req.query("code");
    const state = c.req.query("state");
    if (!claims || !code || !state || claims.provider !== provider.id || !sameToken(state, claims.state)) {
      return fail("INVALID_STATE");
    }

    let profile: OAuthProfile;
    try {
      const accessToken = await provider.exchangeCode({
        code,
        verifier: claims.verifier,
        redirectUri: callbackUrl(c, provider),
        clientId: provider.clientId,
        clientSecret: provider.clientSecret,
      });
      profile = await provider.fetchProfile(accessToken);
    } catch (error) {
      if (!(error instanceof OAuthProviderError)) throw error;
      console.error("[infochange] fallo de OAuth", { provider: provider.id, error: error.message });
      return fail("PROVIDER_ERROR");
    }

    if (!profile.email || !profile.emailVerified) return fail("EMAIL_NOT_VERIFIED");

    const db = c.get("db");
    const [existing] = await db
      .select({ userId: oauthAccounts.userId })
      .from(oauthAccounts)
      .where(
        and(eq(oauthAccounts.provider, provider.id), eq(oauthAccounts.providerUserId, profile.id)),
      );

    // --- Vincular a la cuenta con la sesion abierta -------------------------
    if (claims.mode === "link") {
      const user = await currentUser(c);
      if (!user || user.id !== claims.userId) return fail("SESSION_EXPIRED");

      if (existing) {
        return existing.userId === user.id
          ? c.redirect(`${SETTINGS}&oauth=linked`, 302)
          : fail("ALREADY_LINKED");
      }

      const [inserted] = await db
        .insert(oauthAccounts)
        .values({
          userId: user.id,
          provider: provider.id,
          providerUserId: profile.id,
          email: profile.email,
        })
        .onConflictDoNothing()
        .returning({ id: oauthAccounts.id });

      // Sin fila: ya tenia otra cuenta de este proveedor vinculada.
      return inserted ? c.redirect(`${SETTINGS}&oauth=linked`, 302) : fail("PROVIDER_ALREADY_LINKED");
    }

    // --- Entrar o crear cuenta -----------------------------------------------
    let user: User | undefined;

    if (existing) {
      user = await db.query.users.findFirst({ where: eq(users.id, existing.userId) });
    } else {
      /**
       * Si ya hay una cuenta con ese correo NO se vincula sola. Hacerlo
       * permitiria entrar en la cuenta de otro con solo registrar su correo en
       * un proveedor que no lo compruebe bien. Quien sea el dueno puede entrar
       * con su contrasena y vincular el proveedor desde Ajustes.
       */
      const taken = await db.query.users.findFirst({
        where: sql`lower(${users.email}) = ${profile.email.toLowerCase()}`,
        columns: { id: true },
      });
      if (taken) return fail("EMAIL_IN_USE");

      user = await createOAuthUser(c, provider, profile);
      if (!user) return fail("EMAIL_IN_USE");
    }

    if (!user) return fail("INVALID_STATE");

    const session = await createSessionToken({
      userId: user.id,
      role: user.role as "user" | "admin",
      version: user.sessionVersion,
    });
    setSessionCookie(c, session);

    return c.redirect(claims.redirect, 302);
  },
);

/** Usuario de la sesion actual, comprobando que exista y que la sesion siga vigente. */
async function currentUser(c: Context<AppEnv>): Promise<User | undefined> {
  const session = c.get("session");
  if (!session) return undefined;
  const user = await c.get("db").query.users.findFirst({ where: eq(users.id, session.userId) });
  return user && user.sessionVersion === session.version ? user : undefined;
}

/**
 * Alta de una cuenta nueva a partir del perfil del proveedor, con el saldo de
 * bienvenida. Devuelve `undefined` si el correo se ocupo entre medias.
 */
async function createOAuthUser(
  c: Context<AppEnv>,
  provider: ConfiguredProvider,
  profile: OAuthProfile,
): Promise<User | undefined> {
  const db = c.get("db");
  const base = usernameBase(profile);
  const email = profile.email!.toLowerCase();

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const username =
      // Sufijo con el generador criptografico: `Math.random()` es predecible y
      // no tiene sitio en la creacion de cuentas.
      attempt === 0 ? base : `${base.slice(0, 24)}-${randomInt(1000, 10000)}`;

    const result = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(users)
        .values({
          username,
          email,
          passwordHash: null,
          firstName: profile.firstName?.slice(0, 60) || username,
          lastName: profile.lastName?.slice(0, 80) ?? "",
        })
        .onConflictDoNothing()
        .returning();
      if (!created) return undefined;

      await tx.insert(wallets).values({ userId: created.id, asset: "USDT", quantity: WELCOME_BALANCE });
      await tx.insert(oauthAccounts).values({
        userId: created.id,
        provider: provider.id,
        providerUserId: profile.id,
        email,
      });
      return created;
    });

    if (result) return result;

    // El conflicto puede ser el usuario (se prueba otro) o el correo (se para).
    const emailTaken = await db.query.users.findFirst({
      where: sql`lower(${users.email}) = ${email}`,
      columns: { id: true },
    });
    if (emailTaken) return undefined;
  }

  return undefined;
}

/**
 * Origen publico de la web. `PUBLIC_URL` manda si esta definido: en desarrollo
 * la API escucha en otro puerto distinto del de la web, y el proveedor solo
 * acepta las URL de vuelta registradas exactamente.
 */
function publicOrigin(c: Context<AppEnv>): string {
  const configured = process.env.PUBLIC_URL?.trim().replace(/\/+$/, "");
  return configured || new URL(c.req.url).origin;
}

function callbackUrl(c: Context<AppEnv>, provider: ConfiguredProvider): string {
  return `${publicOrigin(c)}/api/auth/oauth/${provider.id}/callback`;
}

function errorRedirect(code: string, mode: "login" | "link"): string {
  return mode === "link" ? `${SETTINGS}&oauth_error=${code}` : `/login?oauth_error=${code}`;
}

/** Solo rutas internas: ni `//otro.sitio` ni barras invertidas. */
function safeRedirect(value: string | undefined): string {
  if (!value) return DEFAULT_REDIRECT;
  const internal = /^\/(?![/\\])/.test(value) && !value.includes("\\");
  return internal ? value : DEFAULT_REDIRECT;
}
