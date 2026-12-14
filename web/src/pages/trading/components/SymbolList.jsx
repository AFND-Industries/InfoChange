import { useMemo } from "react";
import Spinner from "react-bootstrap/Spinner";

import { usePrices, useTokenLookup } from "../../../hooks/useMarket";
import SymbolItem from "./SymbolItem";

function SymbolList({ mode = 0, pairs, query = "", activeSymbol, loading = false, onSelect }) {
  const { data: prices } = usePrices();
  const tokenOf = useTokenLookup();

  const priceOf = useMemo(() => {
    const index = new Map();
    for (const entry of prices ?? []) index.set(entry.symbol, entry.price);
    return index;
  }, [prices]);

  // Mientras llega el catalogo no se puede afirmar que no haya coincidencias.
  if (loading) {
    return (
      <li className="d-flex justify-content-center py-4">
        <Spinner animation="border" role="status" size="sm">
          <span className="visually-hidden">Cargando pares</span>
        </Spinner>
      </li>
    );
  }

  if (pairs.length === 0) {
    return <li className="px-3 py-4 text-secondary">Ningún par coincide con tu búsqueda.</li>;
  }

  return pairs.map((pair) => (
    <SymbolItem
      key={pair.symbol}
      mode={mode}
      pair={pair}
      query={query}
      token={tokenOf(pair.baseAsset)}
      price={priceOf.get(pair.symbol)}
      active={pair.symbol === activeSymbol}
      onSelect={() => onSelect(pair)}
    />
  ));
}

export default SymbolList;
