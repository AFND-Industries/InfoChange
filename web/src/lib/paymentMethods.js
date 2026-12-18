import { Bank, CreditCard2Front, Paypal } from "./icons";

/** Medios de pago que distingue el servidor. Solo guarda una referencia enmascarada. */
export const PAYMENT_METHODS = {
  CARD: { label: "Tarjeta", Icon: CreditCard2Front },
  PAYPAL: { label: "PayPal", Icon: Paypal },
  IBAN: { label: "Transferencia", Icon: Bank },
};
