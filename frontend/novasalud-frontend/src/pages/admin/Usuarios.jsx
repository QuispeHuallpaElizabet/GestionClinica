import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import SearchBar from '../../components/common/SearchBar';
import FilterSelect from '../../components/common/FilterSelect';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/Button';

import MedicoFormModal from '../../components/admin/MedicoFormModal';
import RecepcionistaFormModal from '../../components/admin/RecepcionistaFormModal';
import UsuarioEditarModal from '../../components/admin/UsuarioEditarModal';
import AdminAlert from './AdminAlert';

import { listarUsuarios, cambiarEstadoUsuario } from '../../services/usuarioService';
import { listarMedicos } from '../../services/medicoService';
import { listarSedes } from '../../services/sedeService';
import { listarEspecialidades } from '../../services/especialidadService';
import { useAuth } from '../../context/AuthContext';
import {
    ETIQUETAS_ROL,
    OPCIONES_ESTADO,
    coincide,
    paginar,
    comoLista
} from './adminUtils';

import './Admin.css';

const OPCIONES_ROL = Object.entries(ETIQUETAS_ROL).map(([value, label]) => ({ value, label }));

function Usuarios() {
    const { usuario: usuarioActual } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();

    const [usuarios, setUsuarios] = useState([]);
    const [sedes, setSedes] = useState([]);
    const [especialidades, setEspecialidades] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [busqueda, setBusqueda] = useState('');
    const [filtroRol, setFiltroRol] = useState('');
    const [filtroEstado, setFiltroEstado] = useState('');
    const [pagina, setPagina] = useState(1);

    const [modal, setModal] = useState(() => searchParams.get('registrar') || null);
    const [usuarioEditar, setUsuarioEditar] = useState(null);
    const [usuarioEstado, setUsuarioEstado] = useState(null);
    const [cambiandoEstado, setCambiandoEstado] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');

        try {
            const [listaUsuarios, medicos, listaSedes, listaEspecialidades] = await Promise.all([
                listarUsuarios(),
                listarMedicos().catch(() => []),
                listarSedes().catch(() => []),
                listarEspecialidades().catch(() => [])
            ]);

            // Vincula cada usuario médico con su perfil profesional.
            const medicosPorUsuario = new Map(
                comoLista(medicos).map(medico => [medico.idUsuario, medico])
            );

            setUsuarios(listaUsuarios.map(u => {
                const medico = u.rol === 'MEDICO' ? medicosPorUsuario.get(u.idUsuario) : null;
                return medico ? { ...u, medico, sede: medico.sede, especialidad: medico.especialidad } : u;
            }));
            setSedes(comoLista(listaSedes));
            setEspecialidades(comoLista(listaEspecialidades));
        } catch (err) {
            setError(err.message || 'No se pudieron cargar los usuarios.');
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    // Limpia el parámetro ?registrar= una vez abierto el modal.
    useEffect(() => {
        if (searchParams.get('registrar')) {
            setSearchParams({}, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    const filtrados = useMemo(() => usuarios.filter(u =>
        coincide(busqueda, `${u.nombres} ${u.apellidos}`, u.dni, u.correo)
        && (!filtroRol || u.rol === filtroRol)
        && (!filtroEstado || u.estado === filtroEstado)
    ), [usuarios, busqueda, filtroRol, filtroEstado]);

    const { items, pagina: paginaActual, totalPaginas } = paginar(filtrados, pagina);

    function actualizarFiltro(setter) {
        return valor => {
            setter(valor);
            setPagina(1);
        };
    }

    function handleGuardado(texto) {
        setModal(null);
        setUsuarioEditar(null);
        setMensaje(texto);
        cargar();
    }

    function esUsuarioActual(u) {
        return u.idUsuario && u.idUsuario === usuarioActual?.idUsuario;
    }

    async function confirmarCambioEstado() {
        const u = usuarioEstado;
        const activar = u.estado !== 'ACTIVO';

        setCambiandoEstado(true);
        setError('');

        try {
            await cambiarEstadoUsuario(u.idUsuario, activar);

            setMensaje(`Cuenta ${activar ? 'activada' : 'desactivada'} correctamente.`);
            setUsuarioEstado(null);
            cargar();
        } catch (err) {
            setError(err.message || 'No se pudo cambiar el estado de la cuenta.');
            setUsuarioEstado(null);
        } finally {
            setCambiandoEstado(false);
        }
    }

    const columnas = [
        {
            key: 'nombre',
            label: 'Nombre',
            render: u => (
                <>
                    <span className="admin-cell__primary">{u.nombres} {u.apellidos}</span>
                    {u.medico && (
                        <span className="admin-cell__secondary">
                            {u.especialidad} · {u.sede}
                        </span>
                    )}
                </>
            )
        },
        { key: 'dni', label: 'DNI' },
        { key: 'correo', label: 'Correo' },
        {
            key: 'rol',
            label: 'Rol',
            render: u => <span className="admin-role">{ETIQUETAS_ROL[u.rol] || u.rol}</span>
        },
        {
            key: 'estado',
            label: 'Estado',
            render: u => u.estado ? <StatusBadge status={u.estado} /> : <span className="admin-cell__muted">-</span>
        },
        {
            key: 'acciones',
            label: 'Acciones',
            render: u => {
                const activo = u.estado === 'ACTIVO';
                const propio = esUsuarioActual(u);

                return (
                    <div className="admin-actions">
                        <button
                            type="button"
                            className="admin-action"
                            onClick={() => setUsuarioEditar(u)}
                            disabled={!u.idUsuario}
                        >
                            Editar
                        </button>

                        <button
                            type="button"
                            className={`admin-action ${activo ? 'admin-action--danger' : 'admin-action--success'}`}
                            onClick={() => setUsuarioEstado(u)}
                            disabled={propio || !u.idUsuario}
                            title={propio ? 'No puedes desactivar tu propia cuenta' : undefined}
                        >
                            {activo ? 'Desactivar' : 'Activar'}
                        </button>
                    </div>
                );
            }
        }
    ];

    return (
        <DashboardLayout>
            <div className="admin-page">
                <PageHeader
                    title="Usuarios"
                    description="Gestiona las cuentas de médicos, recepcionistas, pacientes y administradores."
                    action={
                        <div className="admin-page__header-actions">
                            <Button onClick={() => setModal('medico')}>+ Registrar médico</Button>
                            <Button onClick={() => setModal('recepcionista')}>+ Registrar recepcionista</Button>
                        </div>
                    }
                />

                <AdminAlert tipo="success" onClose={() => setMensaje('')}>{mensaje}</AdminAlert>
                <AdminAlert tipo="error" onClose={() => setError('')}>{error}</AdminAlert>

                <section className="admin-panel">
                    <div className="admin-panel__header">
                        <div>
                            <h2>Usuarios registrados</h2>
                            <p>Busca por nombre, DNI o correo y filtra por rol o estado de cuenta.</p>
                        </div>
                        {!cargando && (
                            <span className="admin-panel__count">
                                {filtrados.length} {filtrados.length === 1 ? 'usuario' : 'usuarios'}
                            </span>
                        )}
                    </div>

                    <div className="admin-toolbar">
                        <SearchBar
                            value={busqueda}
                            onChange={actualizarFiltro(setBusqueda)}
                            placeholder="Buscar por nombre, DNI o correo"
                        />
                        <FilterSelect
                            id="filtro-rol"
                            value={filtroRol}
                            options={OPCIONES_ROL}
                            onChange={actualizarFiltro(setFiltroRol)}
                            placeholder="Todos los roles"
                        />
                        <FilterSelect
                            id="filtro-estado"
                            value={filtroEstado}
                            options={OPCIONES_ESTADO}
                            onChange={actualizarFiltro(setFiltroEstado)}
                            placeholder="Todos los estados"
                        />
                    </div>

                    <div className="admin-panel__table">
                        <DataTable
                            columns={columnas}
                            data={items}
                            loading={cargando}
                            emptyMessage="No hay usuarios que coincidan con los filtros."
                        />
                    </div>

                    <Pagination
                        currentPage={paginaActual}
                        totalPages={totalPaginas}
                        onPageChange={setPagina}
                    />
                </section>

                <MedicoFormModal
                    open={modal === 'medico'}
                    onClose={() => setModal(null)}
                    onGuardado={handleGuardado}
                    sedes={sedes}
                    especialidades={especialidades}
                />

                <RecepcionistaFormModal
                    open={modal === 'recepcionista'}
                    onClose={() => setModal(null)}
                    onGuardado={handleGuardado}
                    sedes={sedes}
                />

                <UsuarioEditarModal
                    open={Boolean(usuarioEditar)}
                    usuario={usuarioEditar}
                    onClose={() => setUsuarioEditar(null)}
                    onGuardado={handleGuardado}
                    sedes={sedes}
                    especialidades={especialidades}
                />

                <ConfirmDialog
                    open={Boolean(usuarioEstado)}
                    title={usuarioEstado?.estado === 'ACTIVO' ? 'Desactivar cuenta' : 'Activar cuenta'}
                    message={
                        usuarioEstado?.estado === 'ACTIVO'
                            ? `¿Desactivar la cuenta de ${usuarioEstado?.nombres} ${usuarioEstado?.apellidos}? No podrá iniciar sesión, pero se conservará su historial.`
                            : `¿Activar la cuenta de ${usuarioEstado?.nombres} ${usuarioEstado?.apellidos}? Podrá volver a iniciar sesión.`
                    }
                    confirmText={usuarioEstado?.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'}
                    onConfirm={confirmarCambioEstado}
                    onCancel={() => setUsuarioEstado(null)}
                    loading={cambiandoEstado}
                />
            </div>
        </DashboardLayout>
    );
}

export default Usuarios;
