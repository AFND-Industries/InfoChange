import BusyOverlay from "../../../components/BusyOverlay";
import Panel from "../../../components/ui/Panel";
import { useSession, useToggleUiMode } from "../../../hooks/useSession";
import { Lightning, Mortarboard, MoonStars, Sun } from "../../../lib/icons";
import { setThemeMode, useTheme } from "../../../lib/theme";
import { useToast } from "../../../providers/ToastProvider";
import LinkedAccounts from "./LinkedAccounts";

const MODES = [
  {
    value: 0,
    title: "Novato",
    icon: <Mortarboard />,
    accent: "var(--ic-cyan)",
    points: [
      "Gráfico simplificado con lo esencial.",
      "Solo pares contra el dólar (USDT).",
      "Un único campo para la cantidad.",
      "Confirmación antes de cada operación.",
    ],
    note: "Recomendado si empiezas o prefieres una interfaz más accesible.",
  },
  {
    value: 1,
    title: "Profesional",
    icon: <Lightning />,
    accent: "var(--ic-cyan)",
    points: [
      "Gráfico avanzado para análisis técnico.",
      "Todos los pares disponibles.",
      "Cantidad en el activo de destino y barra de porcentaje.",
      "Sin confirmación: las operaciones se ejecutan al pulsar.",
    ],
    note: "Pensado para usuarios con experiencia.",
  },
];

const THEMES = [
  { value: "dark", label: "Oscuro (predeterminado)", icon: <MoonStars /> },
  { value: "light", label: "Claro", icon: <Sun /> },
  { value: "system", label: "Como el sistema" },
];

export default function Configuration() {
  const { user } = useSession();
  const toggleUiMode = useToggleUiMode();
  const toast = useToast();
  const theme = useTheme();

  const current = user?.uiMode === 1 ? 1 : 0;

  const choose = async (value) => {
    if (value === current || toggleUiMode.isPending) return;
    try {
      await toggleUiMode.mutateAsync();
      toast.success(`Modo ${value === 1 ? "profesional" : "novato"} activado`);
    } catch (error) {
      toast.error("No se ha podido cambiar el modo", error.message);
    }
  };

  return (
    <div className="d-grid gap-4">
      <BusyOverlay show={toggleUiMode.isPending} label="Cambiando de modo…" />

      <Panel title="Modo de la interfaz de trading">
        <div className="row g-3" role="radiogroup" aria-label="Modo de la interfaz">
          {MODES.map((mode) => {
            const selected = mode.value === current;
            return (
              <div className="col-md-6" key={mode.value}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className="ic-choice"
                  style={{ "--ic-accent": mode.accent }}
                  onClick={() => choose(mode.value)}
                  disabled={toggleUiMode.isPending}
                >
                  <span className="d-flex w-100 align-items-center justify-content-between">
                    <span className="ic-choice__icon" aria-hidden="true">
                      {mode.icon}
                    </span>
                    {selected ? <span className="ic-tag">Activo</span> : null}
                  </span>
                  <span className="ic-choice__title">{mode.title}</span>
                  <ul className="ic-choice__text ps-3 mb-1">
                    {mode.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <span className="ic-choice__text fst-italic">{mode.note}</span>
                </button>
              </div>
            );
          })}
        </div>
      </Panel>

      <LinkedAccounts />

      <Panel title="Apariencia">
        <p className="text-secondary">Se guarda en este navegador.</p>
        <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Tema">
          {THEMES.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={theme.mode === option.value}
              className={`btn ${theme.mode === option.value ? "btn-primary" : "btn-light"}`}
              onClick={() => setThemeMode(option.value)}
            >
              {option.icon ? <span aria-hidden="true">{option.icon}</span> : null}
              {option.label}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
