import { Link } from "react-router-dom";

import { CheckCircleFill } from "../../../lib/icons";
import { formatUsd } from "../../../lib/format";

/**
 * Solo se llega aqui cuando la operacion ha terminado bien. Un fallo se muestra
 * en el paso anterior, con el mensaje del servidor y la opcion de reintentar.
 */
export default function PaymentCompleted({ cart }) {
  const isDeposit = cart.action === "in";

  return (
    <div className="text-center py-3" role="status">
      <CheckCircleFill className="ic-pay-done" aria-hidden="true" />
      <h2 className="h3 fw-bold mt-3">
        {isDeposit ? "¡Saldo añadido!" : "¡Retirada completada!"}
      </h2>
      <p className="text-secondary mb-4">
        {isDeposit
          ? `Se han añadido ${formatUsd(cart.amount)} a tu cartera.`
          : `Se han retirado ${formatUsd(cart.amount)} de tu cartera.`}
      </p>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        <Link to="/dashboard" className="btn btn-primary">
          Ver mi cartera
        </Link>
        {isDeposit ? (
          <Link to="/trading" className="btn btn-light">
            Ir a operar
          </Link>
        ) : null}
      </div>
    </div>
  );
}
