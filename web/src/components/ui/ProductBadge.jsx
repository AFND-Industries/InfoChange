import { CoinGlyph } from "./BrandMark";

/**
 * Sello de producto. Sustituye a los banners PNG de InfoBizum, InfoPay y
 * Admin: misma idea (moneda de color con sombra), pero adaptable y legible en
 * movil, donde el PNG al 25 % de ancho quedaba en un borron.
 */
const PRODUCTS = {
  change: { accent: "var(--ic-cyan)", glyph: "$", name: "change" },
  bizum: { accent: "var(--ic-bizum)", glyph: "⇄", name: "Bizum" },
  pay: { accent: "var(--ic-pay)", glyph: "€", name: "Pay" },
  admin: { accent: "var(--ic-admin)", glyph: "★", name: "Admin" },
};

export default function ProductBadge({ product = "change", tagline, className = "" }) {
  const { accent, glyph, name } = PRODUCTS[product] ?? PRODUCTS.change;

  return (
    <div className={`ic-product ${className}`.trim()} style={{ "--ic-accent": accent }}>
      <CoinGlyph accent={accent} glyph={glyph} className="ic-coin--lg" />
      <div>
        <div className="ic-product__name">
          Info<strong>{name}</strong>
        </div>
        {tagline ? <div className="ic-product__tagline">{tagline}</div> : null}
      </div>
    </div>
  );
}
