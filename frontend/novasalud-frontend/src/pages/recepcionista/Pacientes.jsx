import { useEffect, useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/Button';

import PacienteFormModal from '../../components/recepcion/pacientes/PacienteFormModal';
import PacientesBuscar from '../../components/recepcion/pacientes/PacientesBuscar';
import PacientesTabla from '../../components/recepcion/pacientes/PacientesTabla';

import {
    listarPacientes,
    buscarPacientes
} from '../../services/pacienteService';

import './Pacientes.css';

function Pacientes() {
    const [pacientes, setPacientes] = useState([]);
    const [buscando, setBuscando] = useState(false);
    const [errorBusqueda, setErrorBusqueda] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [mostrarModal, setMostrarModal] = useState(false);
    const [hayBusqueda, setHayBusqueda] = useState(false);

    // Cargar todos los pacientes al entrar a la página.
    useEffect(() => {
        cargarPacientes();
    }, []);

    async function cargarPacientes() {
        setBuscando(true);
        setErrorBusqueda('');

        try {
            const resultados = await listarPacientes();
            setPacientes(resultados);
            setHayBusqueda(false);
        } catch (error) {
            setPacientes([]);
            setErrorBusqueda(error.message);
        } finally {
            setBuscando(false);
        }
    }

    // Buscar pacientes por nombre, apellido o DNI.
    async function handleBuscar({ busqueda }) {
        setErrorBusqueda('');
        setMensaje('');

        if (!busqueda.trim()) {
            setErrorBusqueda('Ingresa un nombre, apellido o DNI.');
            return;
        }

        if (busqueda.trim().length < 2) {
            setErrorBusqueda('Ingresa al menos 2 caracteres.');
            return;
        }

        setBuscando(true);

        try {
            const resultados = await buscarPacientes(busqueda.trim());
            setPacientes(resultados);
            setHayBusqueda(true);
        } catch (error) {
            setPacientes([]);
            setHayBusqueda(true);
            setErrorBusqueda(error.message);
        } finally {
            setBuscando(false);
        }
    }

    // Volver a mostrar todos los pacientes.
    function handleLimpiar() {
        setMensaje('');
        setErrorBusqueda('');
        cargarPacientes();
    }

    // Cerrar modal y actualizar el listado después del registro.
    async function handlePacienteRegistrado() {
        setMostrarModal(false);
        setMensaje('Paciente registrado correctamente.');
        await cargarPacientes();
    }

    return (
        <DashboardLayout>
            <section className="pacientes-page">

                <div className="pacientes-page__heading">
                    <PageHeader
                        title="Gestión de pacientes"
                        description="Busca pacientes con atención en tu sede y registra nuevos perfiles."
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
                    cargando={buscando}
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
