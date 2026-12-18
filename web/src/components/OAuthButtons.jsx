import { useOAuthProviders } from "../hooks/useOAuth";
import { endpoints } from "../lib/endpoints";
import { PROVIDER_ICONS } from "../lib/oauthProviders";

/**
 * Botones "Continuar con ...". Son enlaces normales: el navegador entero va al
 * proveedor y vuelve, asi que no hay `fetch` ni token en JavaScript. Solo se
 * pintan los proveedores que el servidor tiene configurados.
 */
export default function OAuthButtons({ redirect, divider = "o con tu usuario" }) {
  const { data: providers } = useOAuthProviders();

  if (!providers || providers.length === 0) return null;

  return (
    <div className="ic-oauth">
      <div className="d-grid gap-2">
        {providers.map((provider) => {
          const Icon = PROVIDER_ICONS[provider.id];
          return (
            <a
              key={provider.id}
              className="btn btn-light btn-lg ic-oauth__btn"
              href={endpoints.oauth.startUrl(provider.id, { redirect })}
            >
              {Icon ? <Icon aria-hidden="true" /> : null}
              Continuar con {provider.name}
            </a>
          );
        })}
      </div>
      {divider ? (
        <p className="ic-oauth__divider" role="separator">
          <span>{divider}</span>
        </p>
      ) : null}
    </div>
  );
}
