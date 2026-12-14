import Avatar from "../../../components/Avatar";
import Panel from "../../../components/ui/Panel";
import { useSession } from "../../../hooks/useSession";
import { formatDate } from "../../../lib/format";

export default function Profile() {
  const { user } = useSession();

  if (!user) return null;

  const personalInfo = [
    { label: "Usuario", value: `@${user.username}` },
    { label: "Nombre", value: `${user.firstName} ${user.lastName}` },
    { label: "Correo", value: user.email },
    { label: "Miembro desde", value: user.createdAt ? formatDate(user.createdAt) : "—" },
  ];

  const taxInformation = [
    { label: "Dirección", value: user.address },
    { label: "Ciudad", value: user.city },
    { label: "Código postal", value: user.zipCode },
    { label: "País", value: user.country },
    { label: "Teléfono", value: user.phone },
  ];

  return (
    <div className="d-grid gap-4">
      <div className="ic-profile-card">
        <Avatar username={user.username} name={`${user.firstName} ${user.lastName}`} size={88} />
        <div>
          <h2 className="h3 fw-bold mb-1">
            {user.firstName} {user.lastName}
          </h2>
          <p className="mb-0 ic-mono">@{user.username}</p>
        </div>
        {user.role === "admin" ? <span className="ic-tag ms-md-auto">Administrador</span> : null}
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <Panel title="Información personal">
            <DefinitionList items={personalInfo} />
          </Panel>
        </div>
        <div className="col-lg-6">
          <Panel title="Datos de facturación">
            <DefinitionList items={taxInformation} />
          </Panel>
        </div>
      </div>
    </div>
  );
}

function DefinitionList({ items }) {
  return (
    <dl className="ic-dl">
      {items.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt>{label}</dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
