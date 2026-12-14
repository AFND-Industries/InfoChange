/**
 * Cabecera de pantalla: etiqueta corta en mono, titulo grande y, a la
 * derecha, acciones. El acento colorea el subrayado del titulo.
 */
export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  accent = "var(--ic-cyan)",
  className = "",
}) {
  return (
    <header className={`ic-page-header ${className}`.trim()} style={{ "--ic-accent": accent }}>
      <div className="ic-page-header__text">
        {eyebrow ? <p className="ic-eyebrow">{eyebrow}</p> : null}
        <h1 className="ic-page-header__title">
          <span>{title}</span>
        </h1>
        {subtitle ? <p className="ic-page-header__subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="ic-page-header__actions">{actions}</div> : null}
    </header>
  );
}
