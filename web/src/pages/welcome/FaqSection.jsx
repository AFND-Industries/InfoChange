import SectionHeading from "./SectionHeading";

/**
 * Preguntas frecuentes, con <details>/<summary>: acordeon nativo, accesible
 * por teclado y sin depender del JavaScript de Bootstrap.
 */
const PREGUNTAS = [
  {
    id: "collapseOne",
    pregunta: "¿Qué es una criptomoneda y cómo funciona en InfoChange?",
    respuesta: (
      <>
        Una <strong>criptomoneda </strong>
        es una forma de moneda digital que utiliza la criptografía para
        garantizar transacciones seguras y para controlar la creación de nuevas
        unidades. En InfoChange, nos aseguramos de que comprendas este concepto
        fundamental mientras facilitamos su uso y comprensión en nuestra
        plataforma.
      </>
    ),
  },
  {
    id: "collapseTwo",
    pregunta: "¿Cómo funciona un exchange de criptomonedas y qué ofrece InfoChange?",
    respuesta: (
      <>
        Un <strong>exchange de criptomonedas </strong> es una plataforma en línea
        que permite a los usuarios comprar, vender e intercambiar criptomonedas.
        En InfoChange, te ofrecemos una plataforma segura y eficiente donde
        puedes realizar todas estas operaciones de forma rápida y sencilla.
      </>
    ),
  },
  {
    id: "collapseThree",
    pregunta: "¿Qué es un wallet de criptomonedas y por qué es importante en InfoChange?",
    respuesta: (
      <>
        Un <strong>wallet</strong> de criptomonedas es un programa o servicio que
        almacena las claves públicas y privadas que se utilizan para enviar y
        recibir criptomonedas. En InfoChange tu cartera es simulada: muestra lo
        que tienes de cada activo y su valor al precio de mercado, para que
        practiques sin riesgo.
      </>
    ),
  },
  {
    id: "collapseFour",
    pregunta: "¿Cómo puedo empezar a operar con criptomonedas en InfoChange?",
    respuesta: (
      <>
        En InfoChange, te proporcionamos una guía paso a paso para comenzar a
        operar con criptomonedas. Al crear la cuenta recibes 10.000 USDT
        ficticios; desde ahí puedes ir a Trading, elegir un par y hacer tu
        primera operación en menos de un minuto.
      </>
    ),
  },
  {
    id: "collapseFive",
    pregunta:
      "¿Qué tipos de criptomonedas puedo encontrar en InfoChange y cómo puedo explorarlas?",
    respuesta: (
      <>
        InfoChange ofrece una amplia variedad de criptomonedas para explorar y
        operar. Desde Bitcoin y Ethereum hasta altcoins menos conocidas, nuestra
        plataforma te proporciona información detallada sobre cada una de ellas,
        incluyendo precios en tiempo real, gráficos y análisis.
      </>
    ),
  },
];

export default function FaqSection() {
  return (
    <section className="ic-container ic-section" aria-labelledby="faq">
      <div className="row g-4">
        <div className="col-lg-4">
          <SectionHeading index="03" id="faq" kicker="Dudas">
            Preguntas frecuentes
          </SectionHeading>
        </div>
        <div className="col-lg-8">
          <div className="ic-faq">
            {PREGUNTAS.map(({ id, pregunta, respuesta }, indice) => (
              <details className="ic-faq__item" key={id} open={indice === 0}>
                <summary>{pregunta}</summary>
                <div className="ic-faq__body">{respuesta}</div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
