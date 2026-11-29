import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import CitaDetalleModal from '../../components/medico/CitaDetalleModal';
import Button from '../../components/Button';
import { listarCitas, cambiarEstadoCita } from '../../services/citaService';
import './Medico.css';

const estados = { CONFIRMADA: 'Confirmada', ATENDIDA: 'Atendida', CANCELADA: 'Cancelada', NO_ASISTIO: 'No asistió' };
const fechaTexto = (fecha) => new Date(`${fecha}T12:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });

function Citas() {
    const [citas, setCitas] = useState([]);
    const [fecha, setFecha] = useState('');
    const [estado, setEstado] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [citaDetalle, setCitaDetalle] = useState(null);
    const [citaAtender, setCitaAtender] = useState(null);
    const [guardando, setGuardando] = useState(false);

    async function cargarCitas() {
        setCargando(true); setError('');
        try {
            const datos = await listarCitas();
            setCitas(Array.isArray(datos) ? datos : datos?.content ?? []);
        } catch (e) { setError(e.message || 'No se pudieron cargar tus citas.'); }
        finally { setCargando(false); }
    }
    useEffect(() => { cargarCitas(); }, []);

    const filtradas = useMemo(() => citas.filter((cita) => {
        const coincideFecha = !fecha || cita.fechaCita === fecha;
        const coincideEstado = !estado || cita.estado === estado;
        const texto = `${cita.paciente || ''} ${cita.pacienteDni || ''} ${cita.especialidad || ''}`.toLocaleLowerCase('es');
        return coincideFecha && coincideEstado && texto.includes(busqueda.toLocaleLowerCase('es'));
    }), [citas, fecha, estado, busqueda]);

    async function confirmarAtencion() {
        if (!citaAtender) return;
        setGuardando(true); setError(''); setMensaje('');
        try {
            await cambiarEstadoCita(citaAtender.id, 'ATENDIDA');
            setMensaje(`La cita de ${citaAtender.paciente} fue marcada como atendida.`);
            setCitaAtender(null);
            await cargarCitas();
        } catch (e) { setError(e.message || 'No se pudo actualizar la cita.'); }
        finally { setGuardando(false); }
    }

    const columnas = [
        { key: 'fechaCita', label: 'Fecha', render: (c) => fechaTexto(c.fechaCita) },
        { key: 'horaCita', label: 'Hora', render: (c) => String(c.horaCita || '').slice(0, 5) },
        { key: 'paciente', label: 'Paciente' },
        { key: 'pacienteDni', label: 'DNI' },
        { key: 'especialidad', label: 'Especialidad' },
        { key: 'estado', label: 'Estado', render: (c) => <StatusBadge status={c.estado} /> },
        { key: 'acciones', label: 'Acciones', render: (c) => <div className="medico-row-actions"><button type="button" className="medico-text-button" onClick={() => setCitaDetalle(c)}>Ver detalle</button>{c.estado === 'CONFIRMADA' && <Button onClick={() => setCitaAtender(c)}>Marcar atendida</Button>}</div> }
    ];

    return <DashboardLayout><div className="medico-page">
        <PageHeader title="Mis citas" description="Consulta tus citas y registra las atenciones realizadas." />
        {mensaje && <div className="medico-alert medico-alert--success" role="status">{mensaje}</div>}
        {error && <div className="medico-alert medico-alert--error" role="alert">{error}</div>}
        <section className="medico-section">
            <div className="medico-filters">
                <label>Buscar paciente<input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Nombre, DNI o especialidad" /></label>
                <label>Fecha<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
                <label>Estado<select value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option>{Object.entries(estados).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}</select></label>
                {(fecha || estado || busqueda) && <Button variant="secondary" onClick={() => { setFecha(''); setEstado(''); setBusqueda(''); }}>Limpiar</Button>}
            </div>
            <DataTable columns={columnas} data={filtradas} loading={cargando} emptyMessage="No hay citas que coincidan con los filtros." />
        </section>
        <CitaDetalleModal cita={citaDetalle} onClose={() => setCitaDetalle(null)} />
        <ConfirmDialog open={Boolean(citaAtender)} title="Marcar cita como atendida" message={citaAtender ? `¿Confirmas que atendiste al paciente ${citaAtender.paciente}?` : ''} confirmText="Sí, marcar atendida" onConfirm={confirmarAtencion} onCancel={() => setCitaAtender(null)} loading={guardando} />
    </div></DashboardLayout>;
}
export default Citas;
