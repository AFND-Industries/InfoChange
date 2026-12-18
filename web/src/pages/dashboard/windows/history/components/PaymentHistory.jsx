import PaymentItem from "./PaymentItem";

export default function PaymentHistory({ payments, showItems }) {
  return (
    <ul className="ic-rows">
      {payments.slice(0, showItems).map((payment) => (
        <PaymentItem key={payment.id} payment={payment} />
      ))}
    </ul>
  );
}
