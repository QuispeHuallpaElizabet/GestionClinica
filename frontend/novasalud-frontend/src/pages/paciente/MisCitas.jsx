import { useEffect, useMemo, useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import FilterSelect from '../../components/common/FilterSelect';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/Button';
import CitaDetalleModal from '../../components/paciente/CitaDetalleModal';
import CitaCancelarDialog from '../../components/paciente/CitaCancelarDialog';
import CitaReprogramarModal from '../../components/paciente/CitaReprogramarModal';
import { listarCitas, cancelarCita } from '../../services/citaService';
import { faltanMasDe24Horas, fechaTexto, horaTexto, inicioCita } from '../../utils/fechas';
import './Paciente.css';

const POR_PAGINA = 8;

const opcionesEstado = [
    { value: 'CONFIRMADA', label: 'Confirmada' },
    { value: 'ATENDIDA', label: 'Atendida' },
    { value: 'CANCELADA', label: 'Cancelada' },
    { value: 'NO_ASISTIO', label: 'No asistió' }
];

function MisCitas() {
    const [citas, setCitas] = useState([]);
    const [estado, setEstado] = useState('');
    const [fecha, setFecha] = useState('');
    const [pagina, setPagina] = useState(1);

    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [citaDetalle, setCitaDetalle] = useState(null);
    const [citaCancelar, setCitaCancelar] = useState(null);
    const [citaReprogramar, setCitaReprogramar] = useState(null);
    const [cancelando, setCancelando] = useState(false);

    async function cargarCitas() {
        setCargando(true);
        setError('');

        try {
            const datos = await listarCitas();
            setCitas(Array.isArray(datos) ? datos : datos?.content ?? []);
        } catch (e) {
            setError(e.message || 'No se pudieron cargar tus citas.');
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => { cargarCitas(); }, []);

    // Primero las citas por venir (la más cercana arriba) y luego las pasadas (la más reciente arriba).
    const filtradas = useMemo(() => {
        const ahora = Date.now();

        return citas
            .filter((cita) => (!estado || cita.estado === estado) && (!fecha || cita.fechaCita === fecha))
            .sort((a, b) => {
                const futuraA = inicioCita(a).getTime() >= ahora;
                const futuraB = inicioCita(b).getTime() >= ahora;

                if (futuraA !== futuraB) return futuraA ? -1 : 1;

                return futuraA ? inicioCita(a) - inicioCita(b) : inicioCita(b) - inicioCita(a);
            });
    }, [citas, estado, fecha]);

    const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
    const visibles = filtradas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

    function cambiarEstado(valor) {
        setEstado(valor);
        setPagina(1);
    }

    function cambiarFecha(valor) {
        setFecha(valor);
        setPagina(1);
    }

    function limpiarFiltros() {
        setEstado('');
        setFecha('');
        setPagina(1);
    }

    async function confirmarCancelacion(motivo) {
        setCancelando(true);
        setError('');
        setMensaje('');

        try {
            await cancelarCita(citaCancelar.id, motivo || 'Cancelada por el paciente');
            setMensaje('Tu cita fue cancelada correctamente.');
            setCitaCancelar(null);
            await cargarCitas();
        } catch (e) {
            setCitaCancelar(null);
            setError(e.message || 'No se pudo cancelar la cita.');
        } finally {
            setCancelando(false);
        }
    }

    async function cuandoSeReprograma(nuevaFecha, nuevaHora) {
        setCitaReprogramar(null);
        setError('');
        setMensaje(`Tu cita fue reprogramada para el ${fechaTexto(nuevaFecha)} a las ${horaTexto(nuevaHora)}.`);
        await cargarCitas();
    }

    const columnas = [
        { key: 'medico', label: 'Médico', render: (c) => `Dr(a). ${c.medico}` },
        { key: 'especialidad', label: 'Especialidad' },
        { key: 'sede', label: 'Sede' },
        { key: 'fechaCita', label: 'Fecha', render: (c) => fechaTexto(c.fechaCita) },
        { key: 'horaCita', label: 'Hora', render: (c) => horaTexto(c.horaCita) },
        { key: 'estado', label: 'Estado', render: (c) => <StatusBadge status={c.estado} /> },
        {
            key: 'acciones',
            label: 'Acciones',
            render: (c) => {
                const confirmada = c.estado === 'CONFIRMADA';
                const dentroDeVentana = confirmada && faltanMasDe24Horas(c);

                return (
                    <div className="paciente-row-actions">
                        <button type="button" className="paciente-text-button" onClick={() => setCitaDetalle(c)}>
                            Ver detalle
                        </button>

                        {dentroDeVentana && (
                            <button
                                type="button"
                                className="paciente-text-button paciente-text-button--danger"
                                onClick={() => setCitaCancelar(c)}
                            >
                                Cancelar
                            </button>
                        )}

                        {dentroDeVentana && !c.fechaHoraLlegada && (
                            <button type="button" className="paciente-text-button" onClick={() => setCitaReprogramar(c)}>
                                Reprogramar
                            </button>
                        )}

                        {confirmada && !dentroDeVentana && (
                            <span className="paciente-hint">Faltan 24 h o menos</span>
                        )}
                    </div>
                );
            }
        }
    ];

    return (
        <DashboardLayout>
            <div className="paciente-page">
                <PageHeader
                    title="Mis citas"
                    description="Consulta, cancela o reprograma tus citas médicas."
                />

                {mensaje && <div className="paciente-alert paciente-alert--success" role="status">{mensaje}</div>}
                {error && <div className="paciente-alert paciente-alert--error" role="alert">{error}</div>}

                <section className="paciente-section">
                    <div className="paciente-filters">
                        <div className="paciente-filters__item">
                            <span>Estado</span>
                            <FilterSelect
                                id="filtro-estado"
                                value={estado}
                                options={opcionesEstado}
                                onChange={cambiarEstado}
                                placeholder="Todos los estados"
                            />
                        </div>

                        <label className="paciente-filters__item">
                            Fecha
                            <input type="date" value={fecha} onChange={(event) => cambiarFecha(event.target.value)} />
                        </label>

                        {(estado || fecha) && (
                            <Button variant="secondary" onClick={limpiarFiltros}>Limpiar</Button>
                        )}
                    </div>

                    <DataTable
                        columns={columnas}
                        data={visibles}
                        loading={cargando}
                        emptyMessage="No tienes citas que coincidan con los filtros."
                    />

                    <Pagination currentPage={pagina} totalPages={totalPaginas} onPageChange={setPagina} />
                </section>

                <CitaDetalleModal cita={citaDetalle} onClose={() => setCitaDetalle(null)} />

                {citaCancelar && (
                    <CitaCancelarDialog
                        key={citaCancelar.id}
                        cita={citaCancelar}
                        loading={cancelando}
                        onConfirm={confirmarCancelacion}
                        onCancel={() => setCitaCancelar(null)}
                    />
                )}

                {citaReprogramar && (
                    <CitaReprogramarModal
                        key={citaReprogramar.id}
                        cita={citaReprogramar}
                        onClose={() => setCitaReprogramar(null)}
                        onReprogramada={cuandoSeReprograma}
                    />
                )}
            </div>
        </DashboardLayout>
    );
}

export default MisCitas;