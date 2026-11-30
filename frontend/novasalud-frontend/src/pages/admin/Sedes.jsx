import { useCallback, useEffect, useMemo, useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterSelect from '../../components/common/FilterSelect';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/Button';

import SedeFormModal from '../../components/admin/SedeFormModal';
import AdminAlert from './AdminAlert';

import { listarSedes, cambiarEstadoSede } from '../../services/sedeService';
import { OPCIONES_ESTADO, coincide, paginar, comoLista } from './adminUtils';

import './Admin.css';

function Sedes() {
    const [sedes, setSedes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [pagina, setPagina] = useState(1);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [sedeEditar, setSedeEditar] = useState(null);
    const [sedeEstado, setSedeEstado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');

        try {
            setSedes(comoLista(await listarSedes()));
        } catch (err) {
            setError(err.message || 'No se pudieron cargar las sedes.');
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    const filtradas = useMemo(() => sedes.filter(sede =>
        coincide(busqueda, sede.nombre, sede.direccion)
        && (!filtroEstado || sede.estado === filtroEstado)
    ), [sedes, busqueda, filtroEstado]);

    const { items, pagina: paginaActual, totalPaginas } = paginar(filtradas, pagina);

    function abrirRegistro() {
        setSedeEditar(null);
        setModalAbierto(true);
    }

    function abrirEdicion(sede) {
        setSedeEditar(sede);
        setModalAbierto(true);
    }

    function handleGuardado(texto) {
        setModalAbierto(false);
        setSedeEditar(null);
        setMensaje(texto);
        cargar();
    }

    async function confirmarCambioEstado() {
        const activar = sedeEstado.estado !== 'ACTIVO';
        setProcesando(true);
        setError('');

        try {
            await cambiarEstadoSede(sedeEstado.idSede, activar);
            setMensaje(`Sede ${activar ? 'activada' : 'desactivada'} correctamente.`);
            cargar();
        } catch (err) {
            setError(err.message || 'No se pudo cambiar el estado de la sede.');
        } finally {
            setProcesando(false);
            setSedeEstado(null);
        }
    }

    const columnas = [
        {
            key: 'nombre',
            label: 'Nombre',
            render: sede => <span className="admin-cell__primary">{sede.nombre}</span>
        },
        { key: 'direccion', label: 'Dirección' },
        { key: 'telefono', label: 'Teléfono' },
        {
            key: 'estado',
            label: 'Estado',
            render: sede => <StatusBadge status={sede.estado} />
        },
        {
            key: 'acciones',
            label: 'Acciones',
            render: sede => (
                <div className="admin-actions">
                    <button type="button" className="admin-action" onClick={() => abrirEdicion(sede)}>
                        Editar
                    </button>

                    {sede.estado === 'ACTIVO' ? (
                        <button
                            type="button"
                            className="admin-action admin-action--danger"
                            onClick={() => setSedeEstado(sede)}
                        >
                            Desactivar
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="admin-action admin-action--success"
                            onClick={() => setSedeEstado(sede)}
                        >
                            Activar
                        </button>
                    )}
                </div>
            )
        }
    ];

    return (
        <DashboardLayout>
            <div className="admin-page">
                <PageHeader
                    title="Sedes"
                    description="Administra las sedes de la clínica y controla su disponibilidad."
                    action={<Button onClick={abrirRegistro}>+ Registrar sede</Button>}
                />

                <AdminAlert tipo="success" onClose={() => setMensaje('')}>{mensaje}</AdminAlert>
                <AdminAlert tipo="error" onClose={() => setError('')}>{error}</AdminAlert>

                <section className="admin-panel">
                    <div className="admin-panel__header">
                        <div>
                            <h2>Sedes registradas</h2>
                            <p>Busca por nombre o dirección.</p>
                        </div>
                        {!cargando && (
                            <span className="admin-panel__count">
                                {filtradas.length} {filtradas.length === 1 ? 'sede' : 'sedes'}
                            </span>
                        )}
                    </div>

                    <div className="admin-toolbar" style={{ '--filtros': 1 }}>
                        <SearchBar
                            value={busqueda}
                            onChange={valor => { setBusqueda(valor); setPagina(1); }}
                            placeholder="Buscar por nombre o dirección"
                        />
                        <FilterSelect
                            id="filtro-estado-sede"
                            value={filtroEstado}
                            options={OPCIONES_ESTADO}
                            onChange={valor => { setFiltroEstado(valor); setPagina(1); }}
                            placeholder="Todos los estados"
                        />
                    </div>

                    <div className="admin-panel__table">
                        <DataTable
                            columns={columnas}
                            data={items}
                            loading={cargando}
                            emptyMessage="No hay sedes que coincidan con la búsqueda."
                        />
                    </div>

                    <Pagination currentPage={paginaActual} totalPages={totalPaginas} onPageChange={setPagina} />
                </section>

                <SedeFormModal
                    open={modalAbierto}
                    sede={sedeEditar}
                    onClose={() => setModalAbierto(false)}
                    onGuardado={handleGuardado}
                />

                <ConfirmDialog
                    open={Boolean(sedeEstado)}
                    title={sedeEstado?.estado === 'ACTIVO' ? 'Desactivar sede' : 'Activar sede'}
                    message={
                        sedeEstado?.estado === 'ACTIVO'
                            ? `¿Desactivar la sede "${sedeEstado?.nombre}"? Dejará de estar disponible para nuevas reservas y asignaciones.`
                            : `¿Activar la sede "${sedeEstado?.nombre}"? Volverá a estar disponible.`
                    }
                    confirmText={sedeEstado?.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'}
                    onConfirm={confirmarCambioEstado}
                    onCancel={() => setSedeEstado(null)}
                    loading={procesando}
                />
            </div>
        </DashboardLayout>
    );
}

export default Sedes;
