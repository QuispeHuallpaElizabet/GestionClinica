import DataTable from './DataTable';
import './DataTablePanel.css';

function DataTablePanel({
    title,
    columns,
    data,
    loading = false,
    emptyTitle,
    emptyMessage
}) {
    return (
        <section className="data-table-panel">
            <header className="data-table-panel__header">
                <h2 className="data-table-panel__title">{title}</h2>
                <span className="data-table-panel__count">
                    {loading ? 'Cargando...' : `${data.length} resultados`}
                </span>
            </header>

            <DataTable
                columns={columns}
                data={data}
                loading={loading}
                emptyTitle={emptyTitle}
                emptyMessage={emptyMessage}
            />
        </section>
    );
}

export default DataTablePanel;
