import { useState } from "react";
import Spinner from "react-bootstrap/Spinner";

import EmptyState from "../../../../components/ui/EmptyState";
import Panel from "../../../../components/ui/Panel";
import Segmented from "../../../../components/ui/Segmented";
import {
  usePaymentHistory,
  useTradeHistory,
  useTransferHistory,
} from "../../../../hooks/useHistory";
import { useSession } from "../../../../hooks/useSession";
import { formatAsset, formatDateTime, formatPrice, formatUsd } from "../../../../lib/format";
import { Download } from "../../../../lib/icons";
import { useToast } from "../../../../providers/ToastProvider";
import BizumHistory from "./components/BizumHistory";
import PaymentHistory from "./components/PaymentHistory";
import TradeHistory from "./components/TradeHistory";

const PAGE = 8;

const TABS = [
  { value: "trades", label: "Operaciones" },
  { value: "payments", label: "Ingresos y retiradas" },
  { value: "transfers", label: "Bizums", accent: "var(--ic-bizum)" },
];

const nameOf = (person) => person?.username ?? `#${person?.id ?? "?"}`;

export default function History() {
  const [showItems, setShowItems] = useState(PAGE);
  const [tab, setTab] = useState(TABS[0].value);
  const [buildingReport, setBuildingReport] = useState(false);
  const toast = useToast();
  const { user } = useSession();

  const queries = {
    trades: useTradeHistory(),
    payments: usePaymentHistory(),
    transfers: useTransferHistory(),
  };
  const activeQuery = queries[tab];
  const activeItems = activeQuery.data ?? [];
  const reportReady = Object.values(queries).every((query) => query.data !== undefined);

  const selectTab = (value) => {
    setTab(value);
    setShowItems(PAGE);
  };

  /**
   * `jspdf` y su complemento de tablas pesan cerca de un megabyte. Se cargan
   * aqui, al pulsar: quien nunca descarga el informe tampoco descarga la
   * libreria. El contenido se escribe con `text()` y celdas de tabla, nunca con
   * `html()`, asi que los datos no se interpretan como marcado.
   */
  const generatePDF = async () => {
    setBuildingReport(true);

    try {
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
      ]);

      const doc = new jsPDF();
      const tableStyle = {
        startY: 20,
        theme: "grid",
        headStyles: {
          fillColor: [146, 220, 229],
          textColor: [18, 18, 18],
          fontStyle: "bold",
          lineColor: [18, 18, 18],
          lineWidth: 0.3,
        },
        bodyStyles: { textColor: [18, 18, 18], lineColor: [18, 18, 18], lineWidth: 0.2 },
      };
      const title = (text) => {
        doc.setFontSize(16);
        doc.text(text, 14, 13);
      };

      title("InfoChange · Operaciones");
      autoTable(doc, {
        ...tableStyle,
        head: [["ID", "Par", "Tipo", "Pagado", "Recibido", "Comisión", "Precio", "Fecha"]],
        body: (queries.trades.data ?? []).map((trade) => [
          trade.id,
          trade.symbol,
          trade.side === "BUY" ? "Compra" : "Venta",
          `${formatAsset(trade.paidAmount)} ${trade.paidAsset}`,
          `${formatAsset(trade.receivedAmount)} ${trade.receivedAsset}`,
          `${formatAsset(trade.fee)} ${trade.paidAsset}`,
          formatPrice(trade.price),
          formatDateTime(trade.executedAt),
        ]),
      });

      doc.addPage();
      title("InfoChange · Ingresos y retiradas");
      autoTable(doc, {
        ...tableStyle,
        head: [["ID", "Tipo", "Método", "Referencia", "Importe", "Fecha"]],
        body: (queries.payments.data ?? []).map((payment) => [
          payment.id,
          payment.kind === "DEPOSIT" ? "Ingreso" : "Retirada",
          payment.method,
          payment.methodReference ?? "-",
          formatUsd(payment.amount),
          formatDateTime(payment.createdAt),
        ]),
      });

      doc.addPage();
      title("InfoChange · Bizums");
      autoTable(doc, {
        ...tableStyle,
        head: [["ID", "De", "Para", "Importe", "Fecha"]],
        body: (queries.transfers.data ?? []).map((bizum) => [
          bizum.id,
          nameOf(bizum.sender),
          nameOf(bizum.recipient),
          formatUsd(bizum.amount),
          formatDateTime(bizum.createdAt),
        ]),
      });

      doc.save("infochange-historial.pdf");
    } catch (error) {
      toast.error("No se ha podido generar el informe", error.message);
    } finally {
      setBuildingReport(false);
    }
  };

  return (
    <Panel
      title="Movimientos"
      actions={
        <button
          type="button"
          className="btn btn-sm btn-light"
          disabled={!reportReady || buildingReport}
          onClick={generatePDF}
        >
          <Download aria-hidden="true" />
          {buildingReport ? "Generando…" : "Descargar PDF"}
        </button>
      }
    >
      <Segmented
        label="Tipo de movimiento"
        idPrefix="hist"
        options={TABS.map((option) => ({
          ...option,
          badge: queries[option.value].data?.length,
          panelId: "hist-panel",
        }))}
        value={tab}
        onChange={selectTab}
        size="sm"
        className="mb-3"
      />

      <div id="hist-panel" role="tabpanel" aria-labelledby={`hist-tab-${tab}`}>
        {activeQuery.isPending ? (
          <div className="d-flex justify-content-center py-5">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Cargando…</span>
            </Spinner>
          </div>
        ) : activeQuery.error ? (
          <EmptyState tone="danger" title="No se ha podido cargar">
            {activeQuery.error.message}
          </EmptyState>
        ) : activeItems.length === 0 ? (
          <EmptyState icon="🗂️" title="Aún no hay movimientos aquí">
            Cuando operes, ingreses o envíes dinero, aparecerá en esta lista.
          </EmptyState>
        ) : tab === "trades" ? (
          <TradeHistory trades={activeItems} showItems={showItems} />
        ) : tab === "payments" ? (
          <PaymentHistory payments={activeItems} showItems={showItems} />
        ) : (
          <BizumHistory transfers={activeItems} showItems={showItems} currentUserId={user?.id} />
        )}

        {showItems < activeItems.length ? (
          <div className="d-flex justify-content-center mt-3">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setShowItems((items) => items + PAGE)}
            >
              Mostrar más ({activeItems.length - showItems})
            </button>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
