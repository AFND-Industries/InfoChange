/** Titulo de seccion editorial: numero, etiqueta y titular. */
export default function SectionHeading({ index, kicker, id, children }) {
  return (
    <header className="ic-section__head">
      <p className="ic-eyebrow ic-eyebrow--accent">
        {index} — {kicker}
      </p>
      <h2 id={id} className="ic-section__title">
        {children}
      </h2>
    </header>
  );
}
