import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import Button from '../../components/Button';
import ReservaPasoEspecialidad from '../../components/paciente/ReservaPasoEspecialidad';
import ReservaPasoSede from '../../components/paciente/ReservaPasoSede';
import ReservaPasoMedico from '../../components/paciente/ReservaPasoMedico';
import ReservaPasoFecha from '../../components/paciente/ReservaPasoFecha';
import ReservaHorarios from '../../components/paciente/ReservaHorarios';
import ReservaResumen from '../../components/paciente/ReservaResumen';
import { obtenerMiPerfil } from '../../services/pacienteService';
import { listarEspecialidades } from '../../services/especialidadService';
import { listarSedes } from '../../services/sedeService';
import { listarMedicosPorSedeEspecialidad } from '../../services/medicoService';
import { crearCita, obtenerDisponibilidad } from '../../services/citaService';
import { fechaLarga, hoyLima, horaTexto } from '../../utils/fechas';
import './Paciente.css';

const PASOS = [
    { titulo: 'Especialidad', descripcion: 'Elige la especialidad médica que necesitas.' },
    { titulo: 'Sede', descripcion: 'Elige la sede donde quieres atenderte.' },
    { titulo: 'Médico', descripcion: 'Elige al médico que te atenderá.' },
    { titulo: 'Fecha', descripcion: 'Selecciona la fecha de tu cita.' },
    { titulo: 'Horario', descripcion: 'Elige uno de los horarios disponibles.' },
    { titulo: 'Confirmar', descripcion: 'Revisa el resumen y confirma tu reserva.' }
];

function ReservarCita() {
    const [paso, setPaso] = useState(1);
    const [minFecha] = useState(hoyLima);

    // Datos cargados desde el backend
    const [perfil, setPerfil] = useState(null);
    const [especialidades, setEspecialidades] = useState([]);
    const [sedes, setSedes] = useState([]);
    const [medicosPorSede, setMedicosPorSede] = useState({});
    const [horarios, setHorarios] = useState([]);

    // Selecciones del paciente
    const [especialidad, setEspecialidad] = useState(null);
    const [sede, setSede] = useState(null);
    const [medico, setMedico] = useState(null);
    const [fecha, setFecha] = useState('');
    const [horario, setHorario] = useState(null);
    const [motivo, setMotivo] = useState('');

    // Estados de la pantalla
    const [cargandoInicial, setCargandoInicial] = useState(true);
    const [cargandoSedes, setCargandoSedes] = useState(false);
    const [cargandoHorarios, setCargandoHorarios] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [error, setError] = useState('');
    const [citaCreada, setCitaCreada] = useState(null);

    useEffect(() => {
        let activo = true;

        Promise.all([obtenerMiPerfil(), listarEspecialidades(), listarSedes()])
            .then(([datosPerfil, datosEspecialidades, datosSedes]) => {
                if (!activo) return;
                setPerfil(datosPerfil);
                setEspecialidades(datosEspecialidades.filter((item) => item.estado === 'ACTIVO'));
                setSedes(datosSedes.filter((item) => item.estado === 'ACTIVO'));
            })
            .catch((e) => {
                if (activo) setError(e.message || 'No se pudo cargar la información para reservar.');
            })
            .finally(() => { if (activo) setCargandoInicial(false); });

        return () => { activo = false; };
    }, []);

    // Limpia las selecciones de los pasos posteriores al indicado.
    function reiniciarDesde(numeroPaso) {
        if (numeroPaso <= 2) {
            setSede(null);
            setMedicosPorSede({});
        }
        if (numeroPaso <= 3) setMedico(null);
        if (numeroPaso <= 4) setFecha('');
        if (numeroPaso <= 5) {
            setHorarios([]);
            setHorario(null);
        }
    }

    // Paso 1: al elegir la especialidad se consulta qué sedes tienen médicos para ella.
    async function elegirEspecialidad(item) {
        setEspecialidad(item);
        reiniciarDesde(2);
        setError('');
        setCargandoSedes(true);

        try {
            const listas = await Promise.all(
                sedes.map((s) => listarMedicosPorSedeEspecialidad(s.idSede, item.idEspecialidad))
            );

            setMedicosPorSede(
                Object.fromEntries(sedes.map((s, indice) => [s.idSede, listas[indice]]))
            );
            setPaso(2);
        } catch (e) {
            setError(e.message || 'No se pudieron consultar las sedes disponibles.');
        } finally {
            setCargandoSedes(false);
        }
    }

    // Paso 2
    function elegirSede(item) {
        setSede(item);
        reiniciarDesde(3);
        setError('');
        setPaso(3);
    }

    // Paso 3
    function elegirMedico(item) {
        setMedico(item);
        reiniciarDesde(4);
        setError('');
        setPaso(4);
    }

    // Pasos 4 y 5: los horarios libres los calcula el backend.
    async function consultarHorarios() {
        setError('');
        setHorario(null);
        setCargandoHorarios(true);
        setPaso(5);

        try {
            const datos = await obtenerDisponibilidad({
                fecha,
                sedeId: sede.idSede,
                especialidadId: especialidad.idEspecialidad
            });

            const lista = Array.isArray(datos) ? datos : [];
            setHorarios(lista.filter((item) => item.medicoId === medico.idMedico));
        } catch (e) {
            setHorarios([]);
            setError(e.message || 'No se pudieron consultar los horarios.');
        } finally {
            setCargandoHorarios(false);
        }
    }

    // Paso 5 -> 6
    function elegirHorario(item) {
        setHorario(item);
        setError('');
        setPaso(6);
    }

    function irAPaso(numero) {
        setError('');

        // Al volver a los horarios se consultan de nuevo para no mostrar datos viejos.
        if (numero === 5) {
            consultarHorarios();
        } else {
            setPaso(numero);
        }
    }

    // Paso 6: el backend valida disponibilidad, horario del médico y cruces.
    async function confirmarReserva() {
        if (!motivo.trim()) {
            setError('Ingresa el motivo de la consulta.');
            return;
        }

        if (motivo.trim().length > 500) {
            setError('El motivo no debe exceder 500 caracteres.');
            return;
        }

        setConfirmando(true);
        setError('');

        try {
            const cita = await crearCita({
                pacienteId: perfil.id,
                medicoId: medico.idMedico,
                especialidadId: especialidad.idEspecialidad,
                sedeId: sede.idSede,
                fechaCita: fecha,
                horaCita: horario.horaInicio,
                motivoCita: motivo.trim()
            });

            setCitaCreada(cita);
        } catch (e) {
            setError(e.message || 'No se pudo confirmar la reserva.');
        } finally {
            setConfirmando(false);
        }
    }

    function reservarOtra() {
        setCitaCreada(null);
        setEspecialidad(null);
        reiniciarDesde(2);
        setMotivo('');
        setError('');
        setPaso(1);
    }

    const sedesDisponibles = sedes.filter(
        (item) => (medicosPorSede[item.idSede] || []).length > 0
    );

    const resumen = horario
        ? {
            especialidad: especialidad?.nombre,
            sede: sede?.nombre,
            medico: `Dr(a). ${medico?.nombres} ${medico?.apellidos}`,
            fecha,
            hora: horaTexto(horario.horaInicio)
        }
        : null;

    return (
        <DashboardLayout>
            <div className="paciente-page">
                <PageHeader
                    title="Reservar cita"
                    description="Sigue los pasos para reservar tu cita médica."
                />

                {error && (
                    <div className="paciente-alert paciente-alert--error" role="alert">{error}</div>
                )}

                {cargandoInicial ? (
                    <Loading message="Cargando información..." />
                ) : !perfil ? null : citaCreada ? (
                    <section className="paciente-section">
                        <div className="paciente-success">
                            <h2>¡Tu cita fue reservada!</h2>
                            <p>Tu cita quedó en estado CONFIRMADA. Estos son los datos:</p>

                            <dl className="paciente-detail">
                                <div><dt>Especialidad</dt><dd>{citaCreada.especialidad}</dd></div>
                                <div><dt>Sede</dt><dd>{citaCreada.sede}</dd></div>
                                <div><dt>Médico</dt><dd>Dr(a). {citaCreada.medico}</dd></div>
                                <div><dt>Fecha</dt><dd>{fechaLarga(citaCreada.fechaCita)}</dd></div>
                                <div><dt>Hora</dt><dd>{horaTexto(citaCreada.horaCita)}</dd></div>
                            </dl>

                            <div className="paciente-success__actions">
                                <Link to="/paciente/citas" className="btn btn--primary">Ver mis citas</Link>
                                <Button variant="secondary" onClick={reservarOtra}>Reservar otra cita</Button>
                            </div>
                        </div>
                    </section>
                ) : (
                    <>
                        <ol className="paciente-steps" aria-label="Pasos de la reserva">
                            {PASOS.map((item, indice) => {
                                const numero = indice + 1;
                                const estado = numero < paso ? 'is-done' : numero === paso ? 'is-active' : '';

                                return (
                                    <li key={item.titulo}>
                                        <button
                                            type="button"
                                            className={`paciente-step ${estado}`}
                                            disabled={numero >= paso}
                                            aria-current={numero === paso ? 'step' : undefined}
                                            onClick={() => irAPaso(numero)}
                                        >
                                            <span className="paciente-step__number">{numero}</span>
                                            {item.titulo}
                                        </button>
                                    </li>
                                );
                            })}
                        </ol>

                        <section className="paciente-section">
                            <div className="paciente-section__heading">
                                <div>
                                    <h2>Paso {paso}: {PASOS[paso - 1].titulo}</h2>
                                    <p>{PASOS[paso - 1].descripcion}</p>
                                </div>
                            </div>

                            {paso === 1 && (
                                cargandoSedes ? (
                                    <Loading message="Buscando sedes con médicos disponibles..." />
                                ) : (
                                    <ReservaPasoEspecialidad
                                        especialidades={especialidades}
                                        seleccionada={especialidad}
                                        onSeleccionar={elegirEspecialidad}
                                    />
                                )
                            )}

                            {paso === 2 && (
                                <ReservaPasoSede
                                    sedes={sedesDisponibles}
                                    seleccionada={sede}
                                    onSeleccionar={elegirSede}
                                />
                            )}

                            {paso === 3 && (
                                <ReservaPasoMedico
                                    medicos={medicosPorSede[sede?.idSede] || []}
                                    seleccionado={medico}
                                    onSeleccionar={elegirMedico}
                                />
                            )}

                            {paso === 4 && (
                                <ReservaPasoFecha
                                    fecha={fecha}
                                    minFecha={minFecha}
                                    onChange={setFecha}
                                    onConsultar={consultarHorarios}
                                    consultando={cargandoHorarios}
                                />
                            )}

                            {paso === 5 && (
                                <ReservaHorarios
                                    horarios={horarios}
                                    cargando={cargandoHorarios}
                                    seleccionado={horario}
                                    onSeleccionar={elegirHorario}
                                />
                            )}

                            {paso === 6 && resumen && (
                                <ReservaResumen
                                    resumen={resumen}
                                    motivo={motivo}
                                    onMotivoChange={setMotivo}
                                    onConfirmar={confirmarReserva}
                                    confirmando={confirmando}
                                />
                            )}

                            {paso > 1 && (
                                <div className="paciente-wizard__actions">
                                    <Button
                                        variant="secondary"
                                        onClick={() => irAPaso(paso - 1)}
                                        disabled={confirmando}
                                    >
                                        Atrás
                                    </Button>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}

export default ReservarCita;