import Avatar from "../../../../../components/Avatar";
import { ArrowRight } from "../../../../../lib/icons";
import { formatDateTime, formatUsd } from "../../../../../lib/format";

const label = (person) => (person?.username ? `@${person.username}` : `#${person?.id ?? "?"}`);

/**
 * Una transferencia entre dos usuarios. Con `outgoing` indefinido (panel de
 * administracion) el importe se pinta neutro, sin signo.
 */
export default function BizumItem({ transfer, sender, recipient, outgoing }) {
  const tone =
    outgoing === undefined ? "" : outgoing ? "ic-change-negative" : "ic-change-positive";
  const sign = outgoing === undefined ? "" : outgoing ? "−" : "+";

  return (
    <li className="ic-row">
      <span className="ic-pair-logos" aria-hidden="true">
        <Avatar username={sender?.username} name={sender?.firstName} size={32} />
        <Avatar username={recipient?.username} name={recipient?.firstName} size={32} />
      </span>
      <div className="ic-row__main">
        <p className="ic-row__title">
          {label(sender)} <ArrowRight aria-label="a" /> {label(recipient)}
        </p>
        <p className="ic-row__meta">
          {outgoing === undefined
            ? "Transferencia entre usuarios"
            : outgoing
              ? `Enviado a ${recipient?.firstName ?? label(recipient)}`
              : `Recibido de ${sender?.firstName ?? label(sender)}`}
        </p>
      </div>
      <div className="ic-row__end">
        <p className={`ic-row__title ic-numeric ${tone}`}>
          {sign}
          {formatUsd(transfer.amount)}
        </p>
        <p className="ic-row__meta">{formatDateTime(transfer.createdAt)}</p>
      </div>
    </li>
  );
}
