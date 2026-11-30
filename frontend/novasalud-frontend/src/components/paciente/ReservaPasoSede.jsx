import EmptyState from '../common/EmptyState';

function ReservaPasoSede({ sedes, seleccionada, onSeleccionar }) {
    if (!sedes.length) {
        return (
            <EmptyState
                title="Sin sedes disponibles"
                description="Ninguna sede activa tiene médicos disponibles para esta especialidad."
            />
        );
    }

    return (
        <div className="paciente-options">
            {sedes.map((sede) => {
                const activa = seleccionada?.idSede === sede.idSede;

                return (
                    <button
                        type="button"
                        key={sede.idSede}
                        className={`paciente-option ${activa ? 'is-selected' : ''}`}
                        aria-pressed={activa}
                        onClick={() => onSeleccionar(sede)}
                    >
                        <strong>{sede.nombre}</strong>
                        <span>{sede.direccion}</span>
                        {sede.telefono && <span>Tel. {sede.telefono}</span>}
                    </button>
                );
            })}
        </div>
    );
}

export default ReservaPasoSede;