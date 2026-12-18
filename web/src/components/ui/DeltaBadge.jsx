import { formatPercent } from "../../lib/format";

/** Variacion porcentual con flecha y color; el signo tambien va en el texto. */
export default function DeltaBadge({ value, className = "" }) {
  const numeric = Number(value);
  const direction = !Number.isFinite(numeric) || numeric === 0 ? "flat" : numeric > 0 ? "up" : "down";

  return (
    <span className={`ic-delta ic-delta--${direction} ${className}`.trim()}>
      <span aria-hidden="true">{direction === "up" ? "▲" : direction === "down" ? "▼" : "■"}</span>
      {formatPercent(numeric)}
    </span>
  );
}
