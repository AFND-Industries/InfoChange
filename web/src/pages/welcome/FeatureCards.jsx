import { Link } from "react-router-dom";

import { ArrowUpRight, CoinIcon, GraphUpArrow, Wallet2 } from "../../lib/icons";
import SectionHeading from "./SectionHeading";

/**
 * Las tres secciones de la aplicacion. Cada tarjeta es entera un enlace (antes
 * era un <button> metido dentro de un <a>, que no es HTML valido y confundia a
 * los lectores de pantalla).
 */
const CARDS = [
  {
    to: "/coins",
    icon: <CoinIcon />,
    title: "Monedas",
    text: "Cotización, volumen y variación de cada activo, con ficha, gráfico y noticias.",
  },
  {
    to: "/trading",
    icon: <GraphUpArrow />,
    title: "Trading",
    text: "Gráficos interactivos y compraventa al precio de mercado, en modo novato o profesional.",
  },
  {
    to: "/dashboard",
    icon: <Wallet2 />,
    title: "Tu cartera",
    text: "Saldo valorado al momento, historial descargable en PDF y envíos a otros usuarios.",
  },
];

export default function FeatureCards() {
  return (
    <section className="ic-container ic-section" aria-labelledby="secciones">
      <SectionHeading index="02" id="secciones" kicker="Qué puedes hacer">
        Todo lo de un exchange, sin el riesgo
      </SectionHeading>
      <div className="ic-features">
        {CARDS.map((card, index) => (
          <div key={card.to}>
            <Link to={card.to} className="ic-feature">
              <span className="d-flex justify-content-between align-items-start">
                <span className="ic-feature__icon" aria-hidden="true">
                  {card.icon}
                </span>
                <span className="ic-mono small text-secondary">
                  {String(index + 1).padStart(2, "0")}
                </span>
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
