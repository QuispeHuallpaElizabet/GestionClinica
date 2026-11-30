import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { listarCitas } from '../../services/citaService';
import { fechaLarga, fechaTexto, horaTexto, inicioCita } from '../../utils/fechas';
import './Paciente.css';

function PacienteDashboard() {
    const { usuario } = useAuth();
    const [citas, setCitas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;

        listarCitas()
            .then((datos) => {
                if (activo) setCitas(Array.isArray(datos) ? datos : datos?.content ?? []);
            })
            .catch((e) => {
                if (activo) setError(e.message || 'No se pudo cargar tu información.');
            })
            .finally(() => { if (activo) setCargando(false); });

        return () => { activo = false; };
    }, []);

    const ahora = Date.now();

    // Citas confirmadas que todavía no ocurren, de la más cercana a la más lejana.
    const pendientes = citas
        .filter((cita) => cita.estado === 'CONFIRMADA' && inicioCita(cita).getTime() >= ahora)
        .sort((a, b) => inicioCita(a) - inicioCita(b));

    const proxima = pendientes[0];
    const atendidas = citas.filter((cita) => cita.estado === 'ATENDIDA').length;

    return (
        <DashboardLayout>
            <div className="paciente-page">
                <PageHeader
                    title="Panel del paciente"
                    description={`Hola, ${usuario?.nombres || 'paciente'}. Aquí tienes el resumen de tus citas.`}
                />

                {cargando ? (
                    <Loading message="Cargando tus citas..." />
                ) : error ? (
                    <div className="paciente-alert paciente-alert--error" role="alert">{error}</div>
                ) : (
                    <>
                        <section className="paciente-metrics" aria-label="Resumen de citas">
                            <article>
                                <span>Próxima cita</span>
                                <strong>
                                    {proxima
                                        ? `${fechaTexto(proxima.fechaCita)} · ${horaTexto(proxima.horaCita)}`
                                        : 'Sin citas próximas'}
                                </strong>
                            </article>
                            <article>
                                <span>Citas pendientes</span>
                                <strong>{pendientes.length}</strong>
                            </article>
                            <article>
                                <span>Citas atendidas</span>
                                <strong>{atendidas}</strong>
                            </article>
                        </section>

                        <section className="paciente-section">
                            <div className="paciente-section__heading">
                                <div>
                                    <h2>Tu próxima cita</h2>
                                    <p>Información de tu siguiente atención confirmada.</p>
                                </div>
                                <Link to="/paciente/citas">Ver mis citas</Link>
                            </div>

                            {proxima ? (
                                <dl className="paciente-detail">
                                    <div><dt>Médico</dt><dd>Dr(a). {proxima.medico}</dd></div>
                                    <div><dt>Especialidad</dt><dd>{proxima.especialidad}</dd></div>
                                    <div><dt>Sede</dt><dd>{proxima.sede}</dd></div>
                                    <div><dt>Estado</dt><dd><StatusBadge status={proxima.estado} /></dd></div>
                                    <div><dt>Fecha</dt><dd>{fechaLarga(proxima.fechaCita)}</dd></div>
                                    <div><dt>Hora</dt><dd>{horaTexto(proxima.horaCita)}</dd></div>
                                </dl>
                            ) : (
                                <div className="paciente-empty">
                                    No tienes citas próximas. Puedes reservar una cuando lo necesites.
                                </div>
                            )}

                            <Link to="/paciente/reservar" className="btn btn--primary paciente-dashboard__button">
                                Reservar cita
                            </Link>
                        </section>
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}

export default PacienteDashboard;