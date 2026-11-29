import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import StatusBadge from '../../components/common/StatusBadge';
import { listarCitas } from '../../services/citaService';
import { obtenerMiPerfil } from '../../services/medicoService';
import './Medico.css';

function fechaLima() {
    const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const valores = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
    return `${valores.year}-${valores.month}-${valores.day}`;
}

function MedicoDashboard() {
    const [perfil, setPerfil] = useState(null);
    const [citas, setCitas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;
        Promise.all([obtenerMiPerfil(), listarCitas()])
            .then(([datosPerfil, datosCitas]) => {
                if (!activo) return;
                setPerfil(datosPerfil);
                setCitas(Array.isArray(datosCitas) ? datosCitas : datosCitas?.content ?? []);
            })
            .catch((err) => { if (activo) setError(err.message || 'No se pudo cargar la información médica.'); })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, []);

    const hoy = fechaLima();
    const citasHoy = citas.filter((cita) => cita.fechaCita === hoy);
    const pendientes = citasHoy.filter((cita) => cita.estado === 'CONFIRMADA');
    const atendidas = citasHoy.filter((cita) => cita.estado === 'ATENDIDA');
    const proximas = citas.filter((cita) => cita.fechaCita >= hoy && cita.estado === 'CONFIRMADA').slice(0, 5);

    return <DashboardLayout><div className="medico-page">
        <PageHeader title="Panel médico" description="Resumen de tu actividad y próximas atenciones." />
        {cargando ? <Loading message="Cargando tu información..." /> : error ? <div className="medico-alert medico-alert--error" role="alert">{error}</div> : <>
            <section className="medico-profile">
                <div className="medico-profile__avatar" aria-hidden="true">{perfil?.nombres?.charAt(0)}{perfil?.apellidos?.charAt(0)}</div>
                <div><p className="medico-eyebrow">MÉDICO</p><h2>Dr. {perfil?.nombres} {perfil?.apellidos}</h2><p>{perfil?.especialidad || 'Especialidad no asignada'} <span>·</span> {perfil?.sede || 'Sede no asignada'}</p></div>
                <Link to="/medico/agenda" className="medico-profile__link">Ver mi agenda →</Link>
            </section>
            <section className="medico-metrics" aria-label="Resumen de citas de hoy">
                <article><span>Citas de hoy</span><strong>{citasHoy.length}</strong></article>
                <article><span>Pendientes</span><strong>{pendientes.length}</strong></article>
                <article><span>Atendidas</span><strong>{atendidas.length}</strong></article>
            </section>
            <section className="medico-section">
                <div className="medico-section__heading"><div><h2>Próximas citas</h2><p>Tus próximas atenciones confirmadas.</p></div><Link to="/medico/citas">Ver todas</Link></div>
                {proximas.length ? <div className="medico-upcoming">{proximas.map((cita) => <article className="medico-upcoming__item" key={cita.id}>
                    <div className="medico-upcoming__date"><strong>{new Date(`${cita.fechaCita}T12:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })}</strong><span>{String(cita.horaCita || '').slice(0, 5)}</span></div>
                    <div className="medico-upcoming__patient"><strong>{cita.paciente}</strong><span>{cita.especialidad} · {cita.sede}</span></div><StatusBadge status={cita.estado} />
                </article>)}</div> : <div className="medico-empty">No tienes citas confirmadas próximas.</div>}
                <Link to="/medico/agenda" className="btn btn--primary medico-dashboard__button">Ir a mi agenda</Link>
            </section>
        </>}
    </div></DashboardLayout>;
}

export default MedicoDashboard;
