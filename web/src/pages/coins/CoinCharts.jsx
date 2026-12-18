import { memo, useState } from "react";
import { SymbolOverview, Timeline } from "react-ts-tradingview-widgets";

import Panel from "../../components/ui/Panel";
import Segmented from "../../components/ui/Segmented";
import { BarChartLine, Newspaper } from "../../lib/icons";
import { useTheme } from "../../lib/theme";

/**
 * Los widgets de TradingView vuelven a inyectar su script cada vez que cambian
 * sus props. Aislarlos detras de `memo` evita que se recarguen con cada precio
 * nuevo; el tema va en la `key` para que se regeneren al cambiarlo.
 */
const PriceChart = memo(function PriceChart({ symbol, theme }) {
  return (
    <SymbolOverview
      key={theme}
      colorTheme={theme}
      isTransparent
      symbols={[symbol]}
      chartType="area"
      lineColor="#2fb6c6"
      topColor="rgba(146, 220, 229, 0.45)"
      bottomColor="rgba(146, 220, 229, 0)"
      chartOnly
      width="100%"
      height={460}
      locale="es"
    />
  );
});

const NewsTimeline = memo(function NewsTimeline({ symbol, theme }) {
  return (
    <Timeline
      key={theme}
      colorTheme={theme}
      isTransparent
      feedMode="symbol"
      market="crypto"
      symbol={symbol}
      locale="es"
      height={520}
      width="100%"
    />
  );
});

/**
 * Grafico y noticias como dos pestanas. Antes era una columna con scroll
 * propio dentro de la pagina (scroll dentro de scroll), con un indice que
 * seguia la posicion leyendo `getBoundingClientRect` en cada evento.
 */
export default function CoinCharts({ asset }) {
  const [tab, setTab] = useState("chart");
  const { resolved } = useTheme();

  return (
    <Panel
      title={
        <Segmented
          label="Contenido"
          idPrefix="coin"
          size="sm"
          options={[
            { value: "chart", label: "Gráfico", icon: <BarChartLine />, panelId: "coin-panel" },
            { value: "news", label: "Noticias", icon: <Newspaper />, panelId: "coin-panel" },
          ]}
          value={tab}
          onChange={setTab}
        />
      }
      bodyClassName="p-2"
    >
      <div id="coin-panel" role="tabpanel" aria-labelledby={`coin-tab-${tab}`}>
        {tab === "chart" ? (
          <PriceChart symbol={`${asset}USDT`} theme={resolved} />
        ) : (
          <NewsTimeline symbol={`${asset}USD`} theme={resolved} />
        )}
      </div>
    </Panel>
  );
}
