import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";

/** Aviso de un solo boton: se muestra y se cierra, sin decisiones que tomar. */
function JustCloseModal({ show, title, body, onHide }) {
    return (
        <Modal show={show} onHide={onHide} centered aria-labelledby="just-close-modal-title">
            <Modal.Header closeButton>
                <Modal.Title as="h2" id="just-close-modal-title" className="fs-5">
                    {title}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>{body}</Modal.Body>
            <Modal.Footer>
                <Button variant="dark" onClick={onHide}>Entendido</Button>
            </Modal.Footer>
        </Modal>
    );
}

export default JustCloseModal;
