import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import PageHeader from "../../components/ui/PageHeader";
import Segmented from "../../components/ui/Segmented";
import { useSession } from "../../hooks/useSession";
import { ClockHistory, Person, Send, Sliders, Wallet2 } from "../../lib/icons";
import Configuration from "./windows/Configuration";
import Profile from "./windows/Profile";
import Wallet from "./windows/Wallet";
import Bizum from "./windows/bizum/Bizum";
import History from "./windows/history/History";

import "./dashboard.css";

/**
 * Pestanas del panel. Cada una pide sus propios datos al montarse, y una vez
 * abierta se queda montada para no volver a pedir lo mismo al ir y venir.
 *
 * La pestana activa va en la URL (`?tab=`): se puede enlazar directamente y el
 * boton "atras" del navegador funciona como se espera.
 */
const TABS = [
  { value: "cartera", label: "Cartera", icon: <Wallet2 />, Component: Wallet },
  { value: "historial", label: "Historial", icon: <ClockHistory />, Component: History },
  {
    value: "bizum",
    label: "Bizum",
    icon: <Send />,
    Component: Bizum,
    accent: "var(--ic-bizum)",
  },
  { value: "perfil", label: "Perfil", icon: <Person />, Component: Profile },
  { value: "ajustes", label: "Ajustes", icon: <Sliders />, Component: Configuration },
];

export default function Dashboard() {
  const { user } = useSession();
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const active = TABS.some((tab) => tab.value === requested) ? requested : TABS[0].value;
  const [visited, setVisited] = useState(() => new Set([active]));

  if (!visited.has(active)) setVisited(new Set(visited).add(active));

  const select = (value) => {
    setParams(value === TABS[0].value ? {} : { tab: value });
  };

  return (
    <div className="ic-container">
      <PageHeader
        eyebrow="Panel de control"
        title={user?.firstName ? `Hola, ${user.firstName}` : "Tu panel"}
        subtitle="Tu cartera, tus movimientos y tus ajustes, en un solo sitio."
      />

      <Segmented
        label="Secciones del panel"
        idPrefix="dash"
        options={TABS.map(({ value, label, icon, accent }) => ({
          value,
          label,
          icon,
          accent,
          panelId: `dash-panel-${value}`,
        }))}
        value={active}
        onChange={select}
        className="mb-4"
      />

      {TABS.filter((tab) => visited.has(tab.value)).map(({ value, Component }) => (
        <div
          key={value}
          id={`dash-panel-${value}`}
          role="tabpanel"
          aria-labelledby={`dash-tab-${value}`}
          hidden={value !== active}
        >
          <Component />
        </div>
      ))}
    </div>
  );
}
