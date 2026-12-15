import { Link } from "react-router-dom";

import TradingViewWidget from "../../components/TradingViewWidget";
import { ArrowRight } from "../../lib/icons";
import { useSession } from "../../hooks/useSession";
import EmailPrompt from "./EmailPrompt";
import FaqSection from "./FaqSection";
import FeatureCards from "./FeatureCards";
import SectionHeading from "./SectionHeading";

import "./welcome.css";

const FACTS = [
  { value: "10.000", unit: "USDT", label: "Saldo ficticio al registrarte" },
  { value: "0,065", unit: "%", label: "Comisión por operación" },
  { value: "24/7", unit: "", label: "Cotizaciones reales de Binance" },
];

const STEPS = [
  {
    n: "01",
    title: "Crea tu cuenta",
    text: "Sin tarjeta ni datos bancarios. Empiezas con 10.000 USDT de juguete.",
  },
  {
    n: "02",
    title: "Opera con precios reales",
    text: "Compra y vende al precio de mercado del momento, con gráficos en vivo.",
  },
  {
    n: "03",
    title: "Mide cómo lo haces",
    text: "Cartera valorada al minuto, historial exportable y transferencias entre usuarios.",
  },
];

/**
 * Portada. Es la unica pantalla que no va en un chunk aparte, asi que solo
 * contiene contenido estatico y el widget de TradingView: no necesita la API
 * para pintarse.
 */
export default function Welcome() {
  const { status } = useSession();
  const loggedIn = status === "authenticated";

  return (
    <div className="ic-welcome">
      <section className="ic-hero">
        <div className="ic-container">
          <p className="ic-status">
            <span className="ic-live-dot" aria-hidden="true" /> Mercado en vivo
            <span aria-hidden="true">/</span> Binance spot
            <span aria-hidden="true">/</span> Dinero ficticio
          </p>

          <div className="row g-4 g-lg-5 align-items-end">
            <div className="col-lg-7">
              <h1 className="ic-hero__title">
                Opera cripto real
                <br />
                con dinero <span className="ic-accent">de mentira</span>
                <span className="ic-cursor" aria-hidden="true" />
              </h1>
              <p className="ic-hero__lead">
                Aprende a comprar, vender y gestionar una cartera con las cotizaciones
                reales del mercado, sin arriesgar ni un euro.
              </p>
              <div className="d-flex flex-wrap gap-3 mt-4">
                {loggedIn ? (
                  <Link to="/trading" className="btn btn-primary btn-lg">
                    Ir a operar <ArrowRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Crear cuenta gratis <ArrowRight aria-hidden="true" />
                  </Link>
                )}
                <Link to="/coins" className="btn btn-light btn-lg">
                  Ver el mercado
                </Link>
              </div>
            </div>

            <div className="col-lg-5">
              <figure className="ic-hero__chart ic-frame">
                <figcaption className="ic-hero__chart-bar">
                  <span>BTC / USD · 3M</span>
                  <span className="ic-accent">
                    <span className="ic-live-dot" aria-hidden="true" /> En vivo
                  </span>
                </figcaption>
                <TradingViewWidget />
              </figure>
            </div>
          </div>

          <dl className="ic-facts">
            {FACTS.map((fact, index) => (
              <div className="ic-fact" key={fact.label}>
                <dt className="ic-fact__label">
                  <span className="ic-accent">[{String(index + 1).padStart(2, "0")}]</span>{" "}
                  {fact.label}
                </dt>
                <dd className="ic-fact__value ic-numeric">
                  {fact.value}
                  {fact.unit ? <small>{fact.unit}</small> : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="ic-container ic-section" aria-labelledby="como-funciona">
        <SectionHeading index="01" id="como-funciona" kicker="Cómo funciona">
          Tres pasos y estás dentro
        </SectionHeading>
        <ol className="ic-steps-grid">
          {STEPS.map((step) => (
            <li key={step.n} className="ic-howto">
              <span className="ic-howto__n ic-mono">{step.n}</span>
              <h3 className="ic-howto__title">{step.title}</h3>
              <p className="mb-0">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <FeatureCards />

      {loggedIn ? null : (
        <section className="ic-container ic-section">
          <EmailPrompt />
        </section>
      )}

      <FaqSection />
    </div>
  );
}
