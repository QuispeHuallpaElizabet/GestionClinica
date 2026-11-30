import { useEffect } from 'react';

import Modal from '../common/Modal';
import SelectField from '../common/SelectField';
import Button from '../Button';
import DatosPersonalesCampos from './DatosPersonalesCampos';
import {
    useFormulario,
    validarDatosPersonales,
    extraerDatosPersonales
} from './useFormulario';
import { registrarRecepcionista } from '../../services/recepcionistaService';

import './AdminForm.css';

const inicial = {
    nombres: '',
    apellidos: '',
    dni: '',
    telefono: '',
    correo: '',
    fechaNacimiento: '',
    sedeId: ''
};

function RecepcionistaFormModal({ open, onClose, onGuardado, sedes = [] }) {
    const form = useFormulario(inicial);
    const { valores, error, guardando } = form;

    useEffect(() => {
        if (open) form.reset(inicial);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const opcionesSedes = sedes
        .filter(sede => sede.estado === 'ACTIVO')
        .map(sede => ({ value: String(sede.idSede), label: sede.nombre }));

    function handleClose() {
        if (!guardando) onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const mensaje = validarDatosPersonales(valores);
        if (mensaje) return form.setError(mensaje);

        if (!valores.sedeId) {
            return form.setError('Selecciona la sede del recepcionista.');
        }

        const ok = await form.enviar(() => registrarRecepcionista({
            datosPersonales: extraerDatosPersonales(valores),
            sedeId: valores.sedeId
        }));

        if (ok) onGuardado('Recepcionista registrado. Se generó una contraseña temporal.');
    }

    return (
        <Modal open={open} onClose={handleClose} title="Registrar recepcionista" size="large">
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-form__grid">
                    <p className="admin-form__section-title">Datos personales</p>

                    <DatosPersonalesCampos
                        prefijo="recepcionista"
                        valores={valores}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <p className="admin-form__section-title">Asignación</p>

                    <div className="admin-form__full">
                        <SelectField
                            id="recepcionista-sede"
                            label="Sede *"
                            value={valores.sedeId}
                            options={opcionesSedes}
                            onChange={value => form.setCampo('sedeId', value)}
                            placeholder="Selecciona una sede"
                            disabled={guardando}
                        />
                    </div>
                </div>

                <p className="admin-form__note">
                    El recepcionista gestionará pacientes y citas solo de la sede asignada. Se genera una contraseña temporal.
                </p>

                {error && <p className="admin-form__error">{error}</p>}

                <div className="admin-form__actions">
                    <Button variant="secondary" onClick={handleClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={guardando}>
                        {guardando ? 'Registrando...' : 'Registrar recepcionista'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default RecepcionistaFormModal;
