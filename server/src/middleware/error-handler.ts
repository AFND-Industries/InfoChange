import type { Context, ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";

import { isProduction } from "../env.js";
import { ApiError } from "../lib/errors.js";
import type { AppEnv } from "../types.js";

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Unico punto donde se convierte una excepcion en respuesta. Solo salen al
 * exterior los errores declarados como `ApiError`; cualquier otra cosa se
 * registra en el servidor y se responde con un mensaje generico, para no
 * filtrar consultas SQL, rutas de ficheros ni trazas.
 */
export const onError: ErrorHandler<AppEnv> = (error, c) => {
  if (error instanceof ApiError) {
    return c.json<ErrorBody>(
      { error: { code: error.code, message: error.message, details: error.details } },
      error.status,
    );
  }

  if (error instanceof ZodError) {
    return c.json<ErrorBody>(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Los datos enviados no son validos.",
          details: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      400,
    );
  }

  // Cuerpo ausente o mal formado: es culpa de quien llama, no del servidor.
  if (error instanceof SyntaxError) {
    return c.json<ErrorBody>(
      {
        error: {
          code: "INVALID_JSON",
          message: "El cuerpo de la peticion no es JSON valido.",
        },
      },
      400,
    );
  }

  if (error instanceof HTTPException) {
    return c.json<ErrorBody>(
      { error: { code: "HTTP_ERROR", message: error.message } },
      error.status,
    );
  }

  console.error("[infochange] error no controlado", {
    path: c.req.path,
    method: c.req.method,
    error: describeError(error),
  });

  return c.json<ErrorBody>(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Se ha producido un error inesperado.",
        // En desarrollo si interesa ver la causa sin abrir los logs.
        details: isProduction() ? undefined : redactQueryParams(String(error)),
      },
    },
    500,
  );
};

/**
 * Drizzle envuelve los fallos de consulta en un error cuyo mensaje termina en
 * `params: ...` con todos los valores enlazados. En un alta eso incluye el hash
 * de la contrasena, el correo, el telefono y el documento de identidad, que
 * acababan copiados en los logs de Vercel. Se conserva la consulta (util para
 * depurar) y se omiten los valores.
 */
export function redactQueryParams(text: string): string {
  return text.replace(/\nparams: [\s\S]*?(?=\n\s+at |$)/g, "\nparams: [omitidos]");
}

function describeError(error: unknown): unknown {
  if (!(error instanceof Error)) return error;

  // Del error original de Postgres solo interesan el codigo y el mensaje; el
  // campo `detail` repite valores (por ejemplo `Key (email)=(...) already exists`).
  const cause = error.cause as { code?: unknown; message?: unknown } | undefined;

  return {
    message: redactQueryParams(error.message),
    stack: error.stack ? redactQueryParams(error.stack) : undefined,
    cause: cause ? { code: cause.code, message: cause.message } : undefined,
  };
}

export const onNotFound: NotFoundHandler<AppEnv> = (c: Context) =>
  c.json<ErrorBody>(
    { error: { code: "NOT_FOUND", message: "El recurso solicitado no existe." } },
    404,
  );
