import { Bank, CreditCard2Front, Paypal } from "../../../lib/icons";

/**
 * Primer paso: elegir medio. Al ingresar saldo se paga con tarjeta y al
 * retirarlo se cobra en una cuenta bancaria; PayPal sirve para ambos.
 */
export default function SelectPayMethod({ action, onSelect }) {
  const isDeposit = action === "in";

  const options = [
    isDeposit
      ? {
          type: "CARD",
          icon: <CreditCard2Front />,
          title: "Tarjeta",
          text: "Débito o crédito. Usa un número inventado.",
        }
      : {
          type: "IBAN",
          icon: <Bank />,
          title: "Cuenta bancaria",
          text: "Transferencia a un IBAN.",
        },
    {
      type: "PAYPAL",
      icon: <Paypal />,
      title: "PayPal",
      text: isDeposit ? "Paga con tu correo de PayPal." : "Recíbelo en tu correo de PayPal.",
    },
  ];

  return (
    <>
      <h2 className="h4 fw-bold mb-3">
        ¿Cómo quieres {isDeposit ? "pagar" : "recibir el dinero"}?
      </h2>
      <div className="row g-3">
        {options.map((option) => (
          <div className="col-sm-6" key={option.type}>
            <button
              type="button"
              className="ic-choice"
              style={{ "--ic-accent": "var(--ic-cyan)" }}
              onClick={() => onSelect(option.type)}
            >
              <span className="ic-choice__icon" aria-hidden="true">
                {option.icon}
              </span>
              <span className="ic-choice__title">{option.title}</span>
              <span className="ic-choice__text">{option.text}</span>
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
