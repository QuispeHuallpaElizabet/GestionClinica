import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/Button';
import { obtenerAgenda, obtenerMiPerfil } from '../../services/medicoService';
import './Medico.css';

function hoyLima() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
    return `${p.year}-${p.month}-${p.day}`;
}
function fechaBonita(fecha) { return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }); }

function Agenda() {
    const [perfil, setPerfil] = useState(null);
    const [fecha, setFecha] = useState(hoyLima);
    const [vista, setVista] = useState('diaria');
    const [citas, setCitas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => { obtenerMiPerfil().then(setPerfil).catch((e) => setError(e.message)); }, []);
    useEffect(() => {
        if (!perfil?.idMedico) return;
        let activo = true;
        setCargando(true); setError('');
        obtenerAgenda(perfil.idMedico, fecha, vista)
            .then((datos) => { if (activo) setCitas(Array.isArray(datos) ? datos : []); })
            .catch((e) => { if (activo) { setError(e.message || 'No se pudo cargar la agenda.'); setCitas([]); } })
            .finally(() => { if (activo) setCargando(false); });
        return () => { activo = false; };
    }, [perfil, fecha, vista]);

    const grupos = useMemo(() => vista === 'diaria' ? [[fecha, citas]] : Object.entries(citas.reduce((acc, cita) => { (acc[cita.fecha] ||= []).push(cita); return acc; }, {})), [citas, fecha, vista]);
    const columnas = [
        { key: 'hora', label: 'Hora', render: (c) => String(c.hora || '').slice(0, 5) },
        { key: 'paciente', label: 'Paciente' },
        { key: 'numeroDocumento', label: 'Documento' },
        { key: 'especialidad', label: 'Especialidad' },
        { key: 'sede', label: 'Sede' },
        { key: 'estado', label: 'Estado', render: (c) => <StatusBadge status={c.estado} /> }
    ];

    function moverFecha(dias) {
        const siguiente = new Date(`${fecha}T12:00:00`);
        siguiente.setDate(siguiente.getDate() + dias);
        setFecha(`${siguiente.getFullYear()}-${String(siguiente.getMonth() + 1).padStart(2, '0')}-${String(siguiente.getDate()).padStart(2, '0')}`);
    }

    return <DashboardLayout><div className="medico-page">
        <PageHeader title="Mi agenda" description="Consulta tus citas agrupadas por día." />
        <div className="medico-toolbar">
            <div className="medico-date-nav"><Button variant="secondary" onClick={() => moverFecha(vista === 'semanal' ? -7 : -1)} aria-label="Periodo anterior">‹</Button><label className="medico-date-input">{vista === 'diaria' ? fechaBonita(fecha) : 'Semana del ' + fechaBonita(fecha)}<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label="Elegir fecha" /></label><Button variant="secondary" onClick={() => moverFecha(vista === 'semanal' ? 7 : 1)} aria-label="Periodo siguiente">›</Button></div>
            <div className="medico-view-switch"><button className={vista === 'diaria' ? 'is-active' : ''} onClick={() => setVista('diaria')}>Día</button><button className={vista === 'semanal' ? 'is-active' : ''} onClick={() => setVista('semanal')}>Semana</button></div>
        </div>
        {error && <div className="medico-alert medico-alert--error" role="alert">{error}</div>}
        {grupos.map(([dia, items]) => <section className="medico-section medico-agenda-day" key={dia}><div className="medico-section__heading"><div><h2>{fechaBonita(dia)}</h2><p>{items.length} {items.length === 1 ? 'cita' : 'citas'}</p></div></div><DataTable columns={columnas} data={items.map((c) => ({ ...c, id: c.citaId }))} loading={cargando} emptyMessage="No tienes citas programadas para este día." /></section>)}
        {!grupos.length && !cargando && <p className="medico-empty">No tienes citas para esta semana.</p>}
    </div></DashboardLayout>;
}

export default Agenda;
