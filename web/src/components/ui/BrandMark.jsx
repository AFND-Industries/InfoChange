/**
 * Logotipo: la palabra "Infochange" y la moneda cian con sombra dura, tal y
 * como estan en docs/design/banner, pero en CSS en lugar de un PNG de 200x50
 * (escala, respeta el tema oscuro y pesa cero).
 */
export default function BrandMark({ size = "md", product, className = "" }) {
  return (
    <span className={`ic-brand ic-brand--${size} ${className}`.trim()}>
      <span className="ic-brand__word">
        Info<span className="ic-brand__rest">{product ?? "change"}</span>
      </span>
      <CoinGlyph />
    </span>
  );
}

export function CoinGlyph({ accent = "var(--ic-cyan)", glyph = "$", className = "" }) {
  return (
    <span
      className={`ic-coin ${className}`.trim()}
      style={{ "--ic-coin-bg": accent }}
      aria-hidden="true"
    >
      {glyph}
    </span>
  );
}
