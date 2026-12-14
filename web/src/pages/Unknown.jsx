import { Link } from "react-router-dom";

import { ArrowLeft } from "../lib/icons";

export default function Unknown() {
  return (
    <div className="ic-container py-4 py-md-5">
      <div className="row align-items-center g-4">
        <div className="col-lg-7">
          <p className="ic-404" aria-hidden="true">
            404
          </p>
        </div>
        <div className="col-lg-5">
          <p className="ic-eyebrow">Página no encontrada</p>
          <h1 className="display-6 fw-bold mb-3">Esta moneda no cotiza aquí.</h1>
          <p className="text-secondary mb-4">
            La dirección no existe o ha cambiado. Vuelve al inicio o consulta el
            mercado.
          </p>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/" className="btn btn-primary">
              <ArrowLeft aria-hidden="true" /> Volver al inicio
            </Link>
            <Link to="/coins" className="btn btn-light">
              Ver monedas
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
