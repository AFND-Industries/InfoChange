import Spinner from "react-bootstrap/Spinner";
import { Link, useParams } from "react-router-dom";

import AssetLogo from "../../components/ui/AssetLogo";
import DeltaBadge from "../../components/ui/DeltaBadge";
import EmptyState from "../../components/ui/EmptyState";
import Panel from "../../components/ui/Panel";
import {
  useCoins,
  usePairPrice,
  useTokenDetails,
  useTokenLookup,
  useTokens,
} from "../../hooks/useMarket";
import { formatPrice } from "../../lib/format";
import { ChevronRight, GraphUpArrow } from "../../lib/icons";
import CoinCharts from "./CoinCharts";
import CoinConverter from "./CoinConverter";
import CoinLinks from "./CoinLinks";
import CoinStats from "./CoinStats";
import CoinTags from "./CoinTags";

function Loading({ label }) {
  return (
    <div className="d-flex justify-content-center py-3">
      <Spinner animation="border" size="sm" role="status">
        <span className="visually-hidden">{label}</span>
      </Spinner>
    </div>
  );
}

/**
 * Ficha de un activo. Todo se resuelve a partir de la ruta, de modo que el
 * enlace directo y la recarga funcionan.
 */
export default function CoinInfo() {
  const { symbol = "" } = useParams();
  const asset = symbol.toUpperCase();
  const pairSymbol = `${asset}USDT`;

  const tokensQuery = useTokens();
  const token = useTokenLookup()(asset);

  const coinsQuery = useCoins();
  const detailsQuery = useTokenDetails();

  const ticker = coinsQuery.data?.coins.find((coin) => coin.symbol === pairSymbol);
  const details = detailsQuery.data?.[asset];
  const livePrice = usePairPrice(pairSymbol);
  const lastPrice = livePrice ?? Number(ticker?.price);

  if (tokensQuery.isPending) {
    return <Loading label="Cargando la información de la moneda…" />;
  }

  if (tokensQuery.error || !token) {
    return (
      <div className="ic-container">
        <EmptyState
          tone={tokensQuery.error ? "danger" : "neutral"}
          icon="🪙"
          title={tokensQuery.error ? "No se ha podido cargar" : `No conocemos la moneda ${asset}`}
          action={
            <Link to="/coins" className="btn btn-dark">
              Ver todas las monedas
            </Link>
          }
        >
          {tokensQuery.error?.message}
        </EmptyState>
      </div>
    );
  }

  /** Los detalles largos se piden aparte, asi que tienen su propio estado. */
  const withDetails = (content) => {
    if (detailsQuery.isPending) return <Loading label="Cargando los detalles…" />;
    if (detailsQuery.error) {
      return <span className="text-secondary small">{detailsQuery.error.message}</span>;
    }
    return content;
  };

  return (
    <div className="ic-container">
      <nav aria-label="Ruta" className="mb-3">
        <ol className="ic-breadcrumb">
          <li>
            <Link to="/coins">Monedas</Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight />
          </li>
          <li aria-current="page">{token.name}</li>
        </ol>
      </nav>

      <header className="ic-coin-head">
        <div className="d-flex align-items-center gap-3">
          <AssetLogo token={token} asset={asset} size={60} />
          <div>
            <h1 className="ic-coin-head__title">
              {token.name} <span className="ic-tag align-middle">{asset}</span>
            </h1>
            <p className="mb-0 d-flex align-items-center gap-2 flex-wrap">
              <span className="h3 mb-0 ic-numeric fw-semibold">
                {Number.isFinite(lastPrice) ? `${formatPrice(lastPrice)} $` : "—"}
              </span>
              {ticker ? <DeltaBadge value={ticker.priceChangePercent} /> : null}
            </p>
          </div>
        </div>
        <Link to={`/trading/${pairSymbol}`} className="btn btn-primary btn-lg">
          <GraphUpArrow aria-hidden="true" /> Comprar {asset}
        </Link>
      </header>

      <div className="row g-4">
        <div className="col-lg-8">
          <CoinCharts asset={asset} />
        </div>

        <div className="col-lg-4 d-grid gap-4 align-content-start">
          <Panel title="Últimas 24 horas">
            {coinsQuery.error ? (
              <p className="text-danger mb-0">{coinsQuery.error.message}</p>
            ) : (
              <CoinStats ticker={ticker} asset={asset} />
            )}
          </Panel>

          <Panel title={`Conversor de ${asset}`}>
            <CoinConverter asset={asset} price={lastPrice} />
          </Panel>

          <Panel title="Enlaces oficiales">{withDetails(<CoinLinks urls={details?.urls} />)}</Panel>

          {withDetails(
            details?.tags?.length ? (
              <Panel title="Etiquetas">
                <CoinTags tags={details.tags} />
              </Panel>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
