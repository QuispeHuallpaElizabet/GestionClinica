import { useState } from 'react';

import Modal from '../common/Modal';
import Button from '../Button';
import TextField from '../TextField';
import { fechaLarga, horaTexto } from '../../utils/fechas';

// Se monta solo cuando hay una cita seleccionada (con key={cita.id}),
// por eso el motivo se reinicia en cada apertura.
function CitaCancelarDialog({ cita, onConfirm, onCancel, loading = false }) {
    const [motivo, setMotivo] = useState('');

    return (
        <Modal open onClose={onCancel} title="Cancelar cita" size="small">
            <div className="paciente-dialog">
                <p>
                    ¿Seguro que deseas cancelar tu cita de <strong>{cita.especialidad}</strong> con{' '}
                    <strong>Dr(a). {cita.medico}</strong> el {fechaLarga(cita.fechaCita)} a las{' '}
                    {horaTexto(cita.horaCita)}?
                </p>

                <TextField
                    id="motivo-cancelacion"
                    label="Motivo (opcional)"
                    multiline
                    rows={2}
                    value={motivo}
                    onChange={(event) => setMotivo(event.target.value)}
                    placeholder="Cuéntanos por qué cancelas tu cita"
                />

                <div className="paciente-dialog__actions">
                    <Button variant="secondary" onClick={onCancel} disabled={loading}>
                        Conservar cita
                    </Button>

                    <Button onClick={() => onConfirm(motivo.trim())} disabled={loading}>
                        {loading ? 'Cancelando...' : 'Sí, cancelar cita'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

export default CitaCancelarDialog;