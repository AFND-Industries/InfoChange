import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import AuthLayout from "../../components/AuthLayout";
import BusyOverlay from "../../components/BusyOverlay";
import EmptyState from "../../components/ui/EmptyState";
import Panel from "../../components/ui/Panel";
import ProductBadge from "../../components/ui/ProductBadge";
import { useSession } from "../../hooks/useSession";
import { useDeposit, useWithdraw } from "../../hooks/useWallet";
import { formatUsd } from "../../lib/format";
import { useToast } from "../../providers/ToastProvider";
import RegisterStepper from "../Login_Register/steps/RegisterStepper";
import ConfirmPayment from "./steps/ConfirmPayment";
import { CardForm, IbanForm, PaypalForm } from "./steps/DataForm";
import PaymentCompleted from "./steps/PaymentCompleted";
import SelectPayMethod from "./steps/SelectPayMethod";

import "./payment.css";

const TOTAL_STEPS = 4;
const SETTLEMENT_ASSET = "USDT";

/**
 * Normaliza lo que llega en el estado de navegacion. El importe se mantiene como
 * cadena para no perder precision y solo se acepta si es un numero positivo:
 * antes bastaba con llegar aqui con una cantidad negativa para que una retirada
 * sumase saldo en lugar de restarlo.
 */
function readCart(state) {
  if (!state) return null;

  const action = state.action === "in" || state.action === "out" ? state.action : null;
  if (!action) return null;

  const amount = String(state.amount ?? state.quantity ?? "")
    .trim()
    .replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(amount) || Number(amount) <= 0) return null;

  return { action, amount };
}

export default function Payment() {
  const cart = readCart(useLocation().state);

  const [step, setStep] = useState(1);
  const [method, setMethod] = useState(null);

  const toast = useToast();
  const { balances } = useSession();
  const deposit = useDeposit();
  const withdraw = useWithdraw();

  // Ambas mutaciones se declaran siempre; solo se usa la que toca.
  const mutation = cart?.action === "out" ? withdraw : deposit;

  if (cart === null) {
    return (
      <AuthLayout back={{ to: "/dashboard?tab=cartera", label: "Volver a la cartera" }}>
        <EmptyState
          tone="danger"
          title="No hay ninguna operación en curso"
          action={
            <Link to="/dashboard" className="btn btn-dark">
              Ir a mi cartera
            </Link>
          }
        >
          La cantidad indicada no es válida. Vuelve a intentarlo desde tu cartera.
        </EmptyState>
      </AuthLayout>
    );
  }

  const isDeposit = cart.action === "in";
  // No tener fila de USDT es tener cero: si se dejase sin definir, el aviso de
  // saldo insuficiente se apagaria justo en el caso en que siempre acierta.
  const available =
    balances.find((balance) => balance.asset === SETTLEMENT_ASSET)?.quantity ??
    "0";

  const selectMethod = (type) => {
    // Si se vuelve al mismo medio se conservan los datos ya escritos; si se
    // cambia de medio se descartan los del anterior.
    setMethod((current) => (current?.type === type ? current : { type }));
    setStep(2);
  };

  // El medio se conserva al volver al paso 1: es `selectMethod` quien decide si
  // los datos siguen valiendo (mismo medio) o se descartan (medio distinto).
  const backToMethods = () => setStep(1);

  const backToForm = () => {
    mutation.reset();
    setStep(2);
  };

  const confirm = async () => {
    try {
      await mutation.mutateAsync({ amount: cart.amount, method });
      setStep(TOTAL_STEPS);
    } catch (error) {
      toast.error(
        isDeposit
          ? "No se ha podido completar el pago"
          : "No se ha podido completar la retirada",
        error.message,
      );
    }
  };

  const steps = [
    "Método",
    "Datos",
    "Revisión",
    isDeposit ? "Ingreso hecho" : "Retirada hecha",
  ];

  return (
    <AuthLayout
      wide
      back={
        step === TOTAL_STEPS ? null : { to: "/dashboard?tab=cartera", label: "Cancelar" }
      }
    >
      <BusyOverlay
        show={mutation.isPending}
        label={isDeposit ? "Procesando el pago…" : "Procesando la retirada…"}
      />

      <div className="ic-pay-head">
        <ProductBadge product="pay" tagline="Pasarela de pago simulada" />
        <div className="ic-pay-amount">
          <span className="ic-eyebrow mb-0">{isDeposit ? "Vas a añadir" : "Vas a retirar"}</span>
          <span className="ic-numeric">{formatUsd(cart.amount)}</span>
        </div>
      </div>

      <Panel>
        <RegisterStepper steps={steps} activeStep={step - 1} accent="var(--ic-cyan)" />

        {step === 1 ? (
          <SelectPayMethod action={cart.action} onSelect={selectMethod} />
        ) : step === 2 ? (
          <DataStep
            method={method}
            onSubmit={(filled) => {
              setMethod(filled);
              setStep(3);
            }}
            onBack={backToMethods}
          />
        ) : step === 3 ? (
          <ConfirmPayment
            cart={cart}
            method={method}
            available={available}
            error={mutation.isError ? mutation.error.message : null}
            pending={mutation.isPending}
            onConfirm={confirm}
            onBack={backToForm}
          />
        ) : (
          <PaymentCompleted cart={cart} />
        )}
      </Panel>
    </AuthLayout>
  );
}

function DataStep({ method, onSubmit, onBack }) {
  const props = { method, onSubmit, onBack };

  if (method?.type === "CARD") return <CardForm {...props} />;
  if (method?.type === "IBAN") return <IbanForm {...props} />;
  if (method?.type === "PAYPAL") return <PaypalForm {...props} />;
  return null;
}
