import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import Button from '../../components/Button';

import ResumenCitas from '../../components/recepcion/dashboard/ResumenCitas';
import ProximasCitas from '../../components/recepcion/dashboard/ProximasCitas';

import { listarCitas } from '../../services/citaService';

import './RecepcionistaDashboard.css';

// Obtiene la fecha actual de Perú.
function obtenerFechaLima() {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Lima',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const fecha = {};

    partes.forEach(({ type, value }) => {
        fecha[type] = value;
    });

    return `${fecha.year}-${fecha.month}-${fecha.day}`;
}

function RecepcionistaDashboard() {
    const navigate = useNavigate();

    const [citas, setCitas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;

        async function cargarCitas() {
            try {
                setCargando(true);
                setError('');

                const fecha = obtenerFechaLima();
                const respuesta = await listarCitas({ fecha });

                if (activo) {
                    // Admite una respuesta en forma de arreglo o una página con content.
                    const resultado = Array.isArray(respuesta)
                        ? respuesta
                        : respuesta?.content ?? [];

                    setCitas(resultado);
                }
            } catch (err) {
                console.error('Error al cargar las citas:', err);

                if (activo) {
                    setError(
                        err.message || 'No se pudieron cargar las citas de hoy.'
                    );
                }
            } finally {
                if (activo) {
                    setCargando(false);
                }
            }
        }

        cargarCitas();

        return () => {
            activo = false;
        };
    }, []);

    // Calculamos las métricas a partir de las citas recibidas.
    const resumen = {
        total: citas.length,

        llegadas: citas.filter(
            cita => cita.fechaHoraLlegada != null
        ).length,

        pendientes: citas.filter(
            cita =>
                cita.estado === 'CONFIRMADA' &&
                cita.fechaHoraLlegada == null
        ).length
    };

    // Ordenamos las citas confirmadas por hora y mostramos las primeras diez.
    const citasOrdenadas = [...citas]
        .filter(cita => cita.estado === 'CONFIRMADA')
        .sort((a, b) => {
            return (a.horaCita || '').localeCompare(b.horaCita || '');
        })
        .slice(0, 10);

    return (
        <DashboardLayout>
            <div className="recepcion-dashboard">

                <PageHeader
                    title="Panel de Recepción"
                    description="Bienvenido al módulo de recepción de NovaSalud."
                />

                {cargando ? (
                    <Loading message="Cargando información del día..." />
                ) : error ? (
                    <div className="recepcion-dashboard__error">
                        <p>{error}</p>

                        <Button
                            onClick={() => window.location.reload()}
                            className="recepcion-dashboard__retry"
                        >
                            Reintentar
                        </Button>
                    </div>
                ) : (
                    <>
                        <ResumenCitas resumen={resumen} />

                        <ProximasCitas citas={citasOrdenadas} />
                    </>
                )}

            </div>
        </DashboardLayout>
    );
}

export default RecepcionistaDashboard;