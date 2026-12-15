import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { endpoints, type OAuthProviderId } from "../lib/endpoints";
import { queryKeys } from "../lib/query-client";

/** Proveedores configurados. Si falla, simplemente no se ofrecen botones. */
export function useOAuthProviders() {
  return useQuery({
    queryKey: queryKeys.oauthProviders,
    queryFn: () => endpoints.oauth.providers(),
    staleTime: 5 * 60 * 1000,
    retry: false,
    select: (data) => data.providers,
  });
}

export function useLinkedAccounts(enabled = true) {
  return useQuery({
    queryKey: queryKeys.oauthAccounts,
    queryFn: () => endpoints.oauth.accounts(),
    enabled,
  });
}

export function useUnlinkAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (provider: OAuthProviderId) => endpoints.oauth.unlink(provider),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.oauthAccounts }),
  });
}

/** Textos para los codigos con los que vuelve el servidor tras un intento fallido. */
export const OAUTH_ERRORS: Record<string, string> = {
  CANCELLED: "Has cancelado el acceso con el proveedor.",
  INVALID_STATE:
    "La solicitud ha caducado o no es válida. Vuelve a intentarlo desde esta misma pestaña.",
  PROVIDER_ERROR: "El proveedor no ha respondido. Inténtalo de nuevo en unos minutos.",
  PROVIDER_UNAVAILABLE: "Ese proveedor no está disponible.",
  EMAIL_NOT_VERIFIED:
    "Tu cuenta del proveedor no tiene un correo verificado. Verifícalo allí y vuelve a intentarlo.",
  EMAIL_IN_USE:
    "Ya hay una cuenta con ese correo. Entra con tu usuario y contraseña y vincula el proveedor desde Ajustes.",
  SESSION_EXPIRED: "Tu sesión ha caducado. Vuelve a entrar e inténtalo otra vez.",
  ALREADY_LINKED: "Esa cuenta del proveedor ya está vinculada a otro usuario de InfoChange.",
  PROVIDER_ALREADY_LINKED: "Ya tienes otra cuenta de ese proveedor vinculada.",
};

export const oauthErrorMessage = (code: string | null): string | null =>
  code ? (OAUTH_ERRORS[code] ?? "No se ha podido completar el acceso con el proveedor.") : null;
