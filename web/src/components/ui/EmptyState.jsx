/** Hueco vacio o de error con un mensaje y, opcional, una accion. */
export default function EmptyState({ icon, title, children, action, tone = "neutral", className = "" }) {
  return (
    <div className={`ic-empty ic-empty--${tone} ${className}`.trim()}>
      {icon ? <div className="ic-empty__icon" aria-hidden="true">{icon}</div> : null}
      <p className="ic-empty__title">{title}</p>
      {children ? <div className="ic-empty__body">{children}</div> : null}
      {action ? <div className="ic-empty__action">{action}</div> : null}
    </div>
  );
}
