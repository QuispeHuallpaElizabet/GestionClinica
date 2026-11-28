import Button from '../../Button';
import './CitasBuscar.css';

function CitasBuscar({ fecha, onFechaChange, onLimpiar }) {
    return (
        <div className="citas-buscar">
            <div className="citas-buscar__campo">
                <label htmlFor="filtro-fecha">Buscar por fecha</label>

                <input
                    id="filtro-fecha"
                    type="date"
                    value={fecha}
                    onChange={(e) => onFechaChange(e.target.value)}
                />
            </div>

            <Button
                variant="secondary"
                onClick={onLimpiar}
            >
                Limpiar
            </Button>
        </div>
    );
}

export default CitasBuscar;