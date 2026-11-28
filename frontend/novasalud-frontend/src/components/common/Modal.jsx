
import { useEffect } from 'react';
import './Modal.css';

function Modal({
    open,
    onClose,
    title,
    children,
    size = 'medium'
}) {
    useEffect(() => {
        if (!open) return;

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                onClose();
            }
        }

        const overflowAnterior = document.body.style.overflow;

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = overflowAnterior;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <section
                className={`modal modal--${size}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
            >
                <header className="modal__header">
                    <h2 id="modal-title" className="modal__title">
                        {title}
                    </h2>

                    <button
                        type="button"
                        className="modal__close"
                        onClick={onClose}
                        aria-label="Cerrar ventana"
                    >
                        ×
                    </button>
                </header>

                <div className="modal__body">
                    {children}
                </div>
            </section>
        </div>
    );
}

export default Modal;
