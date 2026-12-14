import { CoinGlyph } from "./ui/BrandMark";

/**
 * Velo de "operacion en curso". Se controla con una prop, asi que su estado
 * no puede desincronizarse del de la operacion (el antiguo `LoadingScreen` se
 * manejaba con `getElementById` desde cuatro pantallas y podia quedarse puesto).
 */
export default function BusyOverlay({ show, label = "Procesando…" }) {
  if (!show) return null;

  return (
    <div className="ic-busy" role="status" aria-live="polite">
      <div className="ic-busy__card">
        <CoinGlyph />
        <span>{label}</span>
      </div>
    </div>
  );
}
