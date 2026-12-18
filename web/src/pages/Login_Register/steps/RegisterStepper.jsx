/**
 * Indicador de pasos del registro: barras que se rellenan con el color de la
 * marca. El paso en curso se anuncia con `aria-current="step"`.
 */
export default function RegisterStepper({ steps, activeStep, accent }) {
  return (
    <ol
      className="ic-steps"
      aria-label="Progreso"
      // Con `list-style: none` Safari deja de exponer la lista como tal; el rol
      // explicito conserva el recuento de pasos que anuncia el lector.
      role="list"
      style={accent ? { "--ic-accent": accent } : undefined}
    >
      {steps.map((label, index) => {
        const isActive = index === activeStep;
        const isCompleted = index < activeStep;

        return (
          <li
            key={label}
            className={`ic-step${isActive ? " is-current" : ""}${isCompleted ? " is-done" : ""}`}
            aria-current={isActive ? "step" : undefined}
          >
            <span className="ic-step__bar" aria-hidden="true" />
            <span className="ic-step__num" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span>{label}</span>
            <span className="visually-hidden">
              {`, paso ${index + 1} de ${steps.length}: `}
              {isCompleted ? "completado" : isActive ? "paso actual" : "pendiente"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
