
import { useEffect, useState } from 'react';

import Modal from '../../components/common/Modal';
import Button from '../../components/Button';
import TextField from '../../components/TextField';
import SelectField from '../../components/common/SelectField';

import {
    listarSedes,
    listarEspecialidades,
    buscarPacientesParaCita,
    obtenerDisponibilidad,
    crearCita,
    reprogramarCita
} from '../../services/citaService';

import './CitaFormModal.css';

function CitaFormModal({
    open,
    onClose,
    onGuardado,
    citaEditar = null
}) {
    const esEdicion = Boolean(citaEditar);

    const [sedes, setSedes] = useState([]);
    const [especialidades, setEspecialidades] = useState([]);
    const [disponibilidad, setDisponibilidad] = useState([]);

    const [busquedaPaciente, setBusquedaPaciente] = useState('');
    const [resultadosPacientes, setResultadosPacientes] = useState([]);
    const [paciente, setPaciente] = useState(null);

    const [sedeId, setSedeId] = useState('');
    const [especialidadId, setEspecialidadId] = useState('');
    const [fechaCita, setFechaCita] = useState('');
    const [horaCita, setHoraCita] = useState('');
    const [motivoCita, setMotivoCita] = useState('');

    const [buscandoPaciente, setBuscandoPaciente] = useState(false);
    const [cargandoDisponibilidad, setCargandoDisponibilidad] = useState(false);
    const [guardando, setGuardando] = useState(false);

    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;

        async function cargarDatos() {
            try {
                const [sedesData, especialidadesData] = await Promise.all([
                    listarSedes(),
                    listarEspecialidades()
                ]);

                setSedes(sedesData.filter(s => s.estado === 'ACTIVO'));
                setEspecialidades(
                    especialidadesData.filter(e => e.estado === 'ACTIVO')
                );
            } catch (err) {
                setError(err.message);
            }
        }

        cargarDatos();
    }, [open]);

    useEffect(() => {
        if (!open) return;

        if (citaEditar) {
            setPaciente({
                idPaciente: citaEditar.pacienteId,
                nombres: citaEditar.paciente,
                apellidos: '',
                numeroDocumento: citaEditar.pacienteDni
            });

            setBusquedaPaciente(citaEditar.paciente || '');
            setSedeId(String(citaEditar.sedeId));
            setEspecialidadId(String(citaEditar.especialidadId));
            setFechaCita(citaEditar.fechaCita);
            setHoraCita(citaEditar.horaCita);
            setMotivoCita('');
        } else {
            limpiarFormulario();
        }

        setError('');
    }, [open, citaEditar]);

    // Autocompletado de pacientes.
    useEffect(() => {
        if (!open || esEdicion) return;

        const texto = busquedaPaciente.trim();

        if (texto.length < 2) {
            setResultadosPacientes([]);
            setBuscandoPaciente(false);
            return;
        }

        let vigente = true;

        const temporizador = setTimeout(async () => {
            setBuscandoPaciente(true);

            try {
                const resultados = await buscarPacientesParaCita(texto);

                if (vigente) {
                    setResultadosPacientes(resultados);
                }
            } catch (err) {
                if (vigente) {
                    setResultadosPacientes([]);
                    setError(err.message);
                }
            } finally {
                if (vigente) {
                    setBuscandoPaciente(false);
                }
            }
        }, 300);

        return () => {
            vigente = false;
            clearTimeout(temporizador);
        };
    }, [busquedaPaciente, open, esEdicion]);

    // Cargar horarios disponibles.
    useEffect(() => {
        if (!open || !fechaCita || !sedeId || !especialidadId) {
            setDisponibilidad([]);
            return;
        }

        async function cargarDisponibilidad() {
            setCargandoDisponibilidad(true);
            setError('');
            setHoraCita('');

            try {
                const datos = await obtenerDisponibilidad({
                    fecha: fechaCita,
                    sedeId,
                    especialidadId
                });

                setDisponibilidad(datos);
            } catch (err) {
                setDisponibilidad([]);
                setError(err.message);
            } finally {
                setCargandoDisponibilidad(false);
            }
        }

        cargarDisponibilidad();
    }, [open, fechaCita, sedeId, especialidadId]);

    function limpiarFormulario() {
        setBusquedaPaciente('');
        setResultadosPacientes([]);
        setPaciente(null);

        setSedeId('');
        setEspecialidadId('');
        setFechaCita('');
        setHoraCita('');
        setMotivoCita('');

        setDisponibilidad([]);
        setError('');
    }

    function handleBusquedaPaciente(event) {
        setBusquedaPaciente(event.target.value);
        setPaciente(null);
        setResultadosPacientes([]);
        setError('');
    }

    function handleSeleccionarPaciente(pacienteSeleccionado) {
        setPaciente(pacienteSeleccionado);

        setBusquedaPaciente(
            `${pacienteSeleccionado.nombres} ${pacienteSeleccionado.apellidos}`
        );

        setResultadosPacientes([]);
        setError('');
    }

    async function handleGuardar(event) {
        event.preventDefault();
        setError('');

        if (!paciente) {
            setError('Busca y selecciona un paciente.');
            return;
        }

        if (!horaCita) {
            setError('Selecciona un horario disponible.');
            return;
        }

        const horario = disponibilidad.find(
            item => item.horaInicio === horaCita
        );

        if (!horario) {
            setError('El horario seleccionado ya no está disponible.');
            return;
        }

        const datos = {
            pacienteId: paciente.idPaciente,
            medicoId: horario.medicoId,
            especialidadId: Number(especialidadId),
            sedeId: Number(sedeId),
            fechaCita,
            horaCita,
            motivoCita: motivoCita.trim()
        };

        if (!datos.motivoCita) {
            setError('Ingresa el motivo de la cita.');
            return;
        }

        setGuardando(true);

        try {
            if (esEdicion) {
                await reprogramarCita(citaEditar.id, datos);
            } else {
                await crearCita(datos);
            }

            onGuardado();
            onClose();
        } catch (err) {
            setError(err.message);
        } finally {
            setGuardando(false);
        }
    }

    const sedesOptions = sedes.map(s => ({
        value: s.idSede,
        label: s.nombre
    }));

    const especialidadesOptions = especialidades.map(e => ({
        value: e.idEspecialidad,
        label: e.nombre
    }));

    const horariosOptions = disponibilidad.map(slot => ({
        value: slot.horaInicio,
        label: `${slot.horaInicio.slice(0, 5)} - ${slot.medico}`
    }));

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={esEdicion ? 'Reprogramar cita' : 'Nueva cita'}
            size="large"
        >
            <form className="cita-form" onSubmit={handleGuardar}>

                {!esEdicion && (
                    <section className="cita-form__section">
                        <h3>Datos del paciente</h3>

                        <div className="cita-form__autocomplete">
                            <TextField
                                id="buscarPacienteCita"
                                label="Buscar paciente"
                                placeholder="DNI, nombres o apellidos"
                                value={busquedaPaciente}
                                onChange={handleBusquedaPaciente}
                                disabled={guardando}
                            />

                            {buscandoPaciente && (
                                <p className="cita-form__hint">
                                    Buscando pacientes...
                                </p>
                            )}

                            {busquedaPaciente.trim().length >= 2 &&
                                !buscandoPaciente &&
                                resultadosPacientes.length === 0 &&
                                !paciente && (
                                    <p className="cita-form__hint">
                                        No se encontraron pacientes.
                                    </p>
                                )}

                            {resultadosPacientes.length > 0 && (
                                <div className="cita-form__suggestions">
                                    {resultadosPacientes.map(item => (
                                        <button
                                            key={item.idPaciente}
                                            type="button"
                                            className="cita-form__suggestion"
                                            onClick={() =>
                                                handleSeleccionarPaciente(item)
                                            }
                                        >
                                            <strong>
                                                {item.nombres} {item.apellidos}
                                            </strong>

                                            <span>
                                                DNI: {item.numeroDocumento}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                )}

                {esEdicion && (
                    <section className="cita-form__section">
                        <h3>Paciente</h3>
                        <p className="cita-form__patient">
                            <strong>{paciente?.nombres}</strong>
                        </p>
                    </section>
                )}

                <section className="cita-form__section">
                    <h3>Datos de la cita</h3>

                    <div className="cita-form__grid">
                        <SelectField
                            id="sede"
                            label="Sede"
                            value={sedeId}
                            options={sedesOptions}
                            onChange={setSedeId}
                            placeholder="Seleccionar sede"
                        />

                        <SelectField
                            id="especialidad"
                            label="Especialidad"
                            value={especialidadId}
                            options={especialidadesOptions}
                            onChange={setEspecialidadId}
                            placeholder="Seleccionar especialidad"
                        />

                        <TextField
                            id="fecha"
                            label="Fecha"
                            type="date"
                            value={fechaCita}
                            onChange={e => setFechaCita(e.target.value)}
                        />

                        <div>
                            <SelectField
                                id="horario"
                                label="Horario disponible"
                                value={horaCita}
                                options={horariosOptions}
                                onChange={setHoraCita}
                                disabled={
                                    cargandoDisponibilidad ||
                                    !disponibilidad.length
                                }
                                placeholder={
                                    cargandoDisponibilidad
                                        ? 'Cargando horarios...'
                                        : 'Seleccionar horario'
                                }
                            />

                            {!cargandoDisponibilidad &&
                                fechaCita &&
                                sedeId &&
                                especialidadId &&
                                disponibilidad.length === 0 && (
                                    <span className="cita-form__hint">
                                        No hay horarios disponibles.
                                    </span>
                                )}
                        </div>
                    </div>

                    <TextField
                        id="motivo"
                        label="Motivo de la cita"
                        value={motivoCita}
                        onChange={e => setMotivoCita(e.target.value)}
                        placeholder="Describe brevemente el motivo de la consulta"
                        disabled={guardando}
                    />
                </section>

                {error && (
                    <p className="cita-form__error">{error}</p>
                )}

                <div className="cita-form__actions">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={onClose}
                        disabled={guardando}
                    >
                        Cancelar
                    </Button>

                    <Button type="submit" disabled={guardando}>
                        {guardando
                            ? 'Guardando...'
                            : esEdicion
                                ? 'Guardar cambios'
                                : 'Registrar cita'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

export default CitaFormModal;
