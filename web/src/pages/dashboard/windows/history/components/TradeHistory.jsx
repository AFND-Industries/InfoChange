import TradeItem from "./TradeItem";

/** La API ya devuelve las operaciones de la mas reciente a la mas antigua. */
export default function TradeHistory({ trades, showItems }) {
  return (
    <ul className="ic-rows">
      {trades.slice(0, showItems).map((trade) => (
        <TradeItem key={trade.id} trade={trade} />
      ))}
    </ul>
  );
}
