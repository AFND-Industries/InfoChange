import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { ArrowRight } from "../../lib/icons";

/**
 * Acceso rapido desde la portada: recoge el usuario o correo y lo lleva a
 * /login, que lo lee del state de la navegacion para rellenar su formulario.
 * (Antes pedia solo "correo", pero el login acepta las dos cosas.)
 */
export default function EmailPrompt() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate("/login", { state: { email: identifier } });
  };

  return (
    <div className="ic-cta">
      <div>
        <h2 className="ic-cta__title">¿Ya tienes cuenta?</h2>
        <p className="mb-0">Escribe tu usuario o correo y continúa donde lo dejaste.</p>
      </div>
      <form className="ic-cta__form" onSubmit={handleSubmit}>
        <label htmlFor="quick-login" className="visually-hidden">
          Usuario o correo electrónico
        </label>
        <input
          id="quick-login"
          type="text"
          className="form-control"
          placeholder="Usuario o correo"
          autoComplete="username"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          Entrar <ArrowRight aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
