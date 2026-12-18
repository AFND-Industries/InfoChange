import Spinner from "react-bootstrap/Spinner";

import EmptyState from "../../../components/ui/EmptyState";
import { useTrading } from "../context/TradingContext";
import AdvancedChart from "./AdvancedChart";
import SimpleChart from "./SimpleChart";

function TradingChart() {
  const { pair, symbol, mode, isLoading, error } = useTrading();

  if (isLoading) {
    return (
      <div className="ic-chart-state">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Cargando el par</span>
        </Spinner>
      </div>
    );
  }

  // Que no se pueda leer el catalogo de pares no significa que el par no
  // exista: el mensaje del error ya viene redactado.
  if (error) {
    return (
      <div className="ic-chart-state">
        <EmptyState tone="danger" title="No se puede cargar el mercado">
          {error.message}
        </EmptyState>
      </div>
    );
  }

  if (pair === undefined) {
    return (
      <div className="ic-chart-state">
        <EmptyState icon="🔍" title={`El par ${symbol} no existe`}>
          Elige otro en la lista de mercados.
        </EmptyState>
      </div>
    );
  }

  // Solo se monta el grafico del modo activo: dos widgets de TradingView a la
  // vez no salen gratis.
  return mode === 0 ? (
    <SimpleChart key={pair.symbol} symbol={pair.symbol} />
  ) : (
    <AdvancedChart key={pair.symbol} symbol={pair.symbol} />
  );
}

export default TradingChart;
