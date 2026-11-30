import { useEffect } from 'react';

import Modal from '../common/Modal';
import TextField from '../TextField';
import Button from '../Button';
import { useFormulario } from './useFormulario';
import {
    crearEspecialidad,
    actualizarEspecialidad
} from '../../services/especialidadService';

import './AdminForm.css';

function valoresIniciales(especialidad) {
    return {
        nombre: especialidad?.nombre || '',
        descripcion: especialidad?.descripcion || '',
        duracionCitaMin: especialidad?.duracionCitaMin ? String(especialidad.duracionCitaMin) : '30'
    };
}

function EspecialidadFormModal({ open, especialidad, onClose, onGuardado }) {
    const form = useFormulario(valoresIniciales(especialidad));
    const { valores, error, guardando } = form;
    const editando = Boolean(especialidad);

    useEffect(() => {
        if (open) form.reset(valoresIniciales(especialidad));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, especialidad]);

    function handleClose() {
        if (!guardando) onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const nombre = valores.nombre.trim();
        const duracion = Number(valores.duracionCitaMin);

        if (nombre.length < 3 || nombre.length > 100) {
            return form.setError('El nombre debe tener entre 3 y 100 caracteres.');
        }

        if (!Number.isInteger(duracion) || duracion < 15 || duracion > 240 || duracion % 15 !== 0) {
            return form.setError('La duración debe ser múltiplo de 15, entre 15 y 240 minutos.');
        }

        const datos = {
            nombre,
            descripcion: valores.descripcion.trim(),
            duracionCitaMin: duracion
        };

        const ok = await form.enviar(() =>
            editando
                ? actualizarEspecialidad(especialidad.idEspecialidad, datos)
                : crearEspecialidad(datos)
        );

        if (ok) {
            onGuardado(
                editando
                    ? 'Especialidad actualizada correctamente.'
                    : 'Especialidad registrada correctamente.'
            );
        }
    }

    const duracionCambiada = editando
        && Number(valores.duracionCitaMin) !== especialidad.duracionCitaMin;

    return (
        <Modal
            open={open}
            onClose={handleClose}
            title={editando ? 'Editar especialidad' : 'Registrar especialidad'}
        >
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-form__grid">
                    <div className="admin-form__full">
                        <TextField
                            id="especialidad-nombre"
                            name="nombre"
                            label="Nombre *"
                            value={valores.nombre}
                            onChange={form.handleChange}
                            placeholder="Ej. Cardiología"
                            disabled={guardando}
                        />
                    </div>

                    <div className="admin-form__full">
                        <TextField
                            id="especialidad-descripcion"
                            name="descripcion"
                            label="Descripción"
                            value={valores.descripcion}
                            onChange={form.handleChange}
                            placeholder="Breve descripción de la especialidad"
                            multiline
                            disabled={guardando}
                        />
                    </div>

                    <div className="admin-form__full">
                        <TextField
                            id="especialidad-duracion"
                            name="duracionCitaMin"
                            type="number"
                            label="Duración de la cita (min) *"
                            value={valores.duracionCitaMin}
                            onChange={form.handleChange}
                            placeholder="Múltiplo de 15"
                            disabled={guardando}
                        />
                    </div>
                </div>

                {duracionCambiada && (
                    <p className="admin-form__note">
                        Cambiar la duración no se permite si existen citas futuras afectadas. Resuelve primero esos conflictos.
                    </p>
                )}

                {error && <p className="admin-form__error">{error}</p>}

                <div className="admin-form__actions">
                    <Button variant="secondary" onClick={handleClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={guardando}>
                        {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Registrar especialidad'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default EspecialidadFormModal;
