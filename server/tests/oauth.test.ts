import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import app from "../src/app.js";
import type { Database } from "../src/db/client.js";
import { oauthAccounts, users, wallets } from "../src/db/schema.js";
import { pkceChallenge } from "../src/lib/oauth.js";
import {
  createTestDatabase,
  registrationFor,
  resetTestState,
  TestClient,
} from "./helpers.js";

let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
});

afterAll(async () => {
  await close();
});

/** Perfil que devolvera el GitHub simulado en la siguiente vuelta. */
let githubProfile: {
  id: number;
  login: string;
  name: string | null;
  emails: Array<{ email: string; primary: boolean; verified: boolean }>;
};
let tokenStatus = 200;
let lastVerifier: string | null = null;

beforeEach(() => {
  process.env.GITHUB_CLIENT_ID = "cliente-github";
  process.env.GITHUB_CLIENT_SECRET = "secreto-github";
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  tokenStatus = 200;
  lastVerifier = null;
  githubProfile = {
    id: 4242,
    login: "grace",
    name: "Grace Hopper",
    emails: [{ email: "grace@example.com", primary: true, verified: true }],
  };

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url === "https://github.com/login/oauth/access_token") {
        lastVerifier = new URLSearchParams(String(init?.body)).get("code_verifier");
        return tokenStatus === 200
          ? Response.json({ access_token: "token-github" })
          : new Response("fallo", { status: tokenStatus });
      }
      if (url === "https://api.github.com/user") {
        return Response.json({
          id: githubProfile.id,
          login: githubProfile.login,
          name: githubProfile.name,
        });
      }
      if (url === "https://api.github.com/user/emails") return Response.json(githubProfile.emails);
      throw new Error(`Peticion no prevista: ${url}`);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  resetTestState();
  delete process.env.GITHUB_CLIENT_ID;
  delete process.env.GITHUB_CLIENT_SECRET;
});

const cookieValue = (headers: Headers, name: string): string | undefined => {
  for (const cookie of headers.getSetCookie()) {
    const match = new RegExp(`^${name}=([^;]*)`).exec(cookie);
    if (match && match[1]) return match[1];
  }
  return undefined;
};

/** Primer paso: pide el inicio y devuelve la cookie de estado y la URL del proveedor. */
async function start(query = "", headers: Record<string, string> = {}) {
  const response = await app.request(`http://localhost/api/auth/oauth/github${query}`, { headers });
  expect(response.status).toBe(302);
  return {
    location: new URL(response.headers.get("location")!),
    stateCookie: cookieValue(response.headers, "infochange_oauth"),
  };
}

/** Segundo paso: vuelve del proveedor con el `state` indicado. */
async function callback(state: string, stateCookie?: string, extraCookie = "") {
  const cookies = [stateCookie ? `infochange_oauth=${stateCookie}` : "", extraCookie]
    .filter(Boolean)
    .join("; ");
  const response = await app.request(
    `http://localhost/api/auth/oauth/github/callback?code=codigo&state=${encodeURIComponent(state)}`,
    { headers: cookies ? { cookie: cookies } : {} },
  );
  expect(response.status).toBe(302);
  return {
    location: response.headers.get("location")!,
    session: cookieValue(response.headers, "infochange_session"),
  };
}

async function loginWithGithub(query = "") {
  const { location, stateCookie } = await start(query);
  return callback(location.searchParams.get("state")!, stateCookie);
}

const meWith = async (session: string) =>
  (await (
    await app.request("http://localhost/api/auth/me", {
      headers: { cookie: `infochange_session=${session}` },
    })
  ).json()) as { user: { username: string; hasPassword: boolean } | null };

describe("proveedores", () => {
  it("solo anuncia los que tienen credenciales", async () => {
    const response = await app.request("http://localhost/api/auth/oauth");
    expect(await response.json()).toEqual({ providers: [{ id: "github", name: "GitHub" }] });
  });

  it("responde 404 con un proveedor sin configurar", async () => {
    const response = await app.request("http://localhost/api/auth/oauth/google");
    expect(response.status).toBe(404);
  });

  it("redirige al proveedor con state y reto PKCE", async () => {
    const { location, stateCookie } = await start();
    expect(location.origin + location.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(location.searchParams.get("client_id")).toBe("cliente-github");
    expect(location.searchParams.get("redirect_uri")).toBe(
      "http://localhost/api/auth/oauth/github/callback",
    );
    expect(location.searchParams.get("code_challenge_method")).toBe("S256");
    expect(location.searchParams.get("state")).toBeTruthy();
    expect(stateCookie).toBeTruthy();
  });
});

describe("entrar con GitHub", () => {
  it("crea la cuenta con el saldo de bienvenida y abre sesion", async () => {
    const result = await loginWithGithub();
    expect(result.location).toBe("/dashboard");
    expect(result.session).toBeTruthy();

    const me = await meWith(result.session!);
    expect(me.user?.username).toBe("grace");
    expect(me.user?.hasPassword).toBe(false);

    const [created] = await db.select().from(users).where(eq(users.username, "grace"));
    expect(created?.passwordHash).toBeNull();
    const balance = await db.select().from(wallets).where(eq(wallets.userId, created!.id));
    expect(balance[0]?.quantity).toContain("10000");
  });

  it("canjea el codigo con el verificador que corresponde al reto", async () => {
    const { location, stateCookie } = await start();
    await callback(location.searchParams.get("state")!, stateCookie);
    expect(lastVerifier).toBeTruthy();
    expect(pkceChallenge(lastVerifier!)).toBe(location.searchParams.get("code_challenge"));
  });

  it("la segunda vez entra en la misma cuenta", async () => {
    githubProfile = { ...githubProfile, id: 777, login: "repetida" };
    githubProfile.emails = [{ email: "repetida@example.com", primary: true, verified: true }];

    await loginWithGithub();
    const again = await loginWithGithub();

    expect((await meWith(again.session!)).user?.username).toBe("repetida");
    const rows = await db.select().from(users).where(eq(users.email, "repetida@example.com"));
    expect(rows).toHaveLength(1);
  });

  it("vuelve a la ruta interna pedida, pero nunca a otro dominio", async () => {
    githubProfile = { ...githubProfile, id: 8001, login: "ruta" };
    githubProfile.emails = [{ email: "ruta@example.com", primary: true, verified: true }];
    expect((await loginWithGithub("?redirect=/trading/ETHUSDT")).location).toBe("/trading/ETHUSDT");
    expect((await loginWithGithub("?redirect=//atacante.example")).location).toBe("/dashboard");
    expect((await loginWithGithub("?redirect=/\\atacante.example")).location).toBe("/dashboard");
  });

  it("si el usuario ya existe, usa otro nombre libre", async () => {
    await new TestClient().post("/api/auth/register", registrationFor("ocupado"));
    githubProfile = { ...githubProfile, id: 8002, login: "ocupado" };
    githubProfile.emails = [{ email: "otro-ocupado@example.com", primary: true, verified: true }];

    const result = await loginWithGithub();
    expect((await meWith(result.session!)).user?.username).toMatch(/^ocupado-\d{4}$/);
  });
});

describe("ataques y errores", () => {
  it("rechaza un state que no coincide con el de la cookie", async () => {
    const { stateCookie } = await start();
    const result = await callback("state-inventado", stateCookie);
    expect(result.location).toBe("/login?oauth_error=INVALID_STATE");
    expect(result.session).toBeUndefined();
  });

  it("rechaza la vuelta sin la cookie de estado (CSRF de inicio de sesion)", async () => {
    // El atacante inicia el flujo y manda a la victima su URL de vuelta.
    const { location } = await start();
    const result = await callback(location.searchParams.get("state")!);
    expect(result.location).toBe("/login?oauth_error=INVALID_STATE");
    expect(result.session).toBeUndefined();
  });

  it("no acepta correos sin verificar", async () => {
    githubProfile = { ...githubProfile, id: 9001, login: "sinverificar" };
    githubProfile.emails = [{ email: "sinverificar@example.com", primary: true, verified: false }];
    const result = await loginWithGithub();
    expect(result.location).toBe("/login?oauth_error=EMAIL_NOT_VERIFIED");
  });

  it("no se apropia de una cuenta existente con el mismo correo", async () => {
    await new TestClient().post("/api/auth/register", registrationFor("victima"));
    githubProfile = { ...githubProfile, id: 9002, login: "impostor" };
    githubProfile.emails = [{ email: "victima@example.com", primary: true, verified: true }];

    const result = await loginWithGithub();
    expect(result.location).toBe("/login?oauth_error=EMAIL_IN_USE");
    expect(result.session).toBeUndefined();
    expect(await db.select().from(oauthAccounts).where(eq(oauthAccounts.providerUserId, "9002"))).toHaveLength(0);
  });

  it("informa si el proveedor falla al canjear el codigo", async () => {
    tokenStatus = 500;
    const result = await loginWithGithub();
    expect(result.location).toBe("/login?oauth_error=PROVIDER_ERROR");
  });

  it("informa si el usuario cancela en el proveedor", async () => {
    const { stateCookie } = await start();
    const response = await app.request(
      "http://localhost/api/auth/oauth/github/callback?error=access_denied&state=x",
      { headers: { cookie: `infochange_oauth=${stateCookie}` } },
    );
    expect(response.headers.get("location")).toBe("/login?oauth_error=CANCELLED");
  });

  it("una cuenta sin contrasena no entra por el formulario de contrasena", async () => {
    githubProfile = { ...githubProfile, id: 9003, login: "solooauth" };
    githubProfile.emails = [{ email: "solooauth@example.com", primary: true, verified: true }];
    await loginWithGithub();

    const response = await new TestClient().post("/api/auth/login", {
      username: "solooauth",
      password: "cualquier-cosa-123",
    });
    expect(response.status).toBe(401);
  });
});

describe("vincular y desvincular", () => {
  it("vincula GitHub a una cuenta con contrasena y despues permite entrar con el", async () => {
    const client = new TestClient();
    const registration = await client.post("/api/auth/register", registrationFor("vinculada"));
    const session = cookieValue(registration.headers, "infochange_session")!;

    githubProfile = { ...githubProfile, id: 9100, login: "gh-vinculada" };
    githubProfile.emails = [{ email: "distinto@example.com", primary: true, verified: true }];

    const { location, stateCookie } = await start("?mode=link", {
      cookie: `infochange_session=${session}`,
    });
    const linked = await callback(
      location.searchParams.get("state")!,
      stateCookie,
      `infochange_session=${session}`,
    );
    expect(linked.location).toBe("/dashboard?tab=ajustes&oauth=linked");

    const accounts = await client.get("/api/auth/oauth/accounts");
    expect(accounts.body.accounts.map((a: { provider: string }) => a.provider)).toEqual(["github"]);

    // Ahora GitHub lleva a la cuenta vinculada, no crea otra.
    const login = await loginWithGithub();
    expect((await meWith(login.session!)).user?.username).toBe("vinculada");

    // Con contrasena, desvincular esta permitido.
    const unlink = await client.request("DELETE", "/api/auth/oauth/accounts/github");
    expect(unlink.status).toBe(200);
  });

  it("vincular exige tener la sesion abierta", async () => {
    const response = await app.request("http://localhost/api/auth/oauth/github?mode=link");
    expect(response.headers.get("location")).toBe(
      "/dashboard?tab=ajustes&oauth_error=SESSION_EXPIRED",
    );
  });

  it("no deja quitar la unica forma de entrar", async () => {
    githubProfile = { ...githubProfile, id: 9200, login: "unica" };
    githubProfile.emails = [{ email: "unica@example.com", primary: true, verified: true }];
    const { session } = await loginWithGithub();

    const response = await app.request("http://localhost/api/auth/oauth/accounts/github", {
      method: "DELETE",
      headers: { cookie: `infochange_session=${session}` },
    });
    expect(response.status).toBe(409);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      "LAST_LOGIN_METHOD",
    );
  });
});
