import EmptyState from '../common/EmptyState';

function ReservaPasoEspecialidad({ especialidades, seleccionada, onSeleccionar }) {
    if (!especialidades.length) {
        return (
            <EmptyState
                title="Sin especialidades"
                description="No hay especialidades activas disponibles por el momento."
            />
        );
    }

    return (
        <div className="paciente-options">
            {especialidades.map((especialidad) => {
                const activa = seleccionada?.idEspecialidad === especialidad.idEspecialidad;

                return (
                    <button
                        type="button"
                        key={especialidad.idEspecialidad}
                        className={`paciente-option ${activa ? 'is-selected' : ''}`}
                        aria-pressed={activa}
                        onClick={() => onSeleccionar(especialidad)}
                    >
                        <strong>{especialidad.nombre}</strong>
                        <span>Duración de la cita: {especialidad.duracionCitaMin} min</span>
                    </button>
                );
            })}
        </div>
    );
}

export default ReservaPasoEspecialidad;