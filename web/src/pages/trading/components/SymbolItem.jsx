import AssetLogo from "../../../components/ui/AssetLogo";
import { formatPrice } from "../../../lib/format";

function SymbolItem({ mode = 0, pair, query = "", token, price, active, onSelect }) {
  // Se resalta lo tecleado solo cuando encaja con el principio del ticker.
  const needle = query.toUpperCase();
  const highlight = needle.length > 0 && pair.baseAsset.startsWith(needle) ? needle : "";
  const rest = pair.baseAsset.slice(highlight.length);

  return (
    <li>
      <button
        type="button"
        className={`ic-market-item${active ? " is-active" : ""}`}
        aria-current={active ? "true" : undefined}
        onClick={onSelect}
      >
        <AssetLogo token={token} asset={pair.baseAsset} size={28} />
        <span className="ic-market-item__name">
          {mode === 0 ? (
            pair.baseAssetName
          ) : (
            <>
              <mark>{highlight}</mark>
              {rest}
              <small>/{pair.quoteAsset}</small>
            </>
          )}
        </span>
        <span className="ic-numeric ms-auto">
          {price === undefined ? "—" : formatPrice(price, pair.decimalPlaces)}
        </span>
      </button>
    </li>
  );
}

export default SymbolItem;
