import { useEffect } from 'react';

import Modal from '../common/Modal';
import TextField from '../TextField';
import Button from '../Button';
import { useFormulario } from './useFormulario';
import { crearSede, actualizarSede } from '../../services/sedeService';

import './AdminForm.css';

function valoresIniciales(sede) {
    return {
        nombre: sede?.nombre || '',
        direccion: sede?.direccion || '',
        telefono: sede?.telefono || ''
    };
}

function SedeFormModal({ open, sede, onClose, onGuardado }) {
    const form = useFormulario(valoresIniciales(sede));
    const { valores, error, guardando } = form;
    const editando = Boolean(sede);

    useEffect(() => {
        if (open) form.reset(valoresIniciales(sede));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, sede]);

    function handleClose() {
        if (!guardando) onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const datos = {
            nombre: valores.nombre.trim(),
            direccion: valores.direccion.trim(),
            telefono: valores.telefono.trim()
        };

        if (datos.nombre.length < 2) {
            return form.setError('El nombre debe tener al menos 2 caracteres.');
        }

        if (datos.direccion.length < 5) {
            return form.setError('La dirección debe tener al menos 5 caracteres.');
        }

        if (!/^\d{7,9}$/.test(datos.telefono)) {
            return form.setError('El teléfono debe tener entre 7 y 9 dígitos.');
        }

        const ok = await form.enviar(() =>
            editando ? actualizarSede(sede.idSede, datos) : crearSede(datos)
        );

        if (ok) {
            onGuardado(editando ? 'Sede actualizada correctamente.' : 'Sede registrada correctamente.');
        }
    }

    return (
        <Modal
            open={open}
            onClose={handleClose}
            title={editando ? 'Editar sede' : 'Registrar sede'}
        >
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-form__grid">
                    <div className="admin-form__full">
                        <TextField
                            id="sede-nombre"
                            name="nombre"
                            label="Nombre *"
                            value={valores.nombre}
                            onChange={form.handleChange}
                            placeholder="Ej. Sede Miraflores"
                            disabled={guardando}
                        />
                    </div>

                    <div className="admin-form__full">
                        <TextField
                            id="sede-direccion"
                            name="direccion"
                            label="Dirección *"
                            value={valores.direccion}
                            onChange={form.handleChange}
                            placeholder="Av. Ejemplo 123, Lima"
                            disabled={guardando}
                        />
                    </div>

                    <div className="admin-form__full">
                        <TextField
                            id="sede-telefono"
                            name="telefono"
                            label="Teléfono *"
                            value={valores.telefono}
                            onChange={form.handleChange}
                            placeholder="Entre 7 y 9 dígitos"
                            disabled={guardando}
                        />
                    </div>
                </div>

                {error && <p className="admin-form__error">{error}</p>}

                <div className="admin-form__actions">
                    <Button variant="secondary" onClick={handleClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={guardando}>
                        {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Registrar sede'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default SedeFormModal;
