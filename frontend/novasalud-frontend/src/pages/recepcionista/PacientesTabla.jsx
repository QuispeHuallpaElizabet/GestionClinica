
function PacientesTabla({ pacientes, hayBusqueda }) {
    return (
        <section className="pacientes-results">
            <h2>Resultados</h2>

            {!hayBusqueda ? (
                <p className="pacientes-empty">
                    Realiza una búsqueda para consultar pacientes.
                </p>
            ) : pacientes.length === 0 ? (
                <p className="pacientes-empty">
                    No se encontraron pacientes.
                </p>
            ) : (
                <div className="pacientes-table-container">
                    <table className="pacientes-table">
                        <thead>
                            <tr>
                                <th>Paciente</th>
                                <th>DNI</th>
                                <th>Correo</th>
                                <th>Teléfono</th>
                                <th>Estado de cuenta</th>
                            </tr>
                        </thead>

                        <tbody>
                            {pacientes.map(paciente => (
                                <tr key={paciente.idPaciente}>
                                    <td>
                                        {paciente.nombres} {paciente.apellidos}
                                    </td>
                                    <td>{paciente.numeroDocumento}</td>
                                    <td>{paciente.correo || '-'}</td>
                                    <td>{paciente.telefono || '-'}</td>
                                    <td>
                                        {paciente.estadoCuenta ?? 'Sin cuenta'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

export default PacientesTabla;
