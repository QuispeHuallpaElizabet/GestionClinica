import { useEffect } from 'react';

import Modal from '../common/Modal';
import SelectField from '../common/SelectField';
import TextField from '../TextField';
import Button from '../Button';
import DatosPersonalesCampos from './DatosPersonalesCampos';
import {
    useFormulario,
    validarDatosPersonales,
    extraerDatosPersonales
} from './useFormulario';
import { registrarMedico } from '../../services/medicoService';

import './AdminForm.css';

const inicial = {
    nombres: '',
    apellidos: '',
    dni: '',
    telefono: '',
    correo: '',
    fechaNacimiento: '',
    sedeId: '',
    especialidadId: '',
    numeroColegiatura: ''
};

function MedicoFormModal({ open, onClose, onGuardado, sedes = [], especialidades = [] }) {
    const form = useFormulario(inicial);
    const { valores, error, guardando } = form;

    useEffect(() => {
        if (open) form.reset(inicial);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const opcionesSedes = sedes
        .filter(sede => sede.estado === 'ACTIVO')
        .map(sede => ({ value: String(sede.idSede), label: sede.nombre }));

    const opcionesEspecialidades = especialidades
        .filter(especialidad => especialidad.estado === 'ACTIVO')
        .map(especialidad => ({
            value: String(especialidad.idEspecialidad),
            label: especialidad.nombre
        }));

    function handleClose() {
        if (!guardando) onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        const mensaje = validarDatosPersonales(valores);
        if (mensaje) return form.setError(mensaje);

        if (!valores.sedeId || !valores.especialidadId) {
            return form.setError('Selecciona la sede y la especialidad.');
        }

        const colegiatura = valores.numeroColegiatura.trim();
        if (colegiatura.length < 5 || colegiatura.length > 20) {
            return form.setError('La colegiatura debe tener entre 5 y 20 caracteres.');
        }

        const ok = await form.enviar(() => registrarMedico({
            datosPersonales: extraerDatosPersonales(valores),
            sedeId: Number(valores.sedeId),
            especialidadId: Number(valores.especialidadId),
            numeroColegiatura: colegiatura
        }));

        if (ok) onGuardado('Médico registrado. Se generó una contraseña temporal.');
    }

    return (
        <Modal open={open} onClose={handleClose} title="Registrar médico" size="large">
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-form__grid">
                    <p className="admin-form__section-title">Datos personales</p>

                    <DatosPersonalesCampos
                        prefijo="medico"
                        valores={valores}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <p className="admin-form__section-title">Datos profesionales</p>

                    <SelectField
                        id="medico-sede"
                        label="Sede *"
                        value={valores.sedeId}
                        options={opcionesSedes}
                        onChange={value => form.setCampo('sedeId', value)}
                        placeholder="Selecciona una sede"
                        disabled={guardando}
                    />

                    <SelectField
                        id="medico-especialidad"
                        label="Especialidad *"
                        value={valores.especialidadId}
                        options={opcionesEspecialidades}
                        onChange={value => form.setCampo('especialidadId', value)}
                        placeholder="Selecciona una especialidad"
                        disabled={guardando}
                    />

                    <div className="admin-form__full">
                        <TextField
                            id="medico-colegiatura"
                            name="numeroColegiatura"
                            label="N.° de colegiatura (CMP) *"
                            value={valores.numeroColegiatura}
                            onChange={form.handleChange}
                            placeholder="Ej. CMP12345"
                            disabled={guardando}
                        />
                    </div>
                </div>

                <p className="admin-form__note">
                    El sistema genera una contraseña temporal. El médico deberá cambiarla en su primer inicio de sesión.
                </p>

                {error && <p className="admin-form__error">{error}</p>}

                <div className="admin-form__actions">
                    <Button variant="secondary" onClick={handleClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={guardando}>
                        {guardando ? 'Registrando...' : 'Registrar médico'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default MedicoFormModal;
