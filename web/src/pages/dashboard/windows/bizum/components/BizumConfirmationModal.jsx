import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";

import { formatUsd } from "../../../../../lib/format";
import UserItem from "./UserItem";

/** Confirmacion de una transferencia: a quien y cuanto, antes de enviar. */
export default function BizumConfirmationModal({ show, onHide, recipient, amount, onConfirm }) {
  return (
    <Modal show={show} onHide={onHide} centered aria-labelledby="bizum-confirmation-modal-title">
      <Modal.Header closeButton>
        <Modal.Title as="h2" id="bizum-confirmation-modal-title" className="fs-5">
          Confirmar bizum
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="ic-eyebrow">Vas a enviar</p>
        <p className="display-6 fw-semibold ic-numeric mb-3">{formatUsd(amount)}</p>
        <p className="ic-eyebrow">A</p>
        {recipient ? <UserItem user={recipient} as="div" /> : null}
        <p className="text-secondary small mt-3 mb-0">
          Las transferencias no se pueden deshacer.
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="light" onClick={onHide}>
          Cancelar
        </Button>
        <Button className="ic-btn-bizum" onClick={onConfirm} autoFocus>
          Enviar
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
