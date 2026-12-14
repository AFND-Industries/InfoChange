import { useRef } from "react";

/**
 * Control segmentado accesible (patron de pestanas WAI-ARIA): flechas para
 * moverse, Inicio/Fin para los extremos. Sustituye a las `nav-tabs` hechas a
 * mano que habia repetidas en el historial y en el panel de compraventa.
 */
export default function Segmented({
  options,
  value,
  onChange,
  label,
  size = "md",
  stretch = false,
  idPrefix = "seg",
  className = "",
}) {
  const refs = useRef([]);

  const onKeyDown = (event, index) => {
    const last = options.length - 1;
    const targets = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const next = targets[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={`ic-seg ic-seg--${size}${stretch ? " ic-seg--stretch" : ""} ${className}`.trim()}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              refs.current[index] = element;
            }}
            id={`${idPrefix}-tab-${option.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={option.panelId}
            tabIndex={selected ? 0 : -1}
            className={`ic-seg__item${selected ? " is-active" : ""}`}
            style={option.accent ? { "--ic-accent": option.accent } : undefined}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {option.icon ? <span aria-hidden="true">{option.icon}</span> : null}
            <span>{option.label}</span>
            {option.badge !== undefined ? <span className="ic-seg__badge">{option.badge}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
