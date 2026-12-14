import { Link } from "react-router-dom";

import { ArrowUpRight, CoinIcon, GraphUpArrow, Wallet2 } from "../../lib/icons";

/**
 * Las tres secciones de la aplicacion. Cada tarjeta es entera un enlace (antes
 * era un <button> metido dentro de un <a>, que no es HTML valido y confundia a
 * los lectores de pantalla).
 */
const CARDS = [
  {
    to: "/coins",
    icon: <CoinIcon />,
    accent: "var(--ic-cyan)",
    title: "Monedas",
    text: "Cotización, volumen y variación de cada activo, con ficha, gráfico y noticias.",
  },
  {
    to: "/trading",
    icon: <GraphUpArrow />,
    accent: "var(--ic-lime)",
    title: "Trading",
    text: "Gráficos interactivos y compraventa al precio de mercado, en modo novato o profesional.",
  },
  {
    to: "/dashboard",
    icon: <Wallet2 />,
    accent: "var(--ic-pay)",
    title: "Tu cartera",
    text: "Saldo valorado al momento, historial descargable en PDF y envíos a otros usuarios.",
  },
];

export default function FeatureCards() {
  return (
    <section className="ic-container ic-section" aria-labelledby="secciones">
      <p className="ic-eyebrow">Qué puedes hacer</p>
      <h2 id="secciones" className="ic-section__title">
        Todo lo de un exchange, sin el riesgo
      </h2>
      <div className="row g-4">
        {CARDS.map((card) => (
          <div className="col-md-4" key={card.to}>
            <Link to={card.to} className="ic-feature" style={{ "--ic-accent": card.accent }}>
              <span className="ic-feature__icon" aria-hidden="true">
                {card.icon}
              </span>
              <span className="ic-feature__title">
                {card.title}
                <ArrowUpRight aria-hidden="true" />
              </span>
              <span className="ic-feature__text">{card.text}</span>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
