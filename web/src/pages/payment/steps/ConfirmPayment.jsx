import { formatUsd } from "../../../lib/format";
import { PAYMENT_METHODS } from "../../../lib/paymentMethods";

/** Mismo enmascarado que aplica el servidor al guardar la referencia. */
const maskCard = (number) => `•••• •••• •••• ${number.slice(-4)}`;
const maskIban = (iban) => `${iban.slice(0, 4)} •••• ${iban.slice(-4)}`;

function methodRows(method) {
  if (method.type === "PAYPAL") return [{ label: "Cuenta", value: method.email }];
  if (method.type === "CARD")
    return [
      { label: "Titular", value: method.holder },
      { label: "Tarjeta", value: maskCard(method.number) },
    ];
  return [
    { label: "Titular", value: method.holder },
    { label: "IBAN", value: maskIban(method.iban) },
  ];
}

export default function ConfirmPayment({
  cart,
  method,
  available,
  error,
  pending,
  onConfirm,
  onBack,
}) {
  const isDeposit = cart.action === "in";

  // Retirar mas de lo que hay no llega ni a salir: el servidor lo rechazaria
  // igualmente, pero asi el aviso es inmediato.
  const insufficient = !isDeposit && Number(available) < Number(cart.amount);

  const rows = [
    { label: isDeposit ? "Importe a añadir" : "Importe a retirar", value: formatUsd(cart.amount) },
    ...(isDeposit ? [] : [{ label: "Saldo disponible", value: formatUsd(available) }]),
    { label: "Método", value: PAYMENT_METHODS[method.type]?.label ?? method.type },
    ...methodRows(method),
  ];

  return (
    <>
      <h2 className="h4 fw-bold mb-3">Revisa y confirma</h2>

      <dl className="ic-dl ic-receipt mb-4">
        {rows.map(({ label, value }) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd className="text-end ic-numeric">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="alert alert-warning">
        {isDeposit
          ? "Una vez confirmado, el saldo se añade al momento y no se puede devolver."
          : "Comprueba que los datos son correctos: la retirada no se puede deshacer."}
      </div>

      {insufficient ? (
        <div className="alert alert-danger" role="alert">
          No tienes saldo suficiente para esta retirada.
        </div>
      ) : null}
      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      <div className="d-flex justify-content-between gap-2">
        <button type="button" className="btn btn-light" onClick={onBack} disabled={pending}>
          Atrás
        </button>
        <button
          type="button"
          className="btn btn-warning btn-lg"
          onClick={onConfirm}
          disabled={pending || insufficient}
        >
          {isDeposit ? `Pagar ${formatUsd(cart.amount)}` : `Retirar ${formatUsd(cart.amount)}`}
        </button>
      </div>
    </>
  );
}
