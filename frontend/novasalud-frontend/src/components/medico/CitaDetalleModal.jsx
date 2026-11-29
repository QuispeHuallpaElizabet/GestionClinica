import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';

function CitaDetalleModal({ cita, onClose }) {
    if (!cita) return null;
    const fecha = new Date(`${cita.fechaCita}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return <Modal open={Boolean(cita)} onClose={onClose} title="Detalle de la cita" size="medium">
        <dl className="medico-detail">
            <div><dt>Paciente</dt><dd>{cita.paciente}</dd></div>
            <div><dt>DNI</dt><dd>{cita.pacienteDni || 'No registrado'}</dd></div>
            <div><dt>Fecha</dt><dd>{fecha}</dd></div>
            <div><dt>Hora</dt><dd>{String(cita.horaCita || '').slice(0, 5)}</dd></div>
            <div><dt>Especialidad</dt><dd>{cita.especialidad}</dd></div>
            <div><dt>Sede</dt><dd>{cita.sede}</dd></div>
            <div><dt>Estado</dt><dd><StatusBadge status={cita.estado} /></dd></div>
            {cita.fechaHoraLlegada && <div><dt>Llegada registrada</dt><dd>{new Date(cita.fechaHoraLlegada).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</dd></div>}
        </dl>
    </Modal>;
}
export default CitaDetalleModal;
