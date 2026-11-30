import { useEffect } from 'react';

import Modal from '../common/Modal';
import SelectField from '../common/SelectField';
import TextField from '../TextField';
import Button from '../Button';
import { useFormulario } from './useFormulario';
import { actualizarUsuario } from '../../services/usuarioService';
import { actualizarMedico } from '../../services/medicoService';

import './AdminForm.css';

function valoresIniciales(usuario) {
    return {
        nombres: usuario?.nombres || '',
        apellidos: usuario?.apellidos || '',
        dni: usuario?.dni || '',
        telefono: usuario?.telefono || '',
        correo: usuario?.correo || '',
        fechaNacimiento: usuario?.fechaNacimiento || '',
        sedeId: usuario?.medico?.sedeId ? String(usuario.medico.sedeId) : '',
        especialidadId: usuario?.medico?.especialidadId ? String(usuario.medico.especialidadId) : '',
        numeroColegiatura: usuario?.medico?.numeroColegiatura || ''
    };
}

function cambiaronDatosPersonales(original, valores) {
    return ['nombres', 'apellidos', 'telefono', 'correo', 'fechaNacimiento']
        .some(campo => (original[campo] || '') !== (valores[campo] || ''));
}

function UsuarioEditarModal({ open, usuario, onClose, onGuardado, sedes = [], especialidades = [] }) {
    const form = useFormulario(valoresIniciales(usuario));
    const { valores, error, guardando } = form;
    const esMedico = Boolean(usuario?.medico);

    useEffect(() => {
        if (open) form.reset(valoresIniciales(usuario));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, usuario]);

    const opcionesSedes = sedes
        .filter(sede => sede.estado === 'ACTIVO' || String(sede.idSede) === valores.sedeId)
        .map(sede => ({ value: String(sede.idSede), label: sede.nombre }));

    const opcionesEspecialidades = especialidades
        .filter(e => e.estado === 'ACTIVO' || String(e.idEspecialidad) === valores.especialidadId)
        .map(e => ({ value: String(e.idEspecialidad), label: e.nombre }));

    function handleClose() {
        if (!guardando) onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (
            !valores.nombres.trim() || !valores.apellidos.trim() || !valores.correo.trim()
            || !valores.telefono.trim() || !valores.fechaNacimiento
        ) {
            return form.setError('Completa todos los campos obligatorios.');
        }

        if (!/^\d{9}$/.test(valores.telefono.trim())) {
            return form.setError('El teléfono debe tener exactamente 9 dígitos.');
        }

        if (!/^\S+@\S+\.\S+$/.test(valores.correo)) {
            return form.setError('El correo no tiene un formato válido.');
        }

        if (esMedico) {
            if (!valores.sedeId || !valores.especialidadId) {
                return form.setError('Selecciona la sede y la especialidad del médico.');
            }

            const colegiatura = valores.numeroColegiatura.trim();
            if (colegiatura.length < 5 || colegiatura.length > 20) {
                return form.setError('La colegiatura debe tener entre 5 y 20 caracteres.');
            }
        }

        const original = valoresIniciales(usuario);

        const ok = await form.enviar(async () => {
            if (esMedico) {
                await actualizarMedico(usuario.medico.idMedico, {
                    sedeId: Number(valores.sedeId),
                    especialidadId: Number(valores.especialidadId),
                    numeroColegiatura: valores.numeroColegiatura.trim()
                });
            }

            if (cambiaronDatosPersonales(original, valores)) {
                if (!usuario.idUsuario) {
                    throw new Error('Este usuario no tiene una cuenta editable.');
                }

                await actualizarUsuario(usuario.idUsuario, {
                    nombres: valores.nombres.trim(),
                    apellidos: valores.apellidos.trim(),
                    telefono: valores.telefono.trim(),
                    correo: valores.correo.trim(),
                    fechaNacimiento: valores.fechaNacimiento
                });
            }
        });

        if (ok) onGuardado('Usuario actualizado correctamente.');
    }

    return (
        <Modal open={open} onClose={handleClose} title="Editar usuario" size="large">
            <form className="admin-form" onSubmit={handleSubmit} noValidate>
                <div className="admin-form__grid">
                    <p className="admin-form__section-title">Datos personales</p>

                    <TextField
                        id="editar-nombres"
                        name="nombres"
                        label="Nombres *"
                        value={valores.nombres}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <TextField
                        id="editar-apellidos"
                        name="apellidos"
                        label="Apellidos *"
                        value={valores.apellidos}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <TextField
                        id="editar-dni"
                        name="dni"
                        label="DNI (no editable)"
                        value={valores.dni}
                        onChange={() => {}}
                        disabled
                    />

                    <TextField
                        id="editar-telefono"
                        name="telefono"
                        label="Teléfono *"
                        value={valores.telefono}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <TextField
                        id="editar-correo"
                        name="correo"
                        type="email"
                        label="Correo *"
                        value={valores.correo}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    <TextField
                        id="editar-fechaNacimiento"
                        name="fechaNacimiento"
                        type="date"
                        label="Fecha de nacimiento *"
                        value={valores.fechaNacimiento}
                        onChange={form.handleChange}
                        disabled={guardando}
                    />

                    {esMedico && (
                        <>
                            <p className="admin-form__section-title">Datos profesionales</p>

                            <SelectField
                                id="editar-sede"
                                label="Sede *"
                                value={valores.sedeId}
                                options={opcionesSedes}
                                onChange={value => form.setCampo('sedeId', value)}
                                disabled={guardando}
                            />

                            <SelectField
                                id="editar-especialidad"
                                label="Especialidad *"
                                value={valores.especialidadId}
                                options={opcionesEspecialidades}
                                onChange={value => form.setCampo('especialidadId', value)}
                                disabled={guardando}
                            />

                            <div className="admin-form__full">
                                <TextField
                                    id="editar-colegiatura"
                                    name="numeroColegiatura"
                                    label="N.° de colegiatura *"
                                    value={valores.numeroColegiatura}
                                    onChange={form.handleChange}
                                    disabled={guardando}
                                />
                            </div>
                        </>
                    )}
                </div>

                <p className="admin-form__note">
                    El rol del usuario no se puede cambiar: cada cuenta tiene un único rol principal.
                </p>

                {error && <p className="admin-form__error">{error}</p>}

                <div className="admin-form__actions">
                    <Button variant="secondary" onClick={handleClose} disabled={guardando}>
                        Cancelar
                    </Button>
                    <Button type="submit" disabled={guardando}>
                        {guardando ? 'Guardando...' : 'Guardar cambios'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default UsuarioEditarModal;
