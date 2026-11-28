
import { useState } from 'react';

import TextField from '../../components/TextField';
import Button from '../../components/Button';

function PacientesBuscar({ onBuscar, onLimpiar, buscando }) {
    const [dni, setDni] = useState('');
    const [nombre, setNombre] = useState('');

    function handleSubmit(event) {
        event.preventDefault();
        onBuscar({ dni, nombre });
    }

    function handleLimpiar() {
        setDni('');
        setNombre('');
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
                    id="buscarDni"
                    label="DNI"
                    value={dni}
                    onChange={event => setDni(event.target.value)}
                    placeholder="Ingresar DNI"
                />

                <TextField
                    id="buscarNombre"
                    label="Nombre"
                    value={nombre}
                    onChange={event => setNombre(event.target.value)}
                    placeholder="Ingresar nombre o apellido"
                />

                <div className="pacientes-search__actions">
                    <Button type="submit" disabled={buscando}>
                        {buscando ? 'Buscando...' : 'Buscar'}
                    </Button>

                    <Button
                        type="button"
                        variant="secondary"
                        onClick={handleLimpiar}
                    >
                        Limpiar
                    </Button>
                </div>
            </form>
        </section>
    );
}

export default PacientesBuscar;
