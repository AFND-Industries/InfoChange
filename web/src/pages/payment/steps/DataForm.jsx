import { useState } from "react";

import { ArrowLeft, ArrowRight } from "../../../lib/icons";

const INCOMPLETE =
  "Debe rellenar todos los campos del formulario para continuar con el pago";

/**
 * Formularios del medio de pago. Lo que recogen viaja al servidor como union
 * discriminada:
 *
 *   { type: "CARD",   holder, number, expiry: "MM/AA" }
 *   { type: "IBAN",   holder, iban }
 *   { type: "PAYPAL", email }
 *
 * El servidor valida lo mismo y solo guarda una referencia enmascarada.
 *
 * Ya no se pide el CVV, y los campos no usan `autocomplete="cc-*"`: con esas
 * pistas el navegador ofrecia rellenar las tarjetas reales guardadas, y este
 * es un simulador que no tiene por que recibirlas nunca.
 */
function SimulatorNotice() {
  return (
    <div className="alert alert-warning small" role="note">
      <strong>No uses datos reales.</strong> InfoPay es un simulador: no cobra nada y
      solo conserva una referencia enmascarada (por ejemplo, los cuatro últimos
      dígitos).
    </div>
  );
}

function FormShell({ title, error, onSubmit, onBack, children }) {
  return (
    <form
      noValidate
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="h4 fw-bold mb-3">{title}</h2>
      <SimulatorNotice />
      {children}
      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}
      <div className="d-flex justify-content-between gap-2 mt-4">
        <button type="button" className="btn btn-light" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> Atrás
        </button>
        <button type="submit" className="btn btn-primary">
          Revisar <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

/** "2027-05" (input de tipo month) -> "05/27" (lo que espera la API). */
function toApiExpiry(value) {
  const [year, month] = value.split("-");
  return `${month}/${year.slice(-2)}`;
}

function toMonthInput(expiry) {
  if (!expiry) return "";
  const [month, year] = expiry.split("/");
  return `20${year}-${month}`;
}

export function CardForm({ method, onSubmit, onBack }) {
  const [holder, setHolder] = useState(method.holder ?? "");
  const [number, setNumber] = useState(method.number ?? "");
  const [expiry, setExpiry] = useState(toMonthInput(method.expiry));
  const [error, setError] = useState("");

  const submit = () => {
    // El servidor tolera espacios y guiones, asi que se limpian antes de validar.
    const digits = number.replace(/[\s-]/g, "");

    if (!holder.trim() || !digits || !expiry) {
      setError(INCOMPLETE);
      return;
    }
    if (!/^\d{13,19}$/.test(digits)) {
      setError("El número de tarjeta debe tener entre 13 y 19 dígitos.");
      return;
    }
    if (expiry < new Date().toISOString().slice(0, 7)) {
      setError("La tarjeta está caducada.");
      return;
    }

    setError("");
    onSubmit({
      type: "CARD",
      holder: holder.trim(),
      number: digits,
      expiry: toApiExpiry(expiry),
    });
  };

  return (
    <FormShell
      title="Datos de la tarjeta"
      error={error}
      onSubmit={submit}
      onBack={onBack}
    >
      <div className="mb-3">
        <label htmlFor="holderInput" className="form-label">
          Titular de la tarjeta
        </label>
        <input
          id="holderInput"
          type="text"
          autoComplete="off"
          value={holder}
          onChange={(event) => setHolder(event.target.value)}
          className="form-control"
        />
      </div>
      <div className="mb-3">
        <label htmlFor="cardInput" className="form-label">
          Número de tarjeta
        </label>
        <input
          id="cardInput"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={23}
          placeholder="4111 1111 1111 1111"
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          className="form-control"
        />
      </div>
      <div className="mb-3" style={{ maxWidth: "16rem" }}>
        <label htmlFor="dateInput" className="form-label">
          Caducidad
        </label>
        <input
          id="dateInput"
          type="month"
          autoComplete="off"
          value={expiry}
          onChange={(event) => setExpiry(event.target.value)}
          className="form-control"
        />
      </div>
    </FormShell>
  );
}

export function IbanForm({ method, onSubmit, onBack }) {
  const [holder, setHolder] = useState(method.holder ?? "");
  const [iban, setIban] = useState(method.iban ?? "");
  const [error, setError] = useState("");

  const submit = () => {
    const normalized = iban.replace(/\s/g, "").toUpperCase();

    if (!holder.trim() || !normalized) {
      setError(INCOMPLETE);
      return;
    }
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(normalized)) {
      setError("El IBAN no tiene un formato válido. Ejemplo: ES9121000418450200051332");
      return;
    }

    setError("");
    onSubmit({ type: "IBAN", holder: holder.trim(), iban: normalized });
  };

  return (
    <FormShell
      title="Cuenta bancaria"
      error={error}
      onSubmit={submit}
      onBack={onBack}
    >
      <div className="mb-3">
        <label htmlFor="ownerInput" className="form-label">
          Titular de la cuenta
        </label>
        <input
          id="ownerInput"
          type="text"
          autoComplete="off"
          value={holder}
          onChange={(event) => setHolder(event.target.value)}
          className="form-control"
        />
      </div>
      <div className="mb-3">
        <label htmlFor="ibanInput" className="form-label">
          IBAN de la cuenta
        </label>
        <input
          id="ibanInput"
          type="text"
          autoComplete="off"
          placeholder="ES91 2100 0418 4502 0005 1332"
          value={iban}
          onChange={(event) => setIban(event.target.value)}
          className="form-control"
        />
      </div>
    </FormShell>
  );
}

export function PaypalForm({ method, onSubmit, onBack }) {
  const [email, setEmail] = useState(method.email ?? "");
  const [error, setError] = useState("");

  const submit = () => {
    const normalized = email.trim().toLowerCase();

    if (!normalized) {
      setError(INCOMPLETE);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      setError("Introduzca una dirección de correo válida.");
      return;
    }

    setError("");
    onSubmit({ type: "PAYPAL", email: normalized });
  };

  return (
    <FormShell
      title="Cuenta de PayPal"
      error={error}
      onSubmit={submit}
      onBack={onBack}
    >
      <div className="mb-3">
        <label htmlFor="emailInput" className="form-label">
          Correo de PayPal
        </label>
        <input
          id="emailInput"
          type="email"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="form-control"
        />
      </div>
    </FormShell>
  );
}
