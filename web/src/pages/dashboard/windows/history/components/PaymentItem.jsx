import { formatDateTime, formatUsd } from "../../../../../lib/format";
import { PAYMENT_METHODS } from "../../../../../lib/paymentMethods";

function PaymentMethodIcon({ method }) {
  const { Icon } = PAYMENT_METHODS[method] ?? PAYMENT_METHODS.CARD;
  return (
    <span className="ic-method-icon" aria-hidden="true">
      <Icon />
    </span>
  );
}

export default function PaymentItem({ payment, owner }) {
  const isDeposit = payment.kind === "DEPOSIT";
  const method = PAYMENT_METHODS[payment.method];

  return (
    <li className="ic-row">
      <PaymentMethodIcon method={payment.method} />
      <div className="ic-row__main">
        <p className="ic-row__title">
          {owner ? <span className="me-1">@{owner} ·</span> : null}
          {isDeposit ? "Ingreso" : "Retirada"} · {method?.label ?? payment.method}
        </p>
        <p className="ic-row__meta ic-mono">{payment.methodReference ?? "—"}</p>
      </div>
      <div className="ic-row__end">
        <p className={`ic-row__title ic-numeric ${isDeposit ? "ic-change-positive" : "ic-change-negative"}`}>
          {isDeposit ? "+" : "−"}
          {formatUsd(payment.amount)}
        </p>
        <p className="ic-row__meta">{formatDateTime(payment.createdAt)}</p>
      </div>
    </li>
  );
}
