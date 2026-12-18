import { useState } from "react";

import { formatPrice } from "../../lib/format";
import { ArrowDownUp } from "../../lib/icons";

/** Valor para un `input type="number"`: sin notacion cientifica ni ceros de relleno. */
const toInputValue = (value, decimals) => String(Number(value.toFixed(decimals)));

/** Conversor entre el activo y dolares al precio de mercado. */
export default function CoinConverter({ asset, price }) {
  const [amount, setAmount] = useState("");
  const [dollars, setDollars] = useState("");

  const hasPrice = Number.isFinite(price) && price > 0;

  const onAmountChange = (value) => {
    setAmount(value);
    setDollars(hasPrice && value !== "" ? toInputValue(Number(value) * price, 2) : "");
  };

  const onDollarsChange = (value) => {
    setDollars(value);
    setAmount(hasPrice && value !== "" ? toInputValue(Number(value) / price, 8) : "");
  };

  return (
    <>
      <label htmlFor="conv-asset" className="form-label">
        {asset}
      </label>
      <div className="input-group mb-2">
        <input
          id="conv-asset"
          type="number"
          inputMode="decimal"
          className="form-control ic-numeric"
          placeholder="0"
          value={amount}
          onChange={(event) => onAmountChange(event.target.value)}
          disabled={!hasPrice}
        />
        <span className="input-group-text">{asset}</span>
      </div>
      <div className="text-center text-secondary my-1" aria-hidden="true">
        <ArrowDownUp />
      </div>
      <label htmlFor="conv-usd" className="form-label">
        Dólares
      </label>
      <div className="input-group">
        <input
          id="conv-usd"
          type="number"
          inputMode="decimal"
          className="form-control ic-numeric"
          placeholder="0"
          value={dollars}
          onChange={(event) => onDollarsChange(event.target.value)}
          disabled={!hasPrice}
        />
        <span className="input-group-text">USD</span>
      </div>
      <p className="form-text mb-0 mt-2">
        1 {asset} = {hasPrice ? `${formatPrice(price)} $` : "—"}
      </p>
    </>
  );
}
