import { formatAsset, formatPrice, formatUsd } from "../../lib/format";

const priceOrDash = (value) =>
  Number.isFinite(Number(value)) && value !== undefined ? `${formatPrice(value)} $` : "—";

/**
 * Cifras de las ultimas 24 h, tal cual las publica Binance. Se retiran la
 * "capitalizacion" y el ratio volumen/capitalizacion que se mostraban antes:
 * se calculaban como volumen x precio porque la API no publica el suministro
 * circulante, asi que eran otra forma de escribir el volumen y el ratio salia
 * siempre en torno a 1.
 */
export default function CoinStats({ ticker, asset }) {
  if (!ticker) {
    return <p className="text-secondary mb-0">Esta moneda no cotiza contra el dólar.</p>;
  }

  const rows = [
    { label: "Máximo", value: priceOrDash(ticker.highPrice) },
    { label: "Mínimo", value: priceOrDash(ticker.lowPrice) },
    { label: "Volumen en $", value: formatUsd(ticker.quoteVolume) },
    { label: `Volumen en ${asset}`, value: formatAsset(ticker.volume, 2) },
  ];

  return (
    <dl className="ic-dl">
      {rows.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt>{label}</dt>
          <dd className="ic-numeric text-end">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
