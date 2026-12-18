import { Link } from "react-router-dom";

import { ArrowLeft } from "../lib/icons";
import { ThemeToggle } from "./Header";
import BrandMark from "./ui/BrandMark";

/**
 * Marco de las pantallas a pantalla completa (acceso, alta, pago): sin la
 * navegacion principal, pero con la marca, la vuelta atras y el tema, que
 * antes faltaban y dejaban la pantalla sin identidad.
 */
export default function AuthLayout({
  children,
  back = { to: "/", label: "Volver al inicio" },
  aside,
  wide = false,
}) {
  return (
    <div className="ic-auth">
      <div className="ic-container ic-auth__top">
        <Link to="/" className="ic-brand" aria-label="InfoChange, ir al inicio">
          <BrandMark />
        </Link>
        <div className="d-flex align-items-center gap-2">
          {aside}
          {back ? (
            <Link to={back.to} className="btn btn-light btn-sm">
              <ArrowLeft aria-hidden="true" />
              <span className="d-none d-sm-inline">{back.label}</span>
            </Link>
          ) : null}
          <ThemeToggle />
        </div>
      </div>

      <main id="contenido" className="ic-container ic-auth__body">
        <div className={`ic-auth__card${wide ? " ic-auth__card--wide" : ""}`}>{children}</div>
      </main>

      <p className="ic-auth__foot mb-0">Simulador · Ningún dato bancario es real</p>
    </div>
  );
}
