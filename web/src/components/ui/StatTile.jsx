import { formatPercent } from "../../lib/format";

/** Cifra destacada: etiqueta, valor en mono y, opcional, la variacion. */
export default function StatTile({ label, value, delta, hint, accent, className = "" }) {
  const numericDelta = delta === undefined || delta === null ? null : Number(delta);
  const direction =
    numericDelta === null ? null : numericDelta > 0 ? "up" : numericDelta < 0 ? "down" : "flat";

  return (
    <div
      className={`ic-stat ${className}`.trim()}
      style={accent ? { "--ic-accent": accent } : undefined}
    >
      <p className="ic-stat__label">{label}</p>
      <p className="ic-stat__value ic-numeric">{value}</p>
      {direction ? (
        <p className={`ic-stat__delta ic-delta ic-delta--${direction}`}>
          <span aria-hidden="true">{direction === "up" ? "▲" : direction === "down" ? "▼" : "■"}</span>{" "}
          {formatPercent(numericDelta)}
        </p>
      ) : null}
      {hint ? <p className="ic-stat__hint">{hint}</p> : null}
    </div>
  );
}
