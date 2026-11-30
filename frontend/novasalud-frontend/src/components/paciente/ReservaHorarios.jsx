import Loading from '../common/Loading';
import EmptyState from '../common/EmptyState';
import { horaTexto } from '../../utils/fechas';

function ReservaHorarios({ horarios, cargando, seleccionado, onSeleccionar }) {
    if (cargando) {
        return <Loading message="Consultando horarios disponibles..." />;
    }

    if (!horarios.length) {
        return (
            <EmptyState
                title="Sin horarios disponibles"
                description="El médico no tiene horarios libres en esa fecha. Prueba con otro día."
            />
        );
    }

    return (
        <div className="paciente-slots">
            {horarios.map((horario) => {
                const activo = seleccionado?.horaInicio === horario.horaInicio;

                return (
                    <button
                        type="button"
                        key={horario.horaInicio}
                        className={`paciente-slot ${activo ? 'is-selected' : ''}`}
                        aria-pressed={activo}
                        title={`${horaTexto(horario.horaInicio)} - ${horaTexto(horario.horaFin)}`}
                        onClick={() => onSeleccionar(horario)}
                    >
                        {horaTexto(horario.horaInicio)}
                    </button>
                );
            })}
        </div>
    );
}

export default ReservaHorarios;