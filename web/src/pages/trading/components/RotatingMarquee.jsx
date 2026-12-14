import { useMemo } from "react";
import { Link } from "react-router-dom";

import { usePrices, useSymbols } from "../../../hooks/useMarket";
import { formatPrice } from "../../../lib/format";

const DEFAULT_PAIRS = [
  "BTCUSDT",
  "ETHUSDT",
  "BNBUSDT",
  "SOLUSDT",
  "XRPUSDT",
  "DOGEUSDT",
  "ADAUSDT",
  "LINKUSDT",
  "DOTUSDT",
  "LTCUSDT",
];

/**
 * Cinta de cotizaciones bajo la cabecera. Antes era una franja fija al pie de
 * la ventana que tapaba el contenido y el propio pie de pagina, con doce
 * retardos de animacion escritos a mano. Ahora es una sola animacion CSS sobre
 * la lista duplicada (para que el bucle no tenga corte), que se detiene al
 * pasar el raton y desaparece con "reducir movimiento".
 */
function RotatingMarquee({ pairs = DEFAULT_PAIRS }) {
  const { data: symbols } = useSymbols();
  const { data: prices } = usePrices();

  const items = useMemo(() => {
    const priceOf = new Map((prices ?? []).map((entry) => [entry.symbol, entry.price]));
    return pairs
      .map((symbol) => (symbols ?? []).find((pair) => pair.symbol === symbol))
      .filter((pair) => pair !== undefined)
      .map((pair) => ({ pair, price: priceOf.get(pair.symbol) }));
  }, [pairs, symbols, prices]);

  if (items.length === 0) return null;

  const renderItems = (hidden) =>
    items.map(({ pair, price }) => (
      <li key={pair.symbol} aria-hidden={hidden || undefined}>
        <Link to={`/trading/${pair.symbol}`} tabIndex={hidden ? -1 : undefined}>
          <strong>{pair.baseAsset}</strong>
          <span className="ic-numeric">
            {price === undefined ? "—" : formatPrice(price, pair.decimalPlaces)}
          </span>
        </Link>
      </li>
    ));

  return (
    <nav className="ic-ticker" aria-label="Cotizaciones destacadas">
      <ul className="ic-ticker__track">
        {renderItems(false)}
        {renderItems(true)}
      </ul>
    </nav>
  );
}

export default RotatingMarquee;
