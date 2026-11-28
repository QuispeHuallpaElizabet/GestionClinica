import './ResumenCitas.css';

function ResumenCitas({ resumen }) {
    const tarjetas = [
        {
            id: 'total',
            titulo: 'Citas de hoy',
            cantidad: resumen.total,
            descripcion: 'Total de citas registradas',
            estilo: 'total'
        },
        {
            id: 'llegadas',
            titulo: 'Llegadas registradas',
            cantidad: resumen.llegadas,
            descripcion: 'Pacientes que ya llegaron',
            estilo: 'success'
        },
        {
            id: 'pendientes',
            titulo: 'Pendientes de llegada',
            cantidad: resumen.pendientes,
            descripcion: 'Citas confirmadas sin llegada',
            estilo: 'warning'
        }
    ];

    return (
        <section className="resumen-citas">
            <div className="resumen-citas__header">
                <div>
                    <h2>Resumen del día</h2>
                    <p>Estado de las citas programadas para hoy.</p>
                </div>
            </div>

            <div className="resumen-citas__grid">
                {tarjetas.map(tarjeta => (
                    <article
                        key={tarjeta.id}
                        className={`resumen-citas__card resumen-citas__card--${tarjeta.estilo}`}
                    >
                        <span className="resumen-citas__label">
                            {tarjeta.titulo}
                        </span>

                        <strong className="resumen-citas__number">
                            {tarjeta.cantidad}
                        </strong>

                        <span className="resumen-citas__description">
                            {tarjeta.descripcion}
                        </span>
                    </article>
                ))}
            </div>
        </section>
    );
}

export default ResumenCitas;