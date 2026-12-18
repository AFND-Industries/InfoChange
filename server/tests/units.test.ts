import { describe, expect, it } from "vitest";

import { money, parseAmount, toStorage } from "../src/lib/money.js";
import { hashPassword, verifyPassword } from "../src/lib/password.js";
import {
  createSessionToken,
  readSessionToken,
} from "../src/lib/session.js";
import { redactQueryParams } from "../src/middleware/error-handler.js";
import { isRetryableTransactionError, withTransactionRetry } from "../src/lib/retry.js";
import { amountSchema, maskPaymentMethod } from "../src/schemas.js";

describe("contrasenas", () => {
  it("genera un hash distinto para la misma contrasena", async () => {
    const [first, second] = await Promise.all([
      hashPassword("contrasena123"),
      hashPassword("contrasena123"),
    ]);

    // Al llevar sal aleatoria, dos hashes de la misma contrasena no coinciden.
    // El SHA-256 sin sal de la version anterior producia siempre el mismo valor,
    // lo que permitia atacarlos en bloque con una tabla precalculada.
    expect(first).not.toBe(second);
    expect(first.startsWith("scrypt$32768$8$1$")).toBe(true);
  });

  it("verifica correctamente", async () => {
    const stored = await hashPassword("contrasena123");

    expect(await verifyPassword("contrasena123", stored)).toBe(true);
    expect(await verifyPassword("contrasena124", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("no acepta un hash con formato corrupto", async () => {
    for (const stored of [
      "",
      "sha256$abc",
      "scrypt$abc",
      "scrypt$32768$8$1$$",
      "scrypt$x$y$z$c2FsdA==$aGFzaA==",
    ]) {
      expect(await verifyPassword("contrasena123", stored)).toBe(false);
    }
  });
});

describe("sesion", () => {
  it("firma y vuelve a leer las reclamaciones", async () => {
    const token = await createSessionToken({ userId: 42, role: "admin", version: 3 });
    expect(await readSessionToken(token)).toEqual({
      userId: 42,
      role: "admin",
      version: 3,
    });
  });

  it("descarta un token manipulado", async () => {
    const token = await createSessionToken({ userId: 42, role: "user", version: 0 });
    const [header, , signature] = token.split(".");

    // Cambiar el rol dentro del payload invalida la firma.
    const tampered = `${header}.${Buffer.from(
      JSON.stringify({ role: "admin", sub: "42", iss: "infochange" }),
    ).toString("base64url")}.${signature}`;

    expect(await readSessionToken(tampered)).toBeNull();
    expect(await readSessionToken("cualquier.cosa.rara")).toBeNull();
    expect(await readSessionToken("")).toBeNull();
  });
});

describe("importes", () => {
  it("acepta solo cantidades positivas y finitas", () => {
    expect(parseAmount("10.5")?.toFixed()).toBe("10.5");
    expect(parseAmount(3)?.toFixed()).toBe("3");

    for (const invalid of ["-1", "0", "abc", "", "NaN", "Infinity", null, {}]) {
      expect(parseAmount(invalid)).toBeNull();
    }
  });

  it("no acumula error al sumar en decimal", () => {
    // 0,1 + 0,2 con numeros en coma flotante da 0,30000000000000004.
    expect(money("0.1").plus("0.2").toFixed()).toBe("0.3");
    expect(0.1 + 0.2).not.toBe(0.3);
  });

  it("trunca hacia abajo al persistir, nunca redondea al alza", () => {
    // Redondear al alza en un saldo equivale a crear dinero de la nada, asi que
    // se corta en los 18 decimales que admite la columna. Se compara la cadena
    // que se guarda de verdad: convertirla a `Number` volveria a meter el error
    // de coma flotante que precisamente se quiere evitar (daria 2 exacto).
    expect(toStorage(money("1.9999999999999999999999"))).toBe(
      "1.999999999999999999",
    );
    expect(toStorage(money("0.000000000000000000999"))).toBe("0");
    expect(toStorage(money("1234.5"))).toBe("1234.5");
  });
});

describe("enmascarado de medios de pago", () => {
  it("conserva solo lo justo para reconocer el medio", () => {
    expect(
      maskPaymentMethod({
        type: "CARD",
        holder: "Ada",
        number: "4111111111111111",
        expiry: "12/30",
      }),
    ).toBe("**** **** **** 1111");

    expect(
      maskPaymentMethod({
        type: "IBAN",
        holder: "Ada",
        iban: "ES9121000418450200051332",
      }),
    ).toBe("ES91 **** 1332");

    expect(maskPaymentMethod({ type: "PAYPAL", email: "ada@example.com" })).toBe(
      "ad***@example.com",
    );
  });
});

describe("importes", () => {
  it("admite hasta 18 decimales, que es lo que guarda la base de datos", () => {
    expect(amountSchema.safeParse("0.000000000000000001").success).toBe(true);
    // Con 19 decimales el importe se truncaba a 0 al guardarlo y la operacion
    // terminaba en un 500 por la restriccion CHECK.
    expect(amountSchema.safeParse("0.0000000000000000001").success).toBe(false);
  });
});

describe("reintento de transacciones", () => {
  const deadlock = Object.assign(new Error("Failed query"), {
    cause: Object.assign(new Error("deadlock detected"), { code: "40P01" }),
  });

  it("reconoce interbloqueos aunque vengan envueltos por Drizzle", () => {
    expect(isRetryableTransactionError(deadlock)).toBe(true);
    expect(isRetryableTransactionError(new Error("otra cosa"))).toBe(false);
  });

  it("repite la transaccion tras un interbloqueo", async () => {
    let calls = 0;
    const result = await withTransactionRetry(async () => {
      calls += 1;
      if (calls === 1) throw deadlock;
      return "ok";
    });

    expect(result).toBe("ok");
    expect(calls).toBe(2);
  });

  it("no repite errores de negocio", async () => {
    let calls = 0;
    await expect(
      withTransactionRetry(async () => {
        calls += 1;
        throw new Error("saldo insuficiente");
      }),
    ).rejects.toThrow("saldo insuficiente");
    expect(calls).toBe(1);
  });
});

describe("registro de errores", () => {
  it("omite los valores enlazados de una consulta fallida", () => {
    const message =
      'Failed query: insert into "users" ("email", "password_hash") values ($1, $2)\n' +
      "params: ada@example.com,scrypt$32768$8$1$sal$hash\n" +
      "    at PgPreparedQuery.queryWithCache (node_modules/drizzle-orm/pg-core/session.js:41:15)";

    const redacted = redactQueryParams(message);
    expect(redacted).toContain('insert into "users"');
    expect(redacted).toContain("params: [omitidos]");
    expect(redacted).toContain("at PgPreparedQuery");
    expect(redacted).not.toContain("ada@example.com");
    expect(redacted).not.toContain("scrypt$");
  });
});
