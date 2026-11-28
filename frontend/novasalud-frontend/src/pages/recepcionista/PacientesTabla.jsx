import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';

function PacientesTabla({ pacientes, hayBusqueda, cargando }) {
    const columnas = [
        {
            key: 'paciente',
            label: 'Paciente',
            render: paciente => (
                <span className="pacientes-tabla__nombre">
                    {paciente.nombres} {paciente.apellidos}
                </span>
            )
        },
        {
            key: 'numeroDocumento',
            label: 'DNI'
        },
        {
            key: 'correo',
            label: 'Correo',
            render: paciente => paciente.correo || '-'
        },
        {
            key: 'telefono',
            label: 'Teléfono',
            render: paciente => paciente.telefono || '-'
        },
        {
            key: 'estadoCuenta',
            label: 'Estado de cuenta',
            render: paciente => (
                paciente.estadoCuenta ? (
                    <StatusBadge status={paciente.estadoCuenta} />
                ) : (
                    <span className="pacientes-tabla__sin-cuenta">
                        Sin cuenta
                    </span>
                )
            )
        }
    ];

    return (
        <section className="pacientes-results">

            <div className="pacientes-results__header">
                <div>
                    <h2>
                        {hayBusqueda ? 'Resultados de búsqueda' : 'Pacientes registrados'}
                    </h2>
                    <p>
                        Consulta los datos de los pacientes registrados en tu sede.
                    </p>
                </div>

                {!cargando && (
                    <span className="pacientes-results__count">
                        {pacientes.length} {pacientes.length === 1 ? 'paciente' : 'pacientes'}
                    </span>
                )}
            </div>

            {cargando ? (
                <DataTable
                    columns={columnas}
                    data={[]}
                    loading={true}
                />
            ) : pacientes.length === 0 ? (
                <EmptyState
                    title={hayBusqueda ? 'No se encontraron pacientes' : 'No hay pacientes registrados'}
                    description={
                        hayBusqueda
                            ? 'No hay pacientes que coincidan con tu búsqueda.'
                            : 'Todavía no hay pacientes para mostrar.'
                    }
                />
            ) : (
                <div className="pacientes-results__table">
                    <DataTable
                        columns={columnas}
                        data={pacientes}
                    />
                </div>
            )}

        </section>
    );
}

export default PacientesTabla;
