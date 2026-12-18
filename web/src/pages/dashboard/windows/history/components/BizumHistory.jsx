import BizumItem from "./BizumItem";

export default function BizumHistory({ transfers, showItems, currentUserId }) {
  return (
    <ul className="ic-rows">
      {transfers.slice(0, showItems).map((transfer) => (
        <BizumItem
          key={transfer.id}
          transfer={transfer}
          sender={transfer.sender ?? { id: transfer.senderId }}
          recipient={transfer.recipient ?? { id: transfer.recipientId }}
          outgoing={transfer.senderId === currentUserId}
        />
      ))}
    </ul>
  );
}
