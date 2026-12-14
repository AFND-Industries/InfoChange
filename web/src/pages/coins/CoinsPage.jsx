import { useMemo, useState } from "react";
import Spinner from "react-bootstrap/Spinner";
import { useNavigate } from "react-router-dom";

import AssetLogo from "../../components/ui/AssetLogo";
import DeltaBadge from "../../components/ui/DeltaBadge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import Panel from "../../components/ui/Panel";
import StatTile from "../../components/ui/StatTile";
import { useCoins } from "../../hooks/useMarket";
import { formatDateTime, formatPrice } from "../../lib/format";
import { CaretDownFill, CaretUpFill, Search, X } from "../../lib/icons";

const PAGE_SIZES = [25, 50, 100];

const oneDecimal = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

/** "1.351,2 M $" en lugar del "1351,2 MUS$" que produce `notation: compact`. */
function compactUsd(value) {
  if (!Number.isFinite(value)) return "—";
  if (value >= 1e6) return `${oneDecimal.format(value / 1e6)} M $`;
  if (value >= 1e3) return `${oneDecimal.format(value / 1e3)} k $`;
  return `${oneDecimal.format(value)} $`;
}

const COLUMNS = [
  { key: "name", label: "Moneda", numeric: false },
  { key: "price", label: "Precio", numeric: true },
  { key: "change", label: "24 h", numeric: true },
  { key: "volume", label: "Volumen 24 h", numeric: true, hideSm: true },
];

/**
 * Listado de monedas. Sustituye a la DataTable de PrimeReact, que era el unico
 * uso de la libreria (y de su juego de iconos) en toda la aplicacion y se
 * pintaba sin tema. Esta tabla ordena, filtra y pagina en local, y cada fila
 * es navegable con teclado.
 */
export default function CoinsPage() {
  const navigate = useNavigate();
  const { data, isPending, error } = useCoins();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "volume", dir: -1 });
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(0);

  const rows = useMemo(
    () =>
      (data?.coins ?? []).map((coin) => ({
        ...coin,
        priceValue: Number(coin.price),
        changeValue: Number(coin.priceChangePercent),
        volumeValue: Number(coin.quoteVolume ?? coin.volume),
      })),
    [data],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    // Se busca por nombre o por el simbolo que se ve (BTC), no por el par
    // completo (BTCUSDT): buscar "usdt" devolvia todas las filas.
    const list = needle
      ? rows.filter(
          (coin) =>
            coin.name.toLowerCase().includes(needle) ||
            coin.baseAsset.toLowerCase().includes(needle),
        )
      : rows;

    const valueOf = {
      name: (coin) => coin.name.toLowerCase(),
      price: (coin) => coin.priceValue,
      change: (coin) => coin.changeValue,
      volume: (coin) => coin.volumeValue,
    }[sort.key];

    return [...list].sort((a, b) => {
      const x = valueOf(a);
      const y = valueOf(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const movers = useMemo(() => {
    if (rows.length === 0) return null;
    const byChange = [...rows].sort((a, b) => b.changeValue - a.changeValue);
    return { best: byChange[0], worst: byChange[byChange.length - 1] };
  }, [rows]);

  const toggleSort = (key) => {
    setSort((current) =>
      current.key === key ? { key, dir: -current.dir } : { key, dir: key === "name" ? 1 : -1 },
    );
    setPage(0);
  };

  const open = (coin) => navigate(`/coins/${coin.baseAsset}`);

  return (
    <div className="ic-container">
      <PageHeader
        eyebrow={data ? `Actualizado ${formatDateTime(data.updatedAt)}` : "Mercado"}
        title="Monedas"
        subtitle="Cotización, variación y volumen de las criptomonedas que cotizan contra el dólar, al momento."
      />

      {movers ? (
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <StatTile label="Monedas listadas" value={rows.length} accent="var(--ic-cyan)" />
          </div>
          <div className="col-md-4">
            <StatTile
              label={`Más sube · ${movers.best.baseAsset}`}
              value={formatPrice(movers.best.price)}
              delta={movers.best.changeValue}
              accent="var(--ic-up)"
            />
          </div>
          <div className="col-md-4">
            <StatTile
              label={`Más baja · ${movers.worst.baseAsset}`}
              value={formatPrice(movers.worst.price)}
              delta={movers.worst.changeValue}
              accent="var(--ic-down)"
            />
          </div>
        </div>
      ) : null}

      {error ? (
        <EmptyState tone="danger" title="No se ha podido cargar el mercado">
          {error.message}
        </EmptyState>
      ) : (
        <Panel flush>
          <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between p-3 border-bottom border-2">
            <div className="ic-search flex-grow-1" role="search" style={{ maxWidth: "26rem" }}>
              <label htmlFor="coin-search" className="visually-hidden">
                Buscar por nombre o símbolo
              </label>
              <Search className="ic-search__icon ic-search__icon--flush" aria-hidden="true" />
              <input
                id="coin-search"
                type="search"
                className="form-control"
                placeholder="Buscar por nombre o símbolo"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
              />
            </div>
            {query ? (
              <button type="button" className="btn btn-sm btn-light" onClick={() => setQuery("")}>
                <X aria-hidden="true" /> Limpiar
              </button>
            ) : null}
          </div>

          {isPending ? (
            <div className="d-flex justify-content-center py-5">
              <Spinner animation="border" role="status">
                <span className="visually-hidden">Cargando monedas…</span>
              </Spinner>
            </div>
          ) : visible.length === 0 ? (
            <div className="p-4">
              <EmptyState icon="🔍" title="Ninguna moneda coincide">
                Prueba con otro nombre o símbolo.
              </EmptyState>
            </div>
          ) : (
            <div className="ic-table-wrap">
              <table className="ic-table">
                <caption className="visually-hidden">
                  Monedas. Pulsa una fila para ver su ficha.
                </caption>
                <thead>
                  <tr>
                    {COLUMNS.map((column) => {
                      const active = sort.key === column.key;
                      return (
                        <th
                          key={column.key}
                          scope="col"
                          className={`${column.numeric ? "is-num" : "ic-table__sticky"}${column.hideSm ? " d-none d-md-table-cell" : ""}`}
                          aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                        >
                          <button type="button" onClick={() => toggleSort(column.key)}>
                            {column.label}
                            {active ? (
                              sort.dir === 1 ? (
                                <CaretUpFill aria-hidden="true" />
                              ) : (
                                <CaretDownFill aria-hidden="true" />
                              )
                            ) : null}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((coin) => (
                    <tr
                      key={coin.symbol}
                      tabIndex={0}
                      onClick={() => open(coin)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          open(coin);
                        }
                      }}
                      aria-label={`${coin.name}, ver ficha`}
                    >
                      <td className="ic-table__sticky">
                        <span className="d-flex align-items-center gap-2">
                          <AssetLogo token={coin} asset={coin.baseAsset} size={30} />
                          <span className="d-flex flex-column">
                            <strong className="lh-sm">{coin.name}</strong>
                            <span className="small text-secondary ic-mono">{coin.baseAsset}</span>
                          </span>
                        </span>
                      </td>
                      <td className="is-num">{formatPrice(coin.price)}</td>
                      <td className="is-num">
                        <DeltaBadge value={coin.priceChangePercent} />
                      </td>
                      <td className="is-num d-none d-md-table-cell">
                        {compactUsd(coin.volumeValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="ic-pager">
            <span className="text-secondary">
              {filtered.length === 0
                ? "0 monedas"
                : `${currentPage * pageSize + 1}–${Math.min(filtered.length, (currentPage + 1) * pageSize)} de ${filtered.length}`}
            </span>
            <div className="d-flex align-items-center gap-2">
              <label htmlFor="page-size" className="small text-secondary">
                Filas
              </label>
              <select
                id="page-size"
                className="form-select form-select-sm w-auto"
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(0);
                }}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-sm btn-light"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
              >
                Anterior
              </button>
              <span className="ic-mono small">
                {currentPage + 1}/{pageCount}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-light"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage(currentPage + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        </Panel>
      )}
      <p className="small text-secondary mt-3 mb-0">
        Volumen en dólares de las últimas 24 h. Datos de Binance.
      </p>
    </div>
  );
}
