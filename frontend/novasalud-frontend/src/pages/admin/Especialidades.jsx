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

import EspecialidadFormModal from '../../components/admin/EspecialidadFormModal';
import AdminAlert from './AdminAlert';

import {
    listarEspecialidades,
    cambiarEstadoEspecialidad
} from '../../services/especialidadService';
import { OPCIONES_ESTADO, coincide, paginar, comoLista } from './adminUtils';

import './Admin.css';

function Especialidades() {
    const [especialidades, setEspecialidades] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [busqueda, setBusqueda] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [pagina, setPagina] = useState(1);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [especialidadEditar, setEspecialidadEditar] = useState(null);
    const [especialidadEstado, setEspecialidadEstado] = useState(null);
    const [procesando, setProcesando] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');

        try {
            setEspecialidades(comoLista(await listarEspecialidades()));
        } catch (err) {
            setError(err.message || 'No se pudieron cargar las especialidades.');
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    const filtradas = useMemo(() => especialidades.filter(e =>
        coincide(busqueda, e.nombre)
        && (!filtroEstado || e.estado === filtroEstado)
    ), [especialidades, busqueda, filtroEstado]);

    const { items, pagina: paginaActual, totalPaginas } = paginar(filtradas, pagina);

    function abrirRegistro() {
        setEspecialidadEditar(null);
        setModalAbierto(true);
    }

    function abrirEdicion(especialidad) {
        setEspecialidadEditar(especialidad);
        setModalAbierto(true);
    }

    function handleGuardado(texto) {
        setModalAbierto(false);
        setEspecialidadEditar(null);
        setMensaje(texto);
        cargar();
    }

    async function confirmarCambioEstado() {
        const activar = especialidadEstado.estado !== 'ACTIVO';
        setProcesando(true);
        setError('');

        try {
            await cambiarEstadoEspecialidad(especialidadEstado.idEspecialidad, activar);
            setMensaje(`Especialidad ${activar ? 'activada' : 'desactivada'} correctamente.`);
            cargar();
        } catch (err) {
            setError(err.message || 'No se pudo cambiar el estado de la especialidad.');
        } finally {
            setProcesando(false);
            setEspecialidadEstado(null);
        }
    }

    const columnas = [
        {
            key: 'nombre',
            label: 'Nombre',
            render: e => <span className="admin-cell__primary">{e.nombre}</span>
        },
        {
            key: 'descripcion',
            label: 'Descripción',
            render: e => e.descripcion || <span className="admin-cell__muted">Sin descripción</span>
        },
        {
            key: 'duracionCitaMin',
            label: 'Duración (min)',
            align: 'center',
            render: e => `${e.duracionCitaMin} min`
        },
        {
            key: 'estado',
            label: 'Estado',
            render: e => <StatusBadge status={e.estado} />
        },
        {
            key: 'acciones',
            label: 'Acciones',
            render: e => {
                const activa = e.estado === 'ACTIVO';
                return (
                    <div className="admin-actions">
                        <button type="button" className="admin-action" onClick={() => abrirEdicion(e)}>
                            Editar
                        </button>
                        <button
                            type="button"
                            className={`admin-action ${activa ? 'admin-action--danger' : 'admin-action--success'}`}
                            onClick={() => setEspecialidadEstado(e)}
                        >
                            {activa ? 'Desactivar' : 'Activar'}
                        </button>
                    </div>
                );
            }
        }
    ];

    const activa = especialidadEstado?.estado === 'ACTIVO';

    return (
        <DashboardLayout>
            <div className="admin-page">
                <PageHeader
                    title="Especialidades"
                    description="Define las especialidades médicas y la duración de sus citas."
                    action={<Button onClick={abrirRegistro}>+ Registrar especialidad</Button>}
                />

                <AdminAlert tipo="success" onClose={() => setMensaje('')}>{mensaje}</AdminAlert>
                <AdminAlert tipo="error" onClose={() => setError('')}>{error}</AdminAlert>

                <section className="admin-panel">
                    <div className="admin-panel__header">
                        <div>
                            <h2>Especialidades registradas</h2>
                            <p>La duración debe ser múltiplo de 15 minutos.</p>
                        </div>
                        {!cargando && (
                            <span className="admin-panel__count">
                                {filtradas.length} {filtradas.length === 1 ? 'especialidad' : 'especialidades'}
                            </span>
                        )}
                    </div>

                    <div className="admin-toolbar" style={{ '--filtros': 1 }}>
                        <SearchBar
                            value={busqueda}
                            onChange={valor => { setBusqueda(valor); setPagina(1); }}
                            placeholder="Buscar por nombre"
                        />
                        <FilterSelect
                            id="filtro-estado-especialidad"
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
                            emptyMessage="No hay especialidades que coincidan con la búsqueda."
                        />
                    </div>

                    <Pagination currentPage={paginaActual} totalPages={totalPaginas} onPageChange={setPagina} />
                </section>

                <EspecialidadFormModal
                    open={modalAbierto}
                    especialidad={especialidadEditar}
                    onClose={() => setModalAbierto(false)}
                    onGuardado={handleGuardado}
                />

                <ConfirmDialog
                    open={Boolean(especialidadEstado)}
                    title={activa ? 'Desactivar especialidad' : 'Activar especialidad'}
                    message={
                        activa
                            ? `¿Desactivar "${especialidadEstado?.nombre}"? No estará disponible para nuevas reservas.`
                            : `¿Activar "${especialidadEstado?.nombre}"? Volverá a estar disponible para reservas.`
                    }
                    confirmText={activa ? 'Desactivar' : 'Activar'}
                    onConfirm={confirmarCambioEstado}
                    onCancel={() => setEspecialidadEstado(null)}
                    loading={procesando}
                />
            </div>
        </DashboardLayout>
    );
}

export default Especialidades;
