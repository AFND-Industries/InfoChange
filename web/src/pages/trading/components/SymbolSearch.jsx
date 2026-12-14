import { useMemo, useState } from "react";

import { Search } from "../../../lib/icons";
import { useSymbols } from "../../../hooks/useMarket";
import { useTrading } from "../context/TradingContext";
import SymbolList from "./SymbolList";

const TOP_PAIRS = [
  "BTCUSDT",
  "ETHUSDT",
  "BNBUSDT",
  "SOLUSDT",
  "XRPUSDT",
  "DOGEUSDT",
  "ADAUSDT",
  "SHIBUSDT",
  "AVAXUSDT",
  "TRXUSDT",
];

/**
 * Coincide el principio del nombre del activo o el del simbolo; en modo
 * novato solo se ofrecen pares contra USDT.
 */
function matches(pair, needle, quotePrefix) {
  return (
    pair.quoteAsset.startsWith(quotePrefix) &&
    (pair.baseAssetName.toUpperCase().startsWith(needle) || pair.symbol.startsWith(needle))
  );
}

function SymbolSearch() {
  const { mode, pair: currentPair, selectPair } = useTrading();
  const { data: symbols, isPending } = useSymbols();
  const [searchInput, setSearchInput] = useState("");

  const query = searchInput.trim();

  const pairs = useMemo(() => {
    const catalog = symbols ?? [];

    if (query.length === 0) {
      return TOP_PAIRS.map((symbol) => catalog.find((pair) => pair.symbol === symbol)).filter(
        (pair) => pair !== undefined,
      );
    }

    const quotePrefix = mode === 0 ? "USDT" : "";
    return catalog.filter((pair) => matches(pair, query.toUpperCase(), quotePrefix));
  }, [symbols, query, mode]);

  return (
    <>
      <div className="ic-search p-3 pb-2">
        <label htmlFor="searchPair" className="visually-hidden">
          Buscar par
        </label>
        <Search className="ic-search__icon" aria-hidden="true" />
        <input
          className="form-control"
          type="search"
          placeholder={mode === 0 ? "Buscar moneda…" : "Buscar par (BTC, ETHBTC…)"}
          id="searchPair"
          autoComplete="off"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
      </div>
      <p className="ic-eyebrow px-3 mb-1">{query ? `${pairs.length} resultados` : "Populares"}</p>
      <ul className="ic-market-list" aria-label="Pares">
        <SymbolList
          mode={mode}
          pairs={pairs}
          query={query}
          activeSymbol={currentPair?.symbol}
          loading={isPending}
          onSelect={(pair) => {
            selectPair(pair);
            setSearchInput("");
          }}
        />
      </ul>
    </>
  );
}

export default SymbolSearch;
