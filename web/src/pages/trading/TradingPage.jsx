import { Link } from "react-router-dom";

import AssetLogo from "../../components/ui/AssetLogo";
import Panel from "../../components/ui/Panel";
import { useTokenLookup } from "../../hooks/useMarket";
import { formatPrice } from "../../lib/format";
import BuyAndSell from "./components/BuyAndSell";
import RotatingMarquee from "./components/RotatingMarquee";
import SymbolSearch from "./components/SymbolSearch";
import TradingChart from "./components/TradingChart";
import { useTrading } from "./context/TradingContext";

import "./trading.css";

function TradingPage() {
  const { pair, symbol, mode, price } = useTrading();
  const tokenOf = useTokenLookup();

  const title = pair ? (mode === 0 ? pair.baseAssetName : `${pair.baseAsset}/${pair.quoteAsset}`) : symbol;

  return (
    <>
      <RotatingMarquee />

      <div className="ic-container">
        <header className="ic-trade-head">
          <div className="d-flex align-items-center gap-3">
            {pair ? <AssetLogo token={tokenOf(pair.baseAsset)} asset={pair.baseAsset} size={52} /> : null}
            <div>
              <p className="ic-eyebrow mb-1">
                Trading · Modo {mode === 0 ? "novato" : "profesional"} ·{" "}
                <Link to="/dashboard?tab=ajustes">cambiar</Link>
              </p>
              <h1 className="ic-trade-head__title">
                {mode === 0 && pair ? <>Compra y vende {title}</> : title}
              </h1>
            </div>
          </div>
          {pair && price !== undefined ? (
            <div className="ic-trade-head__price">
              <span className="ic-eyebrow mb-0">Precio actual</span>
              <span className="ic-numeric">
                {formatPrice(price, pair.decimalPlaces)}
                <small>{pair.quoteAsset === "USDT" ? " $" : ` ${pair.quoteAsset}`}</small>
              </span>
            </div>
          ) : null}
        </header>

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="ic-chart-frame">
              <TradingChart />
            </div>
          </div>

          <div className="col-lg-4 d-grid gap-4 align-content-start">
            {/* Sin par no hay nada que comprar ni vender; el grafico ya avisa. */}
            {pair ? <BuyAndSell /> : null}

            <Panel title="Mercados" flush>
              <SymbolSearch />
            </Panel>
          </div>
        </div>
      </div>
    </>
  );
}

export default TradingPage;
