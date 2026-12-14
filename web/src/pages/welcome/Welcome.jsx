import { Link } from "react-router-dom";

import TradingViewWidget from "../../components/TradingViewWidget";
import { ArrowRight } from "../../lib/icons";
import { useSession } from "../../hooks/useSession";
import EmailPrompt from "./EmailPrompt";
import FaqSection from "./FaqSection";
import FeatureCards from "./FeatureCards";

import "./welcome.css";

const FACTS = [
  { value: "10.000", unit: "USDT", label: "de saldo ficticio al registrarte" },
  { value: "0,065", unit: "%", label: "de comisión por operación" },
  { value: "24/7", unit: "", label: "cotizaciones reales de Binance" },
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
          <div className="row g-4 g-lg-5 align-items-center">
            <div className="col-lg-7">
              <p className="ic-eyebrow">Simulador de exchange · Precios reales</p>
              <h1 className="ic-hero__title">
                Opera cripto real
                <br />
                con dinero <mark>de mentira</mark>.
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
              <figure className="ic-hero__chart">
                <figcaption className="ic-hero__sticker">
                  <span className="ic-live-dot" aria-hidden="true" /> En vivo
                </figcaption>
                <TradingViewWidget />
              </figure>
            </div>
          </div>

          <dl className="ic-facts">
            {FACTS.map((fact) => (
              <div className="ic-fact" key={fact.label}>
                <dt className="visually-hidden">{fact.label}</dt>
                <dd>
                  <span className="ic-fact__value ic-numeric">
                    {fact.value}
                    <small>{fact.unit}</small>
                  </span>
                  <span className="ic-fact__label" aria-hidden="true">
                    {fact.label}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="ic-container ic-section" aria-labelledby="como-funciona">
        <p className="ic-eyebrow">Cómo funciona</p>
        <h2 id="como-funciona" className="ic-section__title">
          Tres pasos y estás dentro
        </h2>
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
