// Mensaje de éxito, error o información en las vistas del administrador.
function AdminAlert({ tipo = 'success', children, onClose }) {
    if (!children) return null;

    return (
        <div
            className={`admin-alert admin-alert--${tipo}`}
            role={tipo === 'error' ? 'alert' : 'status'}
        >
            <span>{children}</span>

            {onClose && (
                <button
                    type="button"
                    className="admin-alert__close"
                    onClick={onClose}
                    aria-label="Cerrar mensaje"
                >
                    ×
                </button>
            )}
        </div>
    );
}

export default AdminAlert;
