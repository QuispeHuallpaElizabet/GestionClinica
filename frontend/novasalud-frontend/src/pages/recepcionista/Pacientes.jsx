
import { useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/Button';

import PacienteFormModal from './PacienteFormModal';
import PacientesBuscar from './PacientesBuscar';
import PacientesTabla from './PacientesTabla';

import { buscarPacientes } from '../../services/pacienteService';

import './Pacientes.css';

function Pacientes() {
    const [pacientes, setPacientes] = useState([]);
    const [buscando, setBuscando] = useState(false);
    const [errorBusqueda, setErrorBusqueda] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [mostrarModal, setMostrarModal] = useState(false);
    const [hayBusqueda, setHayBusqueda] = useState(false);

    async function handleBuscar({ dni, nombre }) {
        setErrorBusqueda('');
        setMensaje('');

        if (!dni.trim() && !nombre.trim()) {
            setErrorBusqueda('Ingresa el DNI o el nombre del paciente.');
            return;
        }

        setBuscando(true);

        try {
            const resultados = await buscarPacientes({ dni, nombre });

            setPacientes(resultados);
            setHayBusqueda(true);
        } catch (error) {
            setPacientes([]);
            setHayBusqueda(false);
            setErrorBusqueda(error.message);
        } finally {
            setBuscando(false);
        }
    }

    function handleLimpiar() {
        setPacientes([]);
        setHayBusqueda(false);
        setErrorBusqueda('');
        setMensaje('');
    }

    function handlePacienteRegistrado() {
        setMensaje('Paciente registrado correctamente.');
    }

    return (
        <DashboardLayout>
            <section className="pacientes-page">

                <div className="pacientes-page__heading">
                    <PageHeader
                        title="Gestión de pacientes"
                        description="Busca pacientes y registra nuevos perfiles para la atención en tu sede."
                    />
                </div>

                <div className="pacientes-page__register">
                    <Button onClick={() => setMostrarModal(true)}>
                        + Registrar paciente
                    </Button>
                </div>

                {mensaje && (
                    <div className="pacientes-message">
                        {mensaje}
                    </div>
                )}

                <PacientesBuscar
                    onBuscar={handleBuscar}
                    onLimpiar={handleLimpiar}
                    buscando={buscando}
                />

                {errorBusqueda && (
                    <p className="pacientes-error">
                        {errorBusqueda}
                    </p>
                )}

                <PacientesTabla
                    pacientes={pacientes}
                    hayBusqueda={hayBusqueda}
                />

                <PacienteFormModal
                    open={mostrarModal}
                    onClose={() => setMostrarModal(false)}
                    onRegistrado={handlePacienteRegistrado}
                />

            </section>
        </DashboardLayout>
    );
}

export default Pacientes;
