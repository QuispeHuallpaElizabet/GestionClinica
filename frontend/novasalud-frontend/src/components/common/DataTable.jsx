import Loading from './Loading';
import EmptyState from './EmptyState';
import './DataTable.css';

function DataTable({
    columns = [],
    data = [],
    loading = false,
    emptyMessage = 'No hay registros para mostrar.'
}) {
    if (loading) {
        return <Loading message="Cargando registros..." />;
    }

    if (data.length === 0) {
        return (
            <EmptyState
                title="Sin resultados"
                description={emptyMessage}
            />
        );
    }

    return (
        <div className="data-table-wrapper">
            <table className="data-table">
                <thead>
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                className={`data-table__cell--${column.align || 'left'}`}
                            >
                                {column.label}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {data.map((row, index) => (
                        <tr key={row.id ?? index}>
                            {columns.map((column) => (
                                <td
                                    key={column.key}
                                    className={`data-table__cell--${column.align || 'left'}`}
                                >
                                    {column.render
                                        ? column.render(row)
                                        : row[column.key] ?? '-'}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default DataTable;