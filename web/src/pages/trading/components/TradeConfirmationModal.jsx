import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";

/** Confirmacion previa a una operacion (solo en modo novato). */
function TradeConfirmationModal({ show, side, title, body, onConfirm, onHide }) {
  return (
    <Modal show={show} onHide={onHide} centered aria-labelledby="trade-confirmation-modal-title">
      <Modal.Header closeButton>
        <Modal.Title as="h2" id="trade-confirmation-modal-title" className="fs-5">
          {title}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="mb-2">{body}</p>
        <p className="text-secondary small mb-0">
          El precio final es el del mercado en el momento de ejecutar.
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="light" onClick={onHide}>
          Cancelar
        </Button>
        <Button variant={side === "SELL" ? "danger" : "success"} onClick={onConfirm} autoFocus>
          Confirmar
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default TradeConfirmationModal;
