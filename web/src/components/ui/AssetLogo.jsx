import { useState } from "react";

/**
 * Logo de un activo. Si no hay ficha o la imagen falla, se pinta una moneda
 * con las iniciales en vez de un favicon generico: asi una cartera con varios
 * activos sin logo sigue siendo legible.
 */
export default function AssetLogo({ token, asset, size = 32, className = "" }) {
  const [failed, setFailed] = useState(false);
  const symbol = (asset ?? token?.symbol ?? "?").toUpperCase();
  const src = token?.logo;

  if (!src || failed) {
    return (
      <span
        className={`ic-asset-logo ic-asset-logo--fallback ${className}`.trim()}
        style={{ width: size, height: size, fontSize: Math.max(10, size * 0.34) }}
        aria-hidden="true"
      >
        {symbol.slice(0, 3)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={`ic-asset-logo ${className}`.trim()}
      onError={() => setFailed(true)}
    />
  );
}
