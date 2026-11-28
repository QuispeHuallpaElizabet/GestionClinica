
import { useState } from 'react';

import Modal from '../../components/common/Modal';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import { registrarPacienteAsistido } from '../../services/pacienteService';

const formularioInicial = {
    nombres: '',
    apellidos: '',
    dni: '',
    telefono: '',
    correo: '',
    fechaNacimiento: ''
};

function PacienteFormModal({ open, onClose, onRegistrado }) {
    const [datosPersonales, setDatosPersonales] = useState(formularioInicial);
    const [registrando, setRegistrando] = useState(false);
    const [error, setError] = useState('');

    function handleChange(event) {
        const { name, value } = event.target;

        setDatosPersonales(prev => ({
            ...prev,
            [name]: value
        }));
    }

    function handleClose() {
        if (registrando) return;

        setDatosPersonales(formularioInicial);
        setError('');
        onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');

        if (
            !datosPersonales.nombres.trim() ||
            !datosPersonales.apellidos.trim() ||
            !datosPersonales.dni.trim() ||
            !datosPersonales.telefono.trim() ||
            !datosPersonales.correo.trim() ||
            !datosPersonales.fechaNacimiento
        ) {
            setError('Completa todos los campos.');
            return;
        }

        if (!/^\d{8}$/.test(datosPersonales.dni)) {
            setError('El DNI debe tener exactamente 8 dígitos.');
            return;
        }

        setRegistrando(true);

        try {
            await registrarPacienteAsistido(datosPersonales);

            setDatosPersonales(formularioInicial);
            onRegistrado();
            onClose();

        } catch (error) {
            setError(error.message);
        } finally {
            setRegistrando(false);
        }
    }

    return (
        <Modal
            open={open}
            onClose={handleClose}
            title="Registrar paciente"
            size="large"
        >
            <form
                className="paciente-modal-form"
                onSubmit={handleSubmit}
            >

                <div className="paciente-modal-form__grid">
                    <TextField
                        id="nombres"
                        name="nombres"
                        label="Nombres"
                        value={datosPersonales.nombres}
                        onChange={handleChange}
                        placeholder="Nombres del paciente"
                        disabled={registrando}
                    />

                    <TextField
                        id="apellidos"
                        name="apellidos"
                        label="Apellidos"
                        value={datosPersonales.apellidos}
                        onChange={handleChange}
                        placeholder="Apellidos del paciente"
                        disabled={registrando}
                    />

                    <TextField
                        id="dni"
                        name="dni"
                        label="DNI"
                        value={datosPersonales.dni}
                        onChange={handleChange}
                        placeholder="8 dígitos"
                        disabled={registrando}
                    />

                    <TextField
                        id="telefono"
                        name="telefono"
                        label="Teléfono"
                        value={datosPersonales.telefono}
                        onChange={handleChange}
                        placeholder="Teléfono"
                        disabled={registrando}
                    />

                    <TextField
                        id="correo"
                        name="correo"
                        label="Correo electrónico"
                        type="email"
                        value={datosPersonales.correo}
                        onChange={handleChange}
                        placeholder="correo@ejemplo.com"
                        disabled={registrando}
                    />

                    <TextField
                        id="fechaNacimiento"
                        name="fechaNacimiento"
                        label="Fecha de nacimiento"
                        type="date"
                        value={datosPersonales.fechaNacimiento}
                        onChange={handleChange}
                        disabled={registrando}
                    />
                </div>

                {error && (
                    <p className="pacientes-error">
                        {error}
                    </p>
                )}

                <div className="paciente-modal-form__actions">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={handleClose}
                        disabled={registrando}
                    >
                        Cancelar
                    </Button>

                    <Button
                        type="submit"
                        disabled={registrando}
                    >
                        {registrando ? 'Registrando...' : 'Guardar paciente'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default PacienteFormModal;
