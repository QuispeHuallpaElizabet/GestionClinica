import { useEffect } from 'react';

import Modal from '../common/Modal';
import SelectField from '../common/SelectField';
import TextField from '../TextField';
import Button from '../Button';
import { useFormulario, aMinutos, formatearHora, DIAS_SEMANA } from './useFormulario';
import { crearHorario, actualizarHorario } from '../../services/horarioService';

import './AdminForm.css';


function valoresIniciales(horario) {
    return {
        medicoId: horario?.medicoId ? String(horario.medicoId) : '',
        diaSemana: horario?.diaSemana ? String(horario.diaSemana) : '',
        horaInicio: horario ? formatearHora(horario.horaInicio) : '08:00',
        horaFin: horario ? formatearHora(horario.horaFin) : '12:00'
    };
}

function HorarioFormModal({ open, horario, medicos = [], horarios = [], onClose, onGuardado }) {
    const form = useFormulario(valoresIniciales(horario));
    const { valores, error, guardando } = form;
    const editando = Boolean(horario);

    useEffect(() => {
        if (open) form.reset(valoresIniciales(horario));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, horario]);

    const opcionesMedicos = medicos
        .filter(m => m.estado === 'ACTIVO' || String(m.idMedico) === valores.medicoId)
        .map(m => ({
            value: String(m.idMedico),
            label: `${m.nombres} ${m.apellidos} · ${m.especialidad}`
        }));

    const medicoSeleccionado = medicos.find(m => String(m.idMedico) === valores.medicoId);

    // Bloques activos del mismo médico y día, para mostrarlos y validar superposición.
    const bloquesDelDia = horarios.filter(h =>
        h.estado === 'ACTIVO'
        && String(h.medicoId) === valores.medicoId
        && String(h.diaSemana) === valores.diaSemana
        && h.idHorario !== horario?.idHorario
    );

    function handleClose() {
        if (!guardando) onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!valores.medicoId || !valores.diaSemana || !valores.horaInicio || !valores.horaFin) {
            return form.setError('Completa médico, día, hora de inicio y hora de fin.');
        }

        const inicio = aMinutos(valores.horaInicio);
        const fin = aMinutos(valores.horaFin);

        if (inicio % 15 !== 0 || fin % 15 !== 0) {
            return form.setError('Las horas deben respetar intervalos de 15 minutos (00, 15, 30, 45).');
        }

        if (inicio >= fin) {
            return form.setError('La hora de inicio debe ser anterior a la hora de fin.');
        }

        const superpuesto = bloquesDelDia.find(h =>
            inicio < aMinutos(h.horaFin) && aMinutos(h.horaInicio) < fin
        );

        if (superpuesto) {
            return form.setError(
                `Se superpone con el bloque ${formatearHora(superpuesto.horaInicio)} – ${formatearHora(superpuesto.horaFin)}.`
            );
        }

        const datos = {
            medicoId: Number(valores.medicoId),
            diaSemana: Number(valores.diaSemana),
            horaInicio: `${valores.horaInicio}:00`,
            horaFin: `${valores.horaFin}:00`
        };

        const ok = await form.enviar(() =>
            editando ? actualizarHorario(horario.idHorario, datos) : crearHorario(datos)
        );

        if (ok) {
            onGuardado(editando ? 'Horario actualizado correctamente.' : 'Horario asignado correctamente.');
        }
    }

    return (
        <Modal
            open={open}
            onClose={handleClose}
            title={editando ? 'Editar horario' : 'Asignar horario'}
        >
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-form__grid">
                    <div className="admin-form__full">
                        <SelectField
                            id="horario-medico"
                            label="Médico *"
                            value={valores.medicoId}
                            options={opcionesMedicos}
                            onChange={value => form.setCampo('medicoId', value)}
                            placeholder="Selecciona un médico"
                            disabled={guardando || editando}
                        />
                    </div>

                    <div className="admin-form__full">
                        <SelectField
                            id="horario-dia"
                            label="Día *"
                            value={valores.diaSemana}
                            options={DIAS_SEMANA}
                            onChange={value => form.setCampo('diaSemana', value)}
                            placeholder="Selecciona un día"
                            disabled={guardando}
                        />
                    </div>

                    <TextField
                        id="horario-inicio"
                        name="horaInicio"
                        type="time"
                        label="Hora de inicio *"
                        value={valores.horaInicio}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <TextField
                        id="horario-fin"
                        name="horaFin"
                        type="time"
                        label="Hora de fin *"
                        value={valores.horaFin}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />
                </div>

                {medicoSeleccionado && (
                    <p className="admin-form__note">
                        Sede: <strong>{medicoSeleccionado.sede}</strong> · Especialidad: <strong>{medicoSeleccionado.especialidad}</strong>
                        {bloquesDelDia.length > 0 && (
                            <>
                                <br />
                                Bloques ya asignados este día:{' '}
                                {bloquesDelDia
                                    .map(h => `${formatearHora(h.horaInicio)} – ${formatearHora(h.horaFin)}`)
                                    .join(', ')}
                            </>
                        )}
                    </p>
                )}

                {editando && (
                    <p className="admin-form__note">
                        No se permite modificar horarios que afecten citas futuras sin resolverlas primero.
                    </p>
                )}

                {error && <p className="admin-form__error">{error}</p>}

                <div className="admin-form__actions">
                    <Button variant="secondary" onClick={handleClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={guardando}>
                        {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Asignar horario'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default HorarioFormModal;
