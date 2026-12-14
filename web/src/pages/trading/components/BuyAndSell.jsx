import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import BusyOverlay from "../../../components/BusyOverlay";
import Panel from "../../../components/ui/Panel";
import Segmented from "../../../components/ui/Segmented";
import { useSession } from "../../../hooks/useSession";
import { useTrade } from "../../../hooks/useWallet";
import { ApiError } from "../../../lib/api";
import { formatAsset } from "../../../lib/format";
import { useToast } from "../../../providers/ToastProvider";
import { useTrading } from "../context/TradingContext";
import JustCloseModal from "./JustCloseModal";
import TradeConfirmationModal from "./TradeConfirmationModal";
import TradePanel from "./TradePanel";

/** Comision del exchange: la misma que aplica el servidor, 0,065 %. */
const TRADING_FEE = 0.00065;

/** Tope que acepta la API; escribir mas no sirve de nada. */
const MAX_AMOUNT = 1_000_000_000;

/** Solo digitos y como mucho ocho decimales. */
const AMOUNT_PATTERN = /^\d*(\.\d{0,8})?$/;

const EMPTY_SIDE = { paid: "", received: "", range: 0 };

/** Cantidad calculada, lista para meter en un campo de texto. */
const toAmountText = (value) => (Number.isFinite(value) ? value.toFixed(8) : "");

/** La cadena que espera la API: sin punto suelto ni parte entera vacia. */
function normalizeAmount(text) {
    const value = text.trim();
    if (value.length === 0) return "";

    const [whole, fraction] = value.split(".");
    const integerPart = whole.length === 0 ? "0" : whole;
    return fraction === undefined || fraction.length === 0
        ? integerPart
        : `${integerPart}.${fraction}`;
}

/**
 * Formulario de compra y venta. Solo se monta con un par valido: la pantalla ya
 * avisa antes si el simbolo de la URL no existe.
 */
function BuyAndSell() {
    const toast = useToast();

    const { pair, price, mode } = useTrading();
    const { status, balances } = useSession();
    const trade = useTrade();

    // Un solo formulario con selector Comprar/Vender: antes habia dos paneles
    // lado a lado en escritorio y pestanas en movil, con el mismo marcado dos
    // veces.
    const [visibleSide, setVisibleSide] = useState("BUY");
    const [buy, setBuy] = useState(EMPTY_SIDE);
    const [sell, setSell] = useState(EMPTY_SIDE);
    const [alert, setAlert] = useState(null);
    const [confirmation, setConfirmation] = useState(null);

    const symbol = pair.symbol;

    useEffect(() => {
        setBuy(EMPTY_SIDE);
        setSell(EMPTY_SIDE);
    }, [symbol]);

    const quoteDecimals = mode === 0 ? 2 : 8;
    const baseLabel = mode === 0 ? pair.baseAssetName : pair.baseAsset;
    const quoteName = mode === 0 ? "dólares" : pair.quoteAsset;
    // En modo novato la moneda de cambio se presenta como dinero de toda la
    // vida; en modo profesional se nombra el activo.
    const quoteSuffix = mode === 0 ? "$" : " " + pair.quoteAsset;

    const paidAssetOf = (side) => (side === "BUY" ? pair.quoteAsset : pair.baseAsset);

    const balanceOf = useCallback(
        (asset) => {
            const found = balances.find((balance) => balance.asset === asset);
            return found === undefined ? 0 : Number(found.quantity);
        },
        [balances],
    );

    /** Pasa de lo que se paga a lo que se recibe (o al reves), sin comision. */
    const convert = (side, field, value) => {
        if (!(price > 0)) return NaN;
        if (field === "paid") return side === "BUY" ? value / price : value * price;
        return side === "BUY" ? value * price : value / price;
    };

    /** Estado completo de un lado a partir del campo que se acaba de tocar. */
    const buildSide = (side, field, text) => {
        const numeric = Number(text);
        const opposite =
            text.length === 0 || !Number.isFinite(numeric)
                ? ""
                : toAmountText(convert(side, field, numeric));

        const paid = field === "paid" ? text : opposite;
        const received = field === "paid" ? opposite : text;

        const available = balanceOf(paidAssetOf(side));
        const spent = Number(paid);
        const range =
            available > 0 && Number.isFinite(spent)
                ? Math.min(100, (100 * spent) / available)
                : 0;

        return { paid, received, range };
    };

    const setSide = (side, next) => (side === "BUY" ? setBuy(next) : setSell(next));

    const handleAmountChange = (side, field) => (event) => {
        const text = event.target.value.trim();
        // Lo que no encaje se ignora, de modo que el campo nunca llega a
        // contener algo que no sea una cantidad.
        if (!AMOUNT_PATTERN.test(text) || Number(text) > MAX_AMOUNT) return;

        setSide(side, buildSide(side, field, text));
    };

    const handleRangeChange = (side) => (event) => {
        const percent = Number(event.target.value);
        const amount = (percent / 100) * balanceOf(paidAssetOf(side));
        const next = buildSide(side, "paid", amount > 0 ? amount.toFixed(8) : "");

        // Se respeta la posicion exacta del deslizador en lugar de recalcularla
        // desde la cantidad, que redondea a ocho decimales.
        setSide(side, { ...next, range: percent });
    };

    /** Comision y cantidad recibida estimadas, con el mismo calculo que la API. */
    const estimate = (side) => {
        const state = side === "BUY" ? buy : sell;
        const paid = Number(state.paid);

        if (!(price > 0) || !Number.isFinite(paid) || paid <= 0) {
            return { fee: 0, received: 0 };
        }

        const fee = paid * TRADING_FEE;
        const net = paid - fee;
        return { fee, received: side === "BUY" ? net / price : net * price };
    };

    const execute = async (side, quantity) => {
        setConfirmation(null);

        try {
            const { trade: done } = await trade.mutateAsync({ symbol, quantity, side });

            setBuy(EMPTY_SIDE);
            setSell(EMPTY_SIDE);

            toast.success(
                side === "BUY" ? "Compra realizada con éxito" : "Venta realizada con éxito",
                side === "BUY" ? (
                    <>
                        Has comprado <b>{formatAsset(done.receivedAmount)} {baseLabel}</b> por{" "}
                        <b>{formatAsset(done.paidAmount, quoteDecimals)}{quoteSuffix}</b> y has
                        pagado <b>{formatAsset(done.fee, quoteDecimals)}{quoteSuffix}</b> de
                        comisión.
                    </>
                ) : (
                    <>
                        Has vendido <b>{formatAsset(done.paidAmount)} {baseLabel}</b> por{" "}
                        <b>{formatAsset(done.receivedAmount, quoteDecimals)}{quoteSuffix}</b> y has
                        pagado <b>{formatAsset(done.fee)} {baseLabel}</b> de comisión.
                    </>
                ),
            );
        } catch (error) {
            toast.error(
                "La operación no se ha completado",
                error instanceof ApiError
                    ? error.message
                    : "Se ha producido un error inesperado.",
            );
        }
    };

    const submit = (side) => {
        const state = side === "BUY" ? buy : sell;
        const quantity = normalizeAmount(state.paid);
        const amount = Number(quantity);

        if (!(price > 0)) {
            setAlert({
                title: "Sin precio de mercado",
                body: "Todavía no tenemos el precio de este par. Espera unos segundos.",
            });
            return;
        }

        if (!(amount > 0)) {
            setAlert({
                title: "Cantidad no válida",
                body: "Introduce una cantidad mayor que cero.",
            });
            return;
        }

        if (balanceOf(paidAssetOf(side)) < amount) {
            setAlert({
                title: "Saldo insuficiente",
                body: `No tienes suficientes ${side === "BUY" ? quoteName : baseLabel}.`,
            });
            return;
        }

        // En modo novato se pide confirmacion antes de mover dinero.
        if (mode === 0) {
            setConfirmation({ side, quantity, received: estimate(side).received });
            return;
        }

        execute(side, quantity);
    };

    // El modal sigue montado mientras se desvanece, asi que se comprueba que
    // quede algo que confirmar.
    const confirmTrade = () => {
        if (confirmation !== null) execute(confirmation.side, confirmation.quantity);
    };

    const buyEstimate = estimate("BUY");
    const sellEstimate = estimate("SELL");
    const loggedIn = status === "authenticated";
    const isBuy = visibleSide === "BUY";

    const fillMax = (side) => () => {
        const available = balanceOf(paidAssetOf(side));
        setSide(side, buildSide(side, "paid", available > 0 ? toAmountText(available) : ""));
    };

    const panelProps = isBuy
        ? {
            side: "BUY",
            available: `${formatAsset(balanceOf(pair.quoteAsset), quoteDecimals)}${quoteSuffix}`,
            onMax: fillMax("BUY"),
            amount: {
                id: "buyAmount",
                label: mode === 0 ? "¿Cuánto quieres gastar?" : `Pagas (${pair.quoteAsset})`,
                suffix: quoteSuffix.trim(),
                value: buy.paid,
                onChange: handleAmountChange("BUY", "paid"),
            },
            total: {
                id: "buyTotal",
                label: `Recibes (${pair.baseAsset}, sin comisión)`,
                suffix: pair.baseAsset,
                value: buy.received,
                onChange: handleAmountChange("BUY", "received"),
            },
            range: {
                id: "buyRange",
                label: "Porcentaje del saldo a usar",
                value: buy.range,
                onChange: handleRangeChange("BUY"),
            },
            receives: `${formatAsset(buyEstimate.received)} ${baseLabel}`,
            fee: `${formatAsset(buyEstimate.fee, quoteDecimals)}${quoteSuffix}`,
            submitLabel: `Comprar ${baseLabel}`,
            onSubmit: () => submit("BUY"),
        }
        : {
            side: "SELL",
            available: `${formatAsset(balanceOf(pair.baseAsset))} ${baseLabel}`,
            onMax: fillMax("SELL"),
            amount: {
                id: "sellAmount",
                label: mode === 0 ? `¿Cuánto ${baseLabel} quieres vender?` : `Vendes (${pair.baseAsset})`,
                suffix: pair.baseAsset,
                value: sell.paid,
                onChange: handleAmountChange("SELL", "paid"),
            },
            total: {
                id: "sellTotal",
                label: `Recibes (${pair.quoteAsset}, sin comisión)`,
                suffix: pair.quoteAsset,
                value: sell.received,
                onChange: handleAmountChange("SELL", "received"),
            },
            range: {
                id: "sellRange",
                label: "Porcentaje del saldo a vender",
                value: sell.range,
                onChange: handleRangeChange("SELL"),
            },
            receives: `${formatAsset(sellEstimate.received, quoteDecimals)}${quoteSuffix}`,
            fee: `${formatAsset(sellEstimate.fee)} ${baseLabel}`,
            submitLabel: `Vender ${baseLabel}`,
            onSubmit: () => submit("SELL"),
        };

    return (
        <Panel title="Operar" bodyClassName="pt-3">
            <BusyOverlay show={trade.isPending} label="Ejecutando la orden…" />

            <Segmented
                label="Tipo de orden"
                idPrefix="order"
                stretch
                options={[
                    { value: "BUY", label: "Comprar", accent: "var(--ic-up)", panelId: "order-form" },
                    { value: "SELL", label: "Vender", accent: "var(--ic-down)", panelId: "order-form" },
                ]}
                value={visibleSide}
                onChange={setVisibleSide}
                className="mb-3 ic-seg--order"
            />

            <div id="order-form" role="tabpanel" aria-labelledby={`order-tab-${visibleSide}`}>
                {loggedIn ? (
                    <TradePanel
                        key={visibleSide}
                        mode={mode}
                        busy={trade.isPending}
                        waitingPrice={!(price > 0)}
                        {...panelProps}
                    />
                ) : (
                    <div className="ic-login-cta">
                        <p className="mb-3">
                            Para operar necesitas una cuenta. Es gratis y empiezas con{" "}
                            <strong>10.000 USDT</strong> ficticios.
                        </p>
                        <div className="d-grid gap-2">
                            <Link to="/register" className="btn btn-primary">
                                Crear cuenta
                            </Link>
                            <Link to="/login" className="btn btn-light" state={{ from: `/trading/${symbol}` }}>
                                Ya tengo cuenta
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            <TradeConfirmationModal
                show={confirmation !== null}
                side={confirmation?.side}
                title={confirmation?.side === "SELL" ? "Confirmar venta" : "Confirmar compra"}
                body={
                    confirmation === null ? null : confirmation.side === "BUY" ? (
                        <>
                            Vas a comprar unos{" "}
                            <b>{formatAsset(confirmation.received)} {baseLabel}</b> por{" "}
                            <b>{formatAsset(confirmation.quantity, quoteDecimals)}{quoteSuffix}</b>.
                        </>
                    ) : (
                        <>
                            Vas a vender <b>{formatAsset(confirmation.quantity)} {baseLabel}</b> y
                            recibirás unos{" "}
                            <b>{formatAsset(confirmation.received, quoteDecimals)}{quoteSuffix}</b>.
                        </>
                    )
                }
                onConfirm={confirmTrade}
                onHide={() => setConfirmation(null)}
            />

            <JustCloseModal
                show={alert !== null}
                title={alert === null ? "" : alert.title}
                body={alert === null ? null : alert.body}
                onHide={() => setAlert(null)}
            />
        </Panel>
    );
}

export default BuyAndSell;
