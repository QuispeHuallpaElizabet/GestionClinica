import './StatusBadge.css';

const etiquetas = {
    ACTIVO: 'Activo',
    INACTIVO: 'Inactivo',
    CONFIRMADA: 'Confirmada',
    ATENDIDA: 'Atendida',
    CANCELADA: 'Cancelada',
    NO_ASISTIO: 'No asistió',
    PENDIENTE: 'Pendiente'
};

function StatusBadge({ status }) {
    const etiqueta = etiquetas[status] || status;

    return (
        <span className={`status-badge status-badge--${status?.toLowerCase()}`}>
            {etiqueta}
        </span>
    );
}

export default StatusBadge;