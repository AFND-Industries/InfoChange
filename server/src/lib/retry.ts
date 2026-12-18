/**
 * Codigos de Postgres que significan "vuelve a intentarlo": interbloqueo y
 * fallo de serializacion. Una transferencia de A a B y otra de B a A que
 * coinciden en el tiempo bloquean las mismas filas en orden inverso; Postgres
 * aborta una de las dos con 40P01 y, sin reintento, el usuario veia un 500.
 */
const RETRYABLE_CODES = new Set(["40P01", "40001"]);

function postgresCode(error: unknown): string | undefined {
  // Drizzle envuelve el error del driver; el codigo puede estar en `cause`.
  let current: unknown = error;
  for (let depth = 0; depth < 4 && current; depth += 1) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string") return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

export function isRetryableTransactionError(error: unknown): boolean {
  const code = postgresCode(error);
  return code !== undefined && RETRYABLE_CODES.has(code);
}

/** Ejecuta una transaccion y la repite si Postgres la aborta por concurrencia. */
export async function withTransactionRetry<T>(
  run: () => Promise<T>,
  attempts = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= attempts || !isRetryableTransactionError(error)) throw error;
      // Un respiro corto y algo aleatorio para que las dos transacciones no
      // vuelvan a chocar exactamente igual.
      await new Promise((resolve) => setTimeout(resolve, 10 + Math.random() * 40 * attempt));
    }
  }
}
