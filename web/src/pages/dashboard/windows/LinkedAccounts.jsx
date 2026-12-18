import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

import Panel from "../../../components/ui/Panel";
import {
  oauthErrorMessage,
  useLinkedAccounts,
  useOAuthProviders,
  useUnlinkAccount,
} from "../../../hooks/useOAuth";
import { endpoints } from "../../../lib/endpoints";
import { formatDate } from "../../../lib/format";
import { PROVIDER_ICONS } from "../../../lib/oauthProviders";
import { useToast } from "../../../providers/ToastProvider";

const SETTINGS = "/dashboard?tab=ajustes";

/**
 * Cuentas de Google o GitHub vinculadas. Vincular es la unica forma de usar un
 * proveedor con una cuenta que ya existia: el servidor nunca las casa solas por
 * el correo.
 */
export default function LinkedAccounts() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const { data: providers, isPending: loadingProviders } = useOAuthProviders();
  const { data, isPending } = useLinkedAccounts();
  const unlink = useUnlinkAccount();

  // Resultado de la vuelta del proveedor: se avisa una vez y se limpia la URL.
  useEffect(() => {
    const ok = params.get("oauth");
    const error = params.get("oauth_error");
    if (!ok && !error) return;
    if (ok === "linked") toast.success("Cuenta vinculada", "Ya puedes entrar también con ella.");
    if (error) toast.error("No se ha podido vincular", oauthErrorMessage(error));
    setParams({ tab: "ajustes" }, { replace: true });
  }, [params, setParams, toast]);

  if (loadingProviders) return null;
  if (!providers || providers.length === 0) return null;

  const linked = new Map((data?.accounts ?? []).map((account) => [account.provider, account]));
  const onlyWayIn = data && !data.hasPassword && linked.size === 1;

  const remove = async (provider, name) => {
    try {
      await unlink.mutateAsync(provider);
      toast.success(`${name} desvinculado`);
    } catch (error) {
      toast.error("No se ha podido desvincular", error.message);
    }
  };

  return (
    <Panel title="Cuentas vinculadas">
      {isPending ? (
        <p className="text-secondary mb-0">Cargando…</p>
      ) : (
        <>
          <ul className="ic-rows">
            {providers.map((provider) => {
              const Icon = PROVIDER_ICONS[provider.id];
              const account = linked.get(provider.id);
              return (
                <li className="ic-row" key={provider.id}>
                  <span className="ic-method-icon" aria-hidden="true">
                    {Icon ? <Icon /> : null}
                  </span>
                  <div className="ic-row__main">
                    <p className="ic-row__title">{provider.name}</p>
                    <p className="ic-row__meta">
                      {account
                        ? `${account.email ?? "Vinculada"} · desde ${formatDate(account.createdAt)}`
                        : "No vinculada"}
                    </p>
                  </div>
                  {account ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-light"
                      disabled={unlink.isPending || onlyWayIn}
                      title={onlyWayIn ? "Es tu única forma de entrar" : undefined}
                      onClick={() => remove(provider.id, provider.name)}
                    >
                      Desvincular
                    </button>
                  ) : (
                    <a
                      className="btn btn-sm btn-primary"
                      href={endpoints.oauth.startUrl(provider.id, {
                        mode: "link",
                        redirect: SETTINGS,
                      })}
                    >
                      Vincular
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {onlyWayIn ? (
            <p className="form-text mb-0 mt-2">
              Tu cuenta no tiene contraseña: no puedes quitar tu única forma de entrar.
            </p>
          ) : null}
        </>
      )}
    </Panel>
  );
}
