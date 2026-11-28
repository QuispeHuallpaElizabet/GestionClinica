
import { useEffect, useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/Button';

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

    function handleLimpiarFiltros() {
    setFecha('');
    setMensaje('');
    setError('');
}

    async function ejecutarAccion(accion, mensajeExito) {
        setError('');
        setMensaje('');

        try {
            await accion();
            setMensaje(mensajeExito);
            await cargarCitas();
        } catch (err) {
            setError(err.message);
        }
    }

    function handleLlegada(cita) {
        if (!window.confirm(
            `¿Registrar la llegada de ${cita.paciente}?`
        )) return;

        ejecutarAccion(
            () => registrarLlegada(cita.id),
            'Llegada registrada correctamente.'
        );
    }

    function handleNoAsistio(cita) {
        if (!window.confirm(
            `¿Marcar como NO ASISTIÓ la cita de ${cita.paciente}?`
        )) return;

        ejecutarAccion(
            () => marcarNoAsistio(cita.id),
            'La cita fue marcada como inasistencia.'
        );
    }

    function handleCancelar(cita) {
        if (!window.confirm(
            `¿Cancelar la cita de ${cita.paciente}?`
        )) return;

        ejecutarAccion(
            () => cancelarCita(cita.id, 'Cancelada por recepción'),
            'Cita cancelada correctamente.'
        );
    }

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
                    onRegistrarLlegada={handleLlegada}
                    onReprogramar={abrirReprogramacion}
                    onCancelar={handleCancelar}
                    onMarcarNoAsistio={handleNoAsistio}
                />

                <CitaFormModal
                    open={mostrarModal}
                    onClose={() => setMostrarModal(false)}
                    onGuardado={async () => {
                        setMostrarModal(false);
                        setMensaje(
                            citaEditar
                                ? 'Cita reprogramada correctamente.'
                                : 'Cita registrada correctamente.'
                        );
                        await cargarCitas();
                    }}
                    citaEditar={citaEditar}
                />
            </section>
        </DashboardLayout>
    );
}

export default Citas;
