import { useEffect, useId, useState } from "react";

import BusyOverlay from "../../../../components/BusyOverlay";
import EmptyState from "../../../../components/ui/EmptyState";
import Panel from "../../../../components/ui/Panel";
import ProductBadge from "../../../../components/ui/ProductBadge";
import { useTransferHistory } from "../../../../hooks/useHistory";
import { useSession } from "../../../../hooks/useSession";
import { useRecipients, useTransfer } from "../../../../hooks/useWallet";
import { formatUsd } from "../../../../lib/format";
import { Send, X } from "../../../../lib/icons";
import { useToast } from "../../../../providers/ToastProvider";
import BizumItem from "../history/components/BizumItem";
import BizumConfirmationModal from "./components/BizumConfirmationModal";
import UserItem from "./components/UserItem";

const MAX_VALUE = 1000000000;
const MAX_DECIMALS = 2;
const MIN_QUERY = 2;
const SUGGESTIONS = 6;
const QUICK_AMOUNTS = ["10", "25", "50", "100"];

const countDecimals = (number) => {
  const decimalIndex = number.indexOf(".");
  return decimalIndex === -1 ? 0 : number.length - decimalIndex - 1;
};

export default function Bizum() {
  const { balances, user } = useSession();
  const transfer = useTransfer();
  const toast = useToast();
  const history = useTransferHistory();
  const listId = useId();

  const [userInput, setUserInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [highlighted, setHighlighted] = useState(0);
  const [amountInput, setAmountInput] = useState("");
  const [confirming, setConfirming] = useState(false);

  // Se espera a que el usuario deje de teclear para no lanzar una peticion por
  // pulsacion. El servidor exige al menos dos caracteres.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(userInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [userInput]);

  const { data: recipients, isFetching } = useRecipients(
    search.length >= MIN_QUERY ? search : "",
  );

  const typed = userInput.trim().toLowerCase();

  // Mientras llega la consulta, `recipients` conserva el resultado anterior. Se
  // repite el criterio del servidor para no ensenar ni un instante candidatos
  // que no correspondan a lo tecleado.
  const suggestions =
    typed.length < MIN_QUERY
      ? []
      : (recipients ?? [])
          .filter(
            (candidate) =>
              candidate.username.toLowerCase().includes(typed) ||
              candidate.firstName.toLowerCase().includes(typed) ||
              candidate.lastName.toLowerCase().includes(typed),
          )
          .slice(0, SUGGESTIONS);

  const listOpen = !selected && suggestions.length > 0;

  const choose = (candidate) => {
    setSelected(candidate);
    setUserInput("");
    setHighlighted(0);
  };

  const onSearchKeyDown = (event) => {
    if (!listOpen) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(suggestions[highlighted] ?? suggestions[0]);
    } else if (event.key === "Escape") {
      setUserInput("");
    }
  };

  const handleAmountInput = (value) => {
    const parsedValue = parseFloat(value);
    if (
      value === "" ||
      (!isNaN(value) &&
        parsedValue >= 0 &&
        countDecimals(value) <= MAX_DECIMALS &&
        parsedValue < MAX_VALUE)
    ) {
      setAmountInput(value.trim());
    }
  };

  const availableBalance = Number(
    balances.find((balance) => balance.asset === "USDT")?.quantity ?? "0",
  );

  const amount = parseFloat(amountInput);
  const overBalance = amountInput !== "" && amount > availableBalance;
  const canSend = selected !== null && amount > 0 && !overBalance;

  const handleBizum = async () => {
    setConfirming(false);
    if (!selected) return;

    try {
      await transfer.mutateAsync({ recipientId: selected.id, amount: amountInput });
      toast.success(
        "Bizum enviado",
        `Has enviado ${formatUsd(amountInput)} a @${selected.username}.`,
      );
      setSelected(null);
      setAmountInput("");
    } catch (error) {
      toast.error("No se ha podido enviar el bizum", error.message);
    }
  };

  const recent = (history.data ?? []).slice(0, 5);

  return (
    <div className="row g-4">
      <BusyOverlay show={transfer.isPending} label="Enviando bizum…" />

      <BizumConfirmationModal
        show={confirming}
        onHide={() => setConfirming(false)}
        recipient={selected}
        amount={amountInput}
        onConfirm={handleBizum}
      />

      <div className="col-lg-7">
        <Panel accent="var(--ic-bizum)" title="Enviar dinero" icon={<Send />}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
            <ProductBadge product="bizum" tagline="Al instante entre usuarios" />
            <div className="text-md-end">
              <p className="ic-eyebrow mb-0">Disponible</p>
              <p className="h4 mb-0 ic-numeric">{formatUsd(availableBalance)}</p>
            </div>
          </div>

          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (canSend) setConfirming(true);
            }}
          >
            <p className="form-label" id="bizum-to">
              1 · ¿A quién?
            </p>
            {selected ? (
              <div className="ic-recipient mb-4">
                <UserItem user={selected} as="div" />
                <button
                  type="button"
                  className="btn btn-sm btn-light ms-auto"
                  onClick={() => setSelected(null)}
                  aria-label={`Cambiar destinatario (${selected.username})`}
                >
                  <X aria-hidden="true" /> Cambiar
                </button>
              </div>
            ) : (
              <div className="ic-combo mb-4">
                <input
                  autoComplete="off"
                  id="searchUser"
                  className="form-control form-control-lg"
                  placeholder="Busca por usuario o nombre"
                  role="combobox"
                  aria-labelledby="bizum-to"
                  aria-expanded={listOpen}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    listOpen ? `${listId}-${suggestions[highlighted]?.id}` : undefined
                  }
                  value={userInput}
                  onChange={(event) => {
                    setUserInput(event.target.value);
                    setHighlighted(0);
                  }}
                  onKeyDown={onSearchKeyDown}
                />
                {listOpen ? (
                  <ul className="ic-combo__list" role="listbox" id={listId}>
                    {suggestions.map((candidate, index) => (
                      <UserItem
                        key={candidate.id}
                        id={`${listId}-${candidate.id}`}
                        user={candidate}
                        active={index === highlighted}
                        onClick={() => choose(candidate)}
                      />
                    ))}
                  </ul>
                ) : null}
                <p className="form-text mb-0 mt-2" aria-live="polite">
                  {typed.length > 0 && typed.length < MIN_QUERY
                    ? "Escribe al menos 2 letras."
                    : typed.length >= MIN_QUERY && !isFetching && suggestions.length === 0
                      ? "No hay nadie con ese nombre."
                      : " "}
                </p>
              </div>
            )}

            <label htmlFor="cantidad" className="form-label">
              2 · ¿Cuánto?
            </label>
            <div className="input-group input-group-lg">
              <input
                id="cantidad"
                type="text"
                inputMode="decimal"
                className={`form-control ic-numeric${overBalance ? " is-invalid" : ""}`}
                placeholder="0,00"
                value={amountInput}
                aria-invalid={overBalance ? "true" : undefined}
                aria-describedby="bizum-amount-help"
                onChange={(event) => handleAmountInput(event.target.value)}
              />
              <span className="input-group-text">USD</span>
            </div>
            <div className="d-flex flex-wrap gap-2 mt-2">
              {QUICK_AMOUNTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className="btn btn-sm btn-light"
                  onClick={() => handleAmountInput(value)}
                >
                  {value} $
                </button>
              ))}
            </div>
            <p id="bizum-amount-help" className={`form-text mt-2 ${overBalance ? "text-danger fw-semibold" : ""}`}>
              {overBalance ? "No tienes saldo suficiente." : "Hasta 2 decimales."}
            </p>

            <button
              type="submit"
              className="btn btn-lg w-100 ic-btn-bizum mt-2"
              disabled={!canSend || transfer.isPending}
            >
              <Send aria-hidden="true" />
              {canSend
                ? `Enviar ${formatUsd(amountInput)} a @${selected.username}`
                : "Enviar bizum"}
            </button>
          </form>
        </Panel>
      </div>

      <div className="col-lg-5">
        <Panel title="Últimos bizums">
          {history.isPending ? (
            <p className="text-secondary mb-0">Cargando…</p>
          ) : recent.length === 0 ? (
            <EmptyState icon="💸" title="Aún no has enviado ni recibido nada" />
          ) : (
            <ul className="ic-rows">
              {recent.map((item) => (
                <BizumItem
                  key={item.id}
                  transfer={item}
                  sender={item.sender ?? { id: item.senderId }}
                  recipient={item.recipient ?? { id: item.recipientId }}
                  outgoing={item.senderId === user?.id}
                />
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
