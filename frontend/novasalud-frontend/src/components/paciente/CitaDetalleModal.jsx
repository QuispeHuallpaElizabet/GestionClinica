import { useEffect, useState } from 'react';

import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import Loading from '../common/Loading';
import { obtenerHistorialCita } from '../../services/citaService';
import { fechaLarga, fechaTexto, horaTexto } from '../../utils/fechas';

const accionesHistorial = {
    CREADA: 'Cita registrada',
    REPROGRAMADA: 'Cita reprogramada',
    CANCELADA: 'Cita cancelada',
    LLEGADA_REGISTRADA: 'Llegada registrada',
    NO_ASISTIO: 'Marcada como no asistió',
    CAMBIO_ESTADO: 'Cambio de estado'
};

function detalleHistorial(registro) {
    if (registro.accion === 'REPROGRAMADA' && registro.fechaAnterior && registro.fechaNueva) {
        return `De ${fechaTexto(registro.fechaAnterior)} ${horaTexto(registro.horaAnterior)} a ${fechaTexto(registro.fechaNueva)} ${horaTexto(registro.horaNueva)}`;
    }

    return registro.estadoNuevo ? `Estado: ${registro.estadoNuevo}` : '';
}

function CitaDetalleModal({ cita, onClose }) {
    const [historial, setHistorial] = useState([]);
    const [cargando, setCargando] = useState(false);

    useEffect(() => {
        if (!cita) return;

        let activo = true;
        setCargando(true);

        obtenerHistorialCita(cita.id)
            .then((datos) => { if (activo) setHistorial(Array.isArray(datos) ? datos : []); })
            .catch(() => { if (activo) setHistorial([]); })
            .finally(() => { if (activo) setCargando(false); });

        return () => { activo = false; };
    }, [cita]);

    if (!cita) return null;

    return (
        <Modal open onClose={onClose} title="Detalle de la cita" size="medium">
            <dl className="paciente-detail">
                <div><dt>Médico</dt><dd>Dr(a). {cita.medico}</dd></div>
                <div><dt>Especialidad</dt><dd>{cita.especialidad}</dd></div>
                <div><dt>Sede</dt><dd>{cita.sede}</dd></div>
                <div><dt>Estado</dt><dd><StatusBadge status={cita.estado} /></dd></div>
                <div><dt>Fecha</dt><dd>{fechaLarga(cita.fechaCita)}</dd></div>
                <div><dt>Hora</dt><dd>{horaTexto(cita.horaCita)}</dd></div>
                {cita.fechaHoraLlegada && (
                    <div>
                        <dt>Llegada registrada</dt>
                        <dd>
                            {new Date(cita.fechaHoraLlegada).toLocaleString('es-PE', {
                                timeZone: 'America/Lima'
                            })}
                        </dd>
                    </div>
                )}
            </dl>

            <h3 className="paciente-historial-titulo">Historial de la cita</h3>

            {cargando ? (
                <Loading message="Cargando historial..." />
            ) : historial.length ? (
                <ul className="paciente-history">
                    {historial.map((registro) => (
                        <li key={registro.id}>
                            <strong>{accionesHistorial[registro.accion] || registro.accion}</strong>
                            <span>
                                {new Date(registro.fechaHora).toLocaleString('es-PE')}
                                {detalleHistorial(registro) && ` · ${detalleHistorial(registro)}`}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="paciente-hint">Esta cita todavía no tiene movimientos registrados.</p>
            )}
        </Modal>
    );
}

export default CitaDetalleModal;