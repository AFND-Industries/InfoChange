import AssetLogo from "../../../../../components/ui/AssetLogo";
import { useTokenLookup } from "../../../../../hooks/useMarket";
import { formatAsset, formatDateTime, formatPrice } from "../../../../../lib/format";

/** Una operacion: que se entrego, que se recibio, a que precio y cuando. */
export default function TradeItem({ trade }) {
  const tokenOf = useTokenLookup();
  const isBuy = trade.side === "BUY";
  const base = isBuy ? trade.receivedAsset : trade.paidAsset;
  const baseName = tokenOf(base)?.name ?? base;

  return (
    <li className="ic-row">
      <span className="ic-pair-logos" aria-hidden="true">
        <AssetLogo token={tokenOf(trade.paidAsset)} asset={trade.paidAsset} size={30} />
        <AssetLogo token={tokenOf(trade.receivedAsset)} asset={trade.receivedAsset} size={30} />
      </span>
      <div className="ic-row__main">
        <p className="ic-row__title">
          <span className={`ic-tag ${isBuy ? "ic-tag--up" : "ic-tag--down"} me-2`}>
            {isBuy ? "Compra" : "Venta"}
          </span>
          {baseName}
        </p>
        <p className="ic-row__meta ic-numeric">
          {formatAsset(trade.paidAmount)} {trade.paidAsset} → {formatAsset(trade.receivedAmount)}{" "}
          {trade.receivedAsset}
        </p>
        <p className="ic-row__meta">
          Precio {formatPrice(trade.price)} · Comisión {formatAsset(trade.fee)} {trade.paidAsset}
        </p>
      </div>
      <div className="ic-row__end">
        <p className="ic-row__meta">{formatDateTime(trade.executedAt)}</p>
      </div>
    </li>
  );
}
