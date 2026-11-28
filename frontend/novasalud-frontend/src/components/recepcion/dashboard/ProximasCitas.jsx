
import DataTable from '../../common/DataTable';
import StatusBadge from '../../common/StatusBadge';
import EmptyState from '../../common/EmptyState';

import './ProximasCitas.css';

function ProximasCitas({ citas }) {
    const columnas = [
        {
            key: 'horaCita',
            label: 'Hora',
            render: cita => (
                <span className="proximas-citas__hora">
                    {cita.horaCita?.slice(0, 5) || '--:--'}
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
                cita.fechaHoraLlegada != null ? (
                    <span className="proximas-citas__llegada proximas-citas__llegada--si">
                        <span className="proximas-citas__punto" />
                        Llegó
                    </span>
                ) : (
                    <span className="proximas-citas__llegada proximas-citas__llegada--pendiente">
                        <span className="proximas-citas__punto" />
                        Pendiente
                    </span>
                )
            )
        }
    ];

    return (
        <section className="proximas-citas">
            <div className="proximas-citas__header">
                <div>
                    <h2>Citas confirmadas de hoy</h2>
                    <p>
                        Consulta los pacientes y verifica sus llegadas.
                    </p>
                </div>
            </div>

            {citas.length === 0 ? (
                <EmptyState
                    title="No hay citas confirmadas"
                    description="No se encontraron citas confirmadas para hoy."
                />
            ) : (
                <>
                    <div className="proximas-citas__table">
                        <DataTable
                            columns={columnas}
                            data={citas}
                            emptyMessage="No hay citas para mostrar."
                        />
                    </div>

                    <p className="proximas-citas__note">
                        Se muestran hasta 10 citas confirmadas.
                        Para registrar llegadas o gestionar las citas,
                        ingresa al módulo de Citas.
                    </p>
                </>
            )}
        </section>
    );
}

export default ProximasCitas;
