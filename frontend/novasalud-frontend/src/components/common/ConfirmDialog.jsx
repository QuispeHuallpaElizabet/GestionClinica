
import Modal from './Modal';
import Button from '../Button';
import './ConfirmDialog.css';

function ConfirmDialog({
    open,
    title = 'Confirmar acción',
    message,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    onConfirm,
    onCancel,
    loading = false
}) {
    return (
        <Modal
            open={open}
            onClose={onCancel}
            title={title}
            size="small"
        >
            <div className="confirm-dialog">
                <p className="confirm-dialog__message">
                    {message}
                </p>

                <div className="confirm-dialog__actions">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        {cancelText}
                    </Button>

                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? 'Procesando...' : confirmText}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

export default ConfirmDialog;
