/**
 * Formulario de un lado de la orden (comprar o vender). `BuyAndSell` se queda
 * con el calculo y las llamadas a la API; aqui solo se pinta.
 *
 * Modo novato: una cantidad y un resumen. Modo profesional: ademas, la
 * cantidad a recibir y un deslizador de porcentaje del saldo.
 */
function TradePanel({
  mode = 0,
  side,
  available,
  onMax,
  amount,
  total,
  range,
  receives,
  fee,
  submitLabel,
  onSubmit,
  busy = false,
  waitingPrice = false,
}) {
  const isBuy = side === "BUY";

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="small text-secondary">
          Disponible: <strong className="ic-numeric text-body">{available}</strong>
        </span>
        <button type="button" className="btn btn-sm btn-light py-0 px-2" onClick={onMax}>
          Máx.
        </button>
      </div>

      <label htmlFor={amount.id} className="form-label">
        {amount.label}
      </label>
      <div className="input-group input-group-lg mb-3">
        <input
          type="text"
          inputMode="decimal"
          id={amount.id}
          className="form-control ic-numeric"
          placeholder="0"
          autoComplete="off"
          value={amount.value}
          onChange={amount.onChange}
        />
        <span className="input-group-text">{amount.suffix}</span>
      </div>

      {mode === 1 ? (
        <>
          <label htmlFor={range.id} className="form-label d-flex justify-content-between">
            <span>{range.label}</span>
            <span className="ic-numeric">{Math.round(range.value)} %</span>
          </label>
          <input
            type="range"
            id={range.id}
            className="form-range mb-3"
            value={range.value}
            onChange={range.onChange}
          />
          <label htmlFor={total.id} className="form-label">
            {total.label}
          </label>
          <div className="input-group mb-3">
            <input
              type="text"
              inputMode="decimal"
              id={total.id}
              className="form-control ic-numeric"
              placeholder="0"
              autoComplete="off"
              value={total.value}
              onChange={total.onChange}
            />
            <span className="input-group-text">{total.suffix}</span>
          </div>
        </>
      ) : null}

      <dl className="ic-order-summary">
        <div>
          <dt>Recibes aprox.</dt>
          <dd className="ic-numeric">{receives}</dd>
        </div>
        <div>
          <dt>Comisión (0,065 %)</dt>
          <dd className="ic-numeric">{fee}</dd>
        </div>
      </dl>

      <button
        type="submit"
        className={`btn btn-lg w-100 ${isBuy ? "btn-success" : "btn-danger"}`}
        disabled={busy || waitingPrice}
      >
        {waitingPrice ? "Esperando precio…" : submitLabel}
      </button>
      {mode === 1 ? (
        <p className="form-text text-center mt-2 mb-0">
          Modo profesional: se ejecuta sin confirmación.
        </p>
      ) : null}
    </form>
  );
}

export default TradePanel;
