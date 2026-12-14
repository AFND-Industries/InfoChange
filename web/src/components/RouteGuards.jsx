import { Navigate, useLocation } from "react-router-dom";

import { useSession } from "../hooks/useSession";
import { CoinGlyph } from "./ui/BrandMark";
import EmptyState from "./ui/EmptyState";

export function FullPageSpinner({ label = "Cargando…" }) {
  return (
    <div className="ic-loading" role="status" aria-live="polite" style={{ minHeight: "60vh" }}>
      <CoinGlyph className="ic-coin--lg ic-spin" />
      <span>{label}</span>
    </div>
  );
}

export function ServerUnavailable() {
  return (
    <div className="ic-container py-5" style={{ maxWidth: "42rem" }}>
      <EmptyState
        tone="danger"
        icon="⚡"
        title="No se puede conectar con el servidor"
        action={
          <button type="button" className="btn btn-dark" onClick={() => window.location.reload()}>
            Reintentar
          </button>
        }
      >
        La aplicación no ha podido contactar con la API. Puede tratarse de un corte
        momentáneo de conexión.
      </EmptyState>
    </div>
  );
}

/**
 * Guardias de ruta.
 *
 * El rol viene del servidor, que ademas lo vuelve a comprobar en cada
 * peticion: esto es unicamente para no ensenar una pantalla que va a fallar.
 */
export function RequireAuth({ children }) {
  const { status } = useSession();
  const location = useLocation();

  if (status === "loading") return <FullPageSpinner />;
  if (status === "offline") return <ServerUnavailable />;
  if (status === "anonymous") {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}

export function RequireAdmin({ children }) {
  const { status, isAdmin } = useSession();

  if (status === "loading") return <FullPageSpinner />;
  if (status === "offline") return <ServerUnavailable />;
  if (status === "anonymous") return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return children;
}

/** Para paginas publicas que igualmente necesitan datos de la API. */
export function RequireBackend({ children }) {
  const { status } = useSession();

  if (status === "loading") return <FullPageSpinner />;
  if (status === "offline") return <ServerUnavailable />;

  return children;
}

/** Login y registro: si ya hay sesion, no tiene sentido mostrarlos. */
export function RedirectIfAuthenticated({ children }) {
  const { status } = useSession();

  if (status === "loading") return <FullPageSpinner />;
  if (status === "authenticated") return <Navigate to="/dashboard" replace />;

  return children;
}
