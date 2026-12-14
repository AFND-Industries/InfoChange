import { AdvancedRealTimeChart } from "react-ts-tradingview-widgets";

import { useTheme } from "../../../lib/theme";

function AdvancedChart({ symbol }) {
  const { resolved } = useTheme();

  return (
    <AdvancedRealTimeChart
      key={resolved}
      locale="es"
      autosize
      theme={resolved}
      symbol={symbol}
      interval="1D"
      timezone="Etc/UTC"
      style={1}
      hide_top_toolbar={false}
      hide_side_toolbar={false}
      allow_symbol_change={false}
    />
  );
}

export default AdvancedChart;
