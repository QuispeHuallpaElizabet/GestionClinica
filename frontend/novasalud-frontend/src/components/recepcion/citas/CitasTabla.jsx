import DataTable from '../../common/DataTable';
import StatusBadge from '../../common/StatusBadge';
import EmptyState from '../../common/EmptyState';

import './CitasTabla.css';

function CitasTabla({
    citas,
    cargando,
    onRegistrarLlegada,
    onReprogramar,
    onCancelar,
    onMarcarNoAsistio
}) {
    function formatoHora(hora) {
        return hora ? hora.slice(0, 5) : '-';
    }

    function puedeReprogramar(cita) {
        return cita.estado === 'CONFIRMADA'
            && !cita.fechaHoraLlegada;
    }

    function puedeRegistrarLlegada(cita) {
        return cita.estado === 'CONFIRMADA'
            && !cita.fechaHoraLlegada;
    }

    function puedeMarcarInasistencia(cita) {
        return cita.estado === 'CONFIRMADA'
            && !cita.fechaHoraLlegada;
    }

    function puedeCancelar(cita) {
        return cita.estado === 'CONFIRMADA';
    }

    const columnas = [
        {
            key: 'fechaCita',
            label: 'Fecha',
            render: cita => {
                if (!cita.fechaCita) return '-';

                const [anio, mes, dia] = cita.fechaCita.split('-');
                return `${dia}/${mes}/${anio}`;
            }
        },
        {
            key: 'horaCita',
            label: 'Hora',
            render: cita => (
                <span className="citas-tabla__hora">
                    {formatoHora(cita.horaCita)}
                </span>
            )
        },
        {
            key: 'paciente',
            label: 'Paciente'
        },
        {
            key: 'pacienteDni',
            label: 'DNI'
        },
        {
            key: 'medico',
            label: 'Médico'
        },
        {
            key: 'especialidad',
            label: 'Especialidad'
        },
        {
            key: 'estado',
            label: 'Estado',
            render: cita => (
                <StatusBadge status={cita.estado} />
            )
        },
        {
            key: 'llegada',
            label: 'Llegada',
            render: cita => (
                <span className={
                    cita.fechaHoraLlegada
                        ? 'citas-tabla__llegada citas-tabla__llegada--registrada'
                        : 'citas-tabla__llegada citas-tabla__llegada--pendiente'
                }>
                    <span className="citas-tabla__punto" />
                    {cita.fechaHoraLlegada ? 'Llegó' : 'Pendiente'}
                </span>
            )
        },
        {
            key: 'acciones',
            label: 'Acciones',
            render: cita => (
                <div className="citas-tabla__acciones">
                    {puedeRegistrarLlegada(cita) && (
                        <button
                            type="button"
                            onClick={() => onRegistrarLlegada(cita)}
                        >
                            Registrar llegada
                        </button>
                    )}

                    {puedeReprogramar(cita) && (
                        <button
                            type="button"
                            onClick={() => onReprogramar(cita)}
                        >
                            Reprogramar
                        </button>
                    )}

                    {puedeCancelar(cita) && (
                        <button
                            type="button"
                            className="citas-tabla__accion--danger"
                            onClick={() => onCancelar(cita)}
                        >
                            Cancelar
                        </button>
                    )}

                    {puedeMarcarInasistencia(cita) && (
                        <button
                            type="button"
                            className="citas-tabla__accion--warning"
                            onClick={() => onMarcarNoAsistio(cita)}
                        >
                            No asistió
                        </button>
                    )}
                </div>
            )
        }
    ];

    return (
        <section className="citas-tabla-container">
            <div className="citas-tabla__header">
                <div>
                    <h2>Citas registradas</h2>
                    <p>Consulta las citas y gestiona las acciones correspondientes.</p>
                </div>

                {!cargando && (
                    <span className="citas-tabla__count">
                        {citas.length} {citas.length === 1 ? 'resultado' : 'resultados'}
                    </span>
                )}
            </div>

            {cargando ? (
                <DataTable
                    columns={columnas}
                    data={[]}
                    loading={true}
                    emptyMessage="Cargando citas..."
                />
            ) : citas.length === 0 ? (
                <EmptyState
                    title="No hay citas registradas"
                    description="No se encontraron citas para la fecha seleccionada."
                />
            ) : (
                <div className="citas-tabla__contenido">
                    <DataTable
                        columns={columnas}
                        data={citas}
                        loading={false}
                        emptyMessage="No hay citas para mostrar."
                    />
                </div>
            )}
        </section>
    );
}

export default CitasTabla;