import { useState } from 'react';
import TextField from '../../components/TextField';
import Button from '../../components/Button';

function PacientesBuscar({ onBuscar, onLimpiar, buscando }) {
    const [busqueda, setBusqueda] = useState('');

    function handleSubmit(event) {
        event.preventDefault();
        onBuscar({ busqueda });
    }

    function handleLimpiar() {
        setBusqueda('');
        onLimpiar();
    }

    return (
        <section className="pacientes-search">
            <h2>Buscar pacientes</h2>

            <form
                className="pacientes-search__form"
                onSubmit={handleSubmit}
            >
                <TextField
                    id="buscarPaciente"
                    label=""
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                    placeholder="Ingresar nombre, apellido o DNI"
                    disabled={buscando}
                />

                <div className="pacientes-search__actions">
                    <Button type="submit" disabled={buscando || !busqueda.trim()}>
                        {buscando ? 'Buscando...' : 'Buscar'}
                    </Button>

                    <Button
                        type="button"
                        variant="secondary"
                        onClick={handleLimpiar}
                        disabled={buscando}
                    >
                        Limpiar
                    </Button>
                </div>
            </form>
        </section>
    );
}

export default PacientesBuscar;
