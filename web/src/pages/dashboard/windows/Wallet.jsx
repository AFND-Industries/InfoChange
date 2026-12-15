import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AssetLogo from "../../../components/ui/AssetLogo";
import EmptyState from "../../../components/ui/EmptyState";
import Panel from "../../../components/ui/Panel";
import StatTile from "../../../components/ui/StatTile";
import { usePriceLookup, useTokenLookup } from "../../../hooks/useMarket";
import { useSession } from "../../../hooks/useSession";
import { formatAsset, formatUsd, totalBalanceUsd } from "../../../lib/format";
import { ArrowDownLeft, ArrowUpRight, GraphUpArrow } from "../../../lib/icons";

const MAX_DEPOSIT = 1000000;

export default function Wallet() {
  const navigate = useNavigate();
  const { balances } = useSession();
  const priceOf = usePriceLookup();
  const tokenOf = useTokenLookup();

  const [amount, setAmount] = useState("");
  const [error, setError] = useState(undefined);

  const totalUsd = totalBalanceUsd(balances, priceOf);
  const btcPrice = priceOf("BTC");
  const totalBtc = btcPrice > 0 ? totalUsd / btcPrice : 0;

  const usdtBalance = Number(
    balances.find((balance) => balance.asset === "USDT")?.quantity ?? "0",
  );

  const positions = balances
    .map((balance) => ({
      ...balance,
      token: tokenOf(balance.asset),
      valueUsd: Number(balance.quantity) * priceOf(balance.asset),
    }))
    .filter((position) => Number(position.quantity) > 0)
    .sort((a, b) => b.valueUsd - a.valueUsd);

  /** Lleva al formulario de pago con la cantidad ya introducida. */
  const goToPayment = (action) => {
    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      setError(
        action === "in"
          ? "Indica cuánto quieres añadir (mayor que 0)."
          : "Indica cuánto quieres retirar (mayor que 0).",
      );
      return;
    }

    if (action === "in" && value >= MAX_DEPOSIT) {
      setError("Como máximo puedes añadir menos de 1 millón de dólares de una vez.");
      return;
    }

    if (action === "out" && value > usdtBalance) {
      setError(`Solo tienes ${formatUsd(usdtBalance)} disponibles para retirar.`);
      return;
    }

    setError(undefined);
    setAmount("");
    // El importe viaja como cadena: es lo que espera `useDeposit`/`useWithdraw`.
    navigate("/payment", {
      state: { type: "USDT", quantity: amount.trim(), action },
    });
  };

  return (
    <div className="d-grid gap-4">
      <div className="row g-3">
        <div className="col-md-4">
          <StatTile label="Valor estimado" value={formatUsd(totalUsd)} accent="var(--ic-cyan)" />
        </div>
        <div className="col-md-4">
          <StatTile
            label="Equivalente en BTC"
            value={`${formatAsset(totalBtc, 6)} BTC`}
            accent="var(--ic-cyan)"
          />
        </div>
        <div className="col-md-4">
          <StatTile
            label="USDT disponible"
            value={formatUsd(usdtBalance)}
            hint="Para operar, enviar o retirar"
            accent="var(--ic-cyan)"
          />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-4 order-lg-2">
          <Panel title="Mover fondos">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                goToPayment("in");
              }}
              noValidate
            >
              <label htmlFor="dollarInput" className="form-label">
                Importe
              </label>
              <div className="input-group input-group-lg mb-3">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  id="dollarInput"
                  className="form-control ic-numeric"
                  placeholder="0,00"
                  value={amount}
                  aria-invalid={error ? "true" : undefined}
                  aria-describedby={error ? "wallet-error" : undefined}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setError(undefined);
                  }}
                />
                <span className="input-group-text">USD</span>
              </div>

              <div className="d-grid gap-2">
                <button type="submit" className="btn btn-primary">
                  <ArrowDownLeft aria-hidden="true" /> Añadir saldo
                </button>
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => goToPayment("out")}
                >
                  <ArrowUpRight aria-hidden="true" /> Retirar a mi banco
                </button>
              </div>

              {error ? (
                <div id="wallet-error" className="alert alert-danger mt-3 mb-0" role="alert">
                  {error}
                </div>
              ) : null}
            </form>
          </Panel>
        </div>

        <div className="col-lg-8 order-lg-1">
          <Panel
            title="Tus activos"
            flush
            actions={
              <Link to="/trading" className="btn btn-sm btn-light">
                <GraphUpArrow aria-hidden="true" /> Operar
              </Link>
            }
          >
            {positions.length === 0 ? (
              <div className="p-4">
                <EmptyState icon="🪙" title="Todavía no tienes monedas">
                  Añade saldo o ve a Trading para hacer tu primera compra.
                </EmptyState>
              </div>
            ) : (
              <ul className="ic-rows px-3 px-md-4">
                {positions.map((position) => {
                  const share = totalUsd > 0 ? (position.valueUsd / totalUsd) * 100 : 0;
                  return (
                    <li className="ic-row" key={position.asset}>
                      <AssetLogo token={position.token} asset={position.asset} size={38} />
                      <div className="ic-row__main">
                        <p className="ic-row__title">{position.token?.name ?? position.asset}</p>
                        <p className="ic-row__meta ic-numeric">
                          {formatAsset(position.quantity)} {position.asset}
                        </p>
                        <div
                          className="ic-share"
                          role="img"
                          aria-label={`${share.toFixed(1)} % de la cartera`}
                        >
                          <span style={{ width: `${Math.max(share, 1)}%` }} />
                        </div>
                      </div>
                      <div className="ic-row__end">
                        <p className="ic-row__title ic-numeric">{formatUsd(position.valueUsd)}</p>
                        <p className="ic-row__meta ic-numeric">{share.toFixed(1)} %</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
