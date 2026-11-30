import EmptyState from '../common/EmptyState';

function ReservaPasoMedico({ medicos, seleccionado, onSeleccionar }) {
    if (!medicos.length) {
        return (
            <EmptyState
                title="Sin médicos disponibles"
                description="No hay médicos activos en esta sede para la especialidad elegida."
            />
        );
    }

    return (
        <div className="paciente-options">
            {medicos.map((medico) => {
                const activo = seleccionado?.idMedico === medico.idMedico;

                return (
                    <button
                        type="button"
                        key={medico.idMedico}
                        className={`paciente-option paciente-option--medico ${activo ? 'is-selected' : ''}`}
                        aria-pressed={activo}
                        onClick={() => onSeleccionar(medico)}
                    >
                        <span className="paciente-avatar" aria-hidden="true">
                            {medico.nombres?.charAt(0)}{medico.apellidos?.charAt(0)}
                        </span>
                        <strong>Dr(a). {medico.nombres} {medico.apellidos}</strong>
                    </button>
                );
            })}
        </div>
    );
}

export default ReservaPasoMedico;