import Button from '../Button';

function ReservaPasoFecha({ fecha, minFecha, onChange, onConsultar, consultando }) {
    const fechaInvalida = !fecha || fecha < minFecha;

    return (
        <div className="paciente-date">
            <label htmlFor="fecha-cita">
                Fecha de la cita
                <input
                    id="fecha-cita"
                    type="date"
                    value={fecha}
                    min={minFecha}
                    onChange={(event) => onChange(event.target.value)}
                />
            </label>

            <Button onClick={onConsultar} disabled={fechaInvalida || consultando}>
                {consultando ? 'Consultando...' : 'Consultar horarios'}
            </Button>
        </div>
    );
}

export default ReservaPasoFecha;