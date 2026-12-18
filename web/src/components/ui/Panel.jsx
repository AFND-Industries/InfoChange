/**
 * Bloque de contenido con borde de tinta y sombra plana. La barra de titulo
 * toma el color de acento de la seccion.
 */
export default function Panel({
  title,
  icon,
  actions,
  accent,
  children,
  className = "",
  bodyClassName = "",
  flush = false,
  as: Tag = "section",
  ...rest
}) {
  const style = accent ? { "--ic-accent": accent } : undefined;

  return (
    <Tag className={`ic-panel ${className}`.trim()} style={style} {...rest}>
      {title || actions ? (
        <div className={`ic-panel__bar${accent ? " ic-panel__bar--accent" : ""}`}>
          <h2 className="ic-panel__title">
            {icon ? <span className="ic-panel__icon" aria-hidden="true">{icon}</span> : null}
            {title}
          </h2>
          {actions ? <div className="ic-panel__actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className={`${flush ? "" : "ic-panel__body"} ${bodyClassName}`.trim()}>
        {children}
      </div>
    </Tag>
  );
}
