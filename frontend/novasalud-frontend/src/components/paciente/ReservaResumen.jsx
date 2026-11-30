import Button from '../Button';
import TextField from '../TextField';
import { fechaLarga } from '../../utils/fechas';

function ReservaResumen({ resumen, motivo, onMotivoChange, onConfirmar, confirmando }) {
    const datos = [
        ['Especialidad', resumen.especialidad],
        ['Sede', resumen.sede],
        ['Médico', resumen.medico],
        ['Fecha', fechaLarga(resumen.fecha)],
        ['Hora', resumen.hora]
    ];

    return (
        <div>
            <dl className="paciente-detail">
                {datos.map(([etiqueta, valor]) => (
                    <div key={etiqueta}>
                        <dt>{etiqueta}</dt>
                        <dd>{valor}</dd>
                    </div>
                ))}
            </dl>

            <div className="paciente-motivo">
                <TextField
                    id="motivo-cita"
                    label="Motivo de la consulta"
                    multiline
                    rows={3}
                    value={motivo}
                    onChange={(event) => onMotivoChange(event.target.value)}
                    placeholder="Describe brevemente el motivo de tu consulta"
                />
            </div>

            <Button
                className="paciente-confirmar"
                onClick={onConfirmar}
                disabled={confirmando || !motivo.trim()}
            >
                {confirmando ? 'Confirmando...' : 'Confirmar reserva'}
            </Button>
        </div>
    );
}

export default ReservaResumen;