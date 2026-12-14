import { useEffect, useRef } from "react";

import { useTheme } from "../lib/theme";

/**
 * Miniatura de cotizacion de TradingView.
 *
 * TradingView lee su configuracion del cuerpo del <script>. Se pone con
 * `textContent` (nunca `innerHTML`) y el contenedor se vacia al desmontar, de
 * modo que cada montaje, y cada cambio de tema, parte de cero.
 */
export default function TradingViewWidget({ symbol = "BITSTAMP:BTCUSD", height = 220 }) {
  const containerRef = useRef(null);
  const { resolved } = useTheme();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js";
    script.async = true;
    script.textContent = JSON.stringify({
      symbol,
      width: "100%",
      height,
      locale: "es",
      dateRange: "3M",
      colorTheme: resolved,
      isTransparent: true,
      autosize: false,
      largeChartUrl: "",
      chartOnly: false,
      noTimeScale: false,
    });

    container.appendChild(script);

    return () => {
      // TradingView cuelga su iframe del mismo contenedor.
      container.replaceChildren();
    };
  }, [symbol, height, resolved]);

  return <div className="tradingview-widget-container__widget" ref={containerRef} />;
}
