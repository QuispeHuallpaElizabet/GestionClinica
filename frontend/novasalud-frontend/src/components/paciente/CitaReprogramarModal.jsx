import { useEffect, useState } from 'react';

import Modal from '../common/Modal';
import Button from '../Button';
import TextField from '../TextField';
import ReservaHorarios from './ReservaHorarios';
import { obtenerDisponibilidad, reprogramarCita } from '../../services/citaService';
import { fechaLarga, hoyLima, horaTexto } from '../../utils/fechas';

// Se monta solo cuando hay una cita seleccionada (con key={cita.id}),
// por eso todo el estado se reinicia en cada apertura.
function CitaReprogramarModal({ cita, onClose, onReprogramada }) {
    const [minFecha] = useState(hoyLima);
    const [fecha, setFecha] = useState('');
    const [horarios, setHorarios] = useState([]);
    const [horario, setHorario] = useState(null);
    const [motivo, setMotivo] = useState('');
    const [cargando, setCargando] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    // Cada vez que cambia la fecha se consultan los horarios libres del mismo médico.
    useEffect(() => {
        if (!fecha || fecha < minFecha) return;

        let activo = true;
        setCargando(true);
        setError('');
        setHorario(null);

        obtenerDisponibilidad({
            fecha,
            sedeId: cita.sedeId,
            especialidadId: cita.especialidadId
        })
            .then((datos) => {
                if (!activo) return;
                const lista = Array.isArray(datos) ? datos : [];
                setHorarios(lista.filter((item) => item.medicoId === cita.medicoId));
            })
            .catch((e) => {
                if (!activo) return;
                setHorarios([]);
                setError(e.message || 'No se pudieron consultar los horarios.');
            })
            .finally(() => { if (activo) setCargando(false); });

        return () => { activo = false; };
    }, [fecha, minFecha, cita]);

    async function confirmar() {
        if (!fecha || !horario) {
            setError('Selecciona una nueva fecha y un horario disponible.');
            return;
        }

        if (!motivo.trim()) {
            setError('Ingresa el motivo de la consulta.');
            return;
        }

        setGuardando(true);
        setError('');

        try {
            await reprogramarCita(cita.id, {
                pacienteId: cita.pacienteId,
                medicoId: cita.medicoId,
                especialidadId: cita.especialidadId,
                sedeId: cita.sedeId,
                fechaCita: fecha,
                horaCita: horario.horaInicio,
                motivoCita: motivo.trim()
            });

            onReprogramada(fecha, horario.horaInicio);
        } catch (e) {
            setError(e.message || 'No se pudo reprogramar la cita.');
        } finally {
            setGuardando(false);
        }
    }

    return (
        <Modal open onClose={onClose} title="Reprogramar cita" size="large">
            <div className="paciente-reprogramar">
                {error && (
                    <div className="paciente-alert paciente-alert--error" role="alert">
                        {error}
                    </div>
                )}

                <section>
                    <h3>Cita actual</h3>
                    <dl className="paciente-detail">
                        <div><dt>Médico</dt><dd>Dr(a). {cita.medico}</dd></div>
                        <div><dt>Especialidad</dt><dd>{cita.especialidad}</dd></div>
                        <div><dt>Sede</dt><dd>{cita.sede}</dd></div>
                        <div><dt>Fecha y hora</dt><dd>{fechaLarga(cita.fechaCita)}, {horaTexto(cita.horaCita)}</dd></div>
                    </dl>
                </section>

                <section>
                    <h3>Nueva fecha</h3>
                    <div className="paciente-date">
                        <label htmlFor="nueva-fecha">
                            Selecciona el día
                            <input
                                id="nueva-fecha"
                                type="date"
                                value={fecha}
                                min={minFecha}
                                onChange={(event) => setFecha(event.target.value)}
                            />
                        </label>
                    </div>
                </section>

                {fecha && fecha >= minFecha && (
                    <section>
                        <h3>Horarios disponibles</h3>
                        <ReservaHorarios
                            horarios={horarios}
                            cargando={cargando}
                            seleccionado={horario}
                            onSeleccionar={setHorario}
                        />
                    </section>
                )}

                {horario && (
                    <TextField
                        id="motivo-reprogramacion"
                        label="Motivo de la consulta"
                        multiline
                        rows={2}
                        value={motivo}
                        onChange={(event) => setMotivo(event.target.value)}
                        placeholder="Describe brevemente el motivo de tu consulta"
                    />
                )}

                <div className="paciente-dialog__actions">
                    <Button variant="secondary" onClick={onClose} disabled={guardando}>
                        Cerrar
                    </Button>

                    <Button onClick={confirmar} disabled={guardando || !horario}>
                        {guardando ? 'Reprogramando...' : 'Confirmar reprogramación'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

export default CitaReprogramarModal;