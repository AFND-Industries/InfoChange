import { CoinGlyph } from "./BrandMark";

/**
 * Sello de producto (InfoBizum, InfoPay, Admin). Sustituye a los banners PNG:
 * misma moneda que el logotipo, siempre en el cian de la marca, con el simbolo
 * de cada producto. Legible en movil, donde el PNG quedaba en un borron.
 */
const PRODUCTS = {
  change: { glyph: "$", name: "change" },
  bizum: { glyph: "⇄", name: "Bizum" },
  pay: { glyph: "€", name: "Pay" },
  admin: { glyph: "★", name: "Admin" },
};

export default function ProductBadge({ product = "change", tagline, className = "" }) {
  const { glyph, name } = PRODUCTS[product] ?? PRODUCTS.change;

  return (
    <div className={`ic-product ${className}`.trim()}>
      <CoinGlyph glyph={glyph} className="ic-coin--lg" />
      <div>
        <div className="ic-product__name">
          Info<strong>{name}</strong>
        </div>
        {tagline ? <div className="ic-product__tagline">{tagline}</div> : null}
      </div>
    </div>
  );
}
