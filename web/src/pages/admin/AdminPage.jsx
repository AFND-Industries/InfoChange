import Spinner from "react-bootstrap/Spinner";

import Avatar from "../../components/Avatar";
import AssetLogo from "../../components/ui/AssetLogo";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import Panel from "../../components/ui/Panel";
import ProductBadge from "../../components/ui/ProductBadge";
import StatTile from "../../components/ui/StatTile";
import { useAdminOverview } from "../../hooks/useHistory";
import { formatAsset, formatUsd } from "../../lib/format";
import { CashStack, CoinIcon, Send, Trophy } from "../../lib/icons";
import BizumItem from "../dashboard/windows/history/components/BizumItem";
import PaymentItem from "../dashboard/windows/history/components/PaymentItem";

const numberFormat = new Intl.NumberFormat("es-ES");

/**
 * Panel de administracion. Reutiliza las filas del historial del usuario en
 * lugar de las copias `*AdminItem` que habia, casi identicas pero con otro
 * marcado.
 */
export default function AdminPage() {
  const { data, isPending, error } = useAdminOverview();

  const header = (
    <PageHeader
      eyebrow="Solo administradores"
      title="Métricas del exchange"
      accent="var(--ic-admin)"
      actions={<ProductBadge product="admin" />}
    />
  );

  if (isPending) {
    return (
      <div className="ic-container">
        {header}
        <div className="ic-loading">
          <Spinner animation="border" role="status" />
          <span>Cargando métricas…</span>
        </div>
      </div>
    );
  }

  // Solo se sustituye el panel si no hay nada que mostrar: un fallo en un
  // refresco periodico no debe borrar las metricas que ya estan en pantalla.
  if (!data) {
    return (
      <div className="ic-container">
        {header}
        <EmptyState tone="danger" title="No se han podido cargar las métricas">
          {error?.message}
        </EmptyState>
      </div>
    );
  }

  const { totals, topUsers, topAssets, recentTransfers, recentPayments } = data;
  const maxAssetVolume = Math.max(...topAssets.map((coin) => Number(coin.volumeUsd)), 1);

  return (
    <div className="ic-container">
      {header}

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatTile label="Usuarios" value={numberFormat.format(totals.users)} accent="var(--ic-admin)" />
        </div>
        <div className="col-6 col-lg-3">
          <StatTile label="Operaciones" value={numberFormat.format(totals.trades)} accent="var(--ic-cyan)" />
        </div>
        <div className="col-6 col-lg-3">
          <StatTile label="Saldo total" value={formatUsd(totals.balanceUsd)} accent="var(--ic-pay)" />
        </div>
        <div className="col-6 col-lg-3">
          <StatTile label="Comisiones" value={formatUsd(totals.feesUsd)} accent="var(--ic-lime)" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <Panel title="Usuarios con más saldo" icon={<Trophy />}>
            <ol className="ic-rows">
              {topUsers.map((user, index) => (
                <li className="ic-row" key={user.userId}>
                  <span className="ic-rank ic-mono">{index + 1}</span>
                  <Avatar username={user.username} name={`${user.firstName} ${user.lastName}`} size={36} />
                  <div className="ic-row__main">
                    <p className="ic-row__title">@{user.username}</p>
                    <p className="ic-row__meta">
                      {user.firstName} {user.lastName}
                    </p>
                  </div>
                  <p className="ic-row__end ic-row__title ic-numeric">{formatUsd(user.balanceUsd)}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="col-lg-7">
          <Panel title="Monedas con más volumen" icon={<CoinIcon />}>
            {topAssets.length === 0 ? (
              <EmptyState title="Aún no se ha operado con ninguna moneda" />
            ) : (
            <ul className="ic-rows">
              {topAssets.map((coin) => (
                <li className="ic-row" key={coin.asset}>
                  <AssetLogo token={coin} asset={coin.asset} size={34} />
                  <div className="ic-row__main">
                    <p className="ic-row__title">{coin.name}</p>
                    <div className="ic-share" style={{ maxWidth: "none" }}>
                      <span style={{ width: `${(Number(coin.volumeUsd) / maxAssetVolume) * 100}%` }} />
                    </div>
                  </div>
                  <div className="ic-row__end">
                    <p className="ic-row__title ic-numeric">{formatUsd(coin.volumeUsd)}</p>
                    <p className="ic-row__meta ic-numeric">
                      {formatAsset(coin.volume)} {coin.asset}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            )}
          </Panel>
        </div>

        <div className="col-lg-6">
          <Panel title="Últimos ingresos y retiradas" icon={<CashStack />}>
            {recentPayments.length === 0 ? (
              <EmptyState title="Sin movimientos todavía" />
            ) : (
              <ul className="ic-rows">
                {recentPayments.map((payment) => (
                  <PaymentItem key={payment.id} payment={payment} owner={payment.username} />
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="col-lg-6">
          <Panel title="Últimos bizums" icon={<Send />} accent="var(--ic-bizum)">
            {recentTransfers.length === 0 ? (
              <EmptyState title="Sin bizums todavía" />
            ) : (
              <ul className="ic-rows">
                {recentTransfers.map((item) => (
                  <BizumItem
                    key={item.id}
                    transfer={item}
                    sender={{ username: item.sender }}
                    recipient={{ username: item.recipient }}
                  />
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
