
import { useEffect, useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';

import CitasBuscar from '../../components/recepcion/citas/CitasBuscar';
import CitasTabla from '../../components/recepcion/citas/CitasTabla';
import CitaFormModal from '../../components/recepcion/citas/CitaFormModal';

import {
    listarCitas,
    registrarLlegada,
    marcarNoAsistio,
    cancelarCita
} from '../../services/citaService';

import './Citas.css';


function Citas() {
    
    const [citas, setCitas] = useState([]);
    const [fecha, setFecha] = useState('');

    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [mostrarModal, setMostrarModal] = useState(false);
    const [citaEditar, setCitaEditar] = useState(null);

    const [confirmacion, setConfirmacion] = useState(null);
    const [procesando, setProcesando] = useState(false);

    useEffect(() => {
        cargarCitas();
    }, [fecha]);

    async function cargarCitas() {
        setCargando(true);
        setError('');

        try {
            const resultados = await listarCitas({ fecha });
            setCitas(resultados);
        } catch (err) {
            setCitas([]);
            setError(err.message);
        } finally {
            setCargando(false);
        }
    }
    function abrirNuevaCita() {
        setCitaEditar(null);
        setMostrarModal(true);
    }

    function abrirReprogramacion(cita) {
        setCitaEditar(cita);
        setMostrarModal(true);
    }

    function solicitarConfirmacion(tipo, cita) {
        setError('');
        setMensaje('');

        setConfirmacion({ tipo, cita });
    }

    function cerrarConfirmacion() {
        if (procesando) return;
        setConfirmacion(null);
    }

    async function confirmarAccion() {
        if (!confirmacion) return;

        const { tipo, cita } = confirmacion;

        setProcesando(true);
        setError('');
        setMensaje('');

        try {
            switch (tipo) {
                case 'llegada':
                    await registrarLlegada(cita.id);
                    setMensaje('Llegada registrada correctamente.');
                    break;

                case 'cancelar':
                    await cancelarCita(
                        cita.id,
                        'Cancelada por recepción'
                    );
                    setMensaje('Cita cancelada correctamente.');
                    break;

                case 'inasistencia':
                    await marcarNoAsistio(cita.id);
                    setMensaje('La cita fue marcada como NO ASISTIO.');
                    break;

                default:
                    return;
            }

            setConfirmacion(null);
            await cargarCitas();

        } catch (err) {
            setConfirmacion(null);
            setError(err.message);
        } finally {
            setProcesando(false);
        }
    }

    function handleLimpiarFiltros() {
    setFecha('');
    setMensaje('');
    setError('');
}

    const configuracionConfirmacion = {
        llegada: {
            title: 'Registrar llegada',
            message: `¿Confirmas que ${confirmacion?.cita.paciente} ha llegado a la clínica?`,
            confirmText: 'Registrar llegada'
        },
        cancelar: {
            title: 'Cancelar cita',
            message: `¿Estás seguro de cancelar la cita de ${confirmacion?.cita.paciente}?`,
            confirmText: 'Sí, cancelar'
        },
        inasistencia: {
            title: 'Registrar inasistencia',
            message: `¿Confirmas que ${confirmacion?.cita.paciente} no asistió a su cita?`,
            confirmText: 'Marcar no asistió'
        }
    };

    const configuracion = confirmacion
        ? configuracionConfirmacion[confirmacion.tipo]
        : null;

    return (
        <DashboardLayout>
            <section className="citas-page">
                <header className="citas-page__header">
                    <PageHeader
                        title="Gestión de citas"
                        description="Consulta y administra las citas de tu sede."
                    />
                </header>

                <Button onClick={abrirNuevaCita}>
                    + Nueva cita
                </Button>

                <CitasBuscar
                    fecha={fecha}
                    onFechaChange={setFecha}
                    onLimpiar={handleLimpiarFiltros}
                />

                {mensaje && (
                    <p className="citas-mensaje">{mensaje}</p>
                )}

                {error && (
                    <p className="citas-error">{error}</p>
                )}

                <CitasTabla
                    citas={citas}
                    cargando={cargando}
                    onRegistrarLlegada={cita => solicitarConfirmacion(`llegada`,cita)}
                    onReprogramar={abrirReprogramacion}
                    onCancelar={cita => solicitarConfirmacion(`cancelar`,cita)}
                    onMarcarNoAsistio={cita => solicitarConfirmacion(`inasistencia`, cita)}
                />

                <CitaFormModal
                    open={mostrarModal}
                    onClose={() => setMostrarModal(false)}
                    citaEditar = {citaEditar}
                    onGuardado={async () => {
                        setMostrarModal(false);
                        setCitaEditar(null);
                        setMensaje(
                            citaEditar
                                ? 'Cita reprogramada correctamente.'
                                : 'Cita registrada correctamente.'
                        );
                        await cargarCitas();
                    }}
                />

                <ConfirmDialog
                    open={Boolean(confirmacion)}
                    title={configuracion?.title}
                    message={configuracion?.message}
                    confirmText={configuracion?.confirmText}
                    cancelText="Volver"
                    onConfirm={confirmarAccion}
                    onCancel={cerrarConfirmacion}
                    loading={procesando}
                />
            </section>
        </DashboardLayout>
    );
}

export default Citas;
