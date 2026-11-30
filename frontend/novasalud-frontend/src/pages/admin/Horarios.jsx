import { useCallback, useEffect, useMemo, useState } from 'react';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import FilterSelect from '../../components/common/FilterSelect';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/Button';

import HorarioFormModal from '../../components/admin/HorarioFormModal';
import { aMinutos, formatearHora, DIAS_SEMANA } from '../../components/admin/useFormulario';
import AdminAlert from './AdminAlert';

import { listarMedicos } from '../../services/medicoService';
import { listarSedes } from '../../services/sedeService';
import { listarHorarios, cambiarEstadoHorario } from '../../services/horarioService';
import { paginar, comoLista } from './adminUtils';

import './Admin.css';

const NOMBRE_DIA = Object.fromEntries(DIAS_SEMANA.map(d => [d.value, d.label]));

function Horarios() {
    const [horarios, setHorarios] = useState([]);
    const [medicos, setMedicos] = useState([]);
    const [sedes, setSedes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    const [filtroMedico, setFiltroMedico] = useState('');
    const [filtroSede, setFiltroSede] = useState('');
    const [filtroDia, setFiltroDia] = useState('');
    const [mostrarInactivos, setMostrarInactivos] = useState(false);
    const [pagina, setPagina] = useState(1);

    const [modalAbierto, setModalAbierto] = useState(false);
    const [horarioEditar, setHorarioEditar] = useState(null);
    const [horarioEliminar, setHorarioEliminar] = useState(null);
    const [procesando, setProcesando] = useState(false);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError('');

        try {
            const [listaMedicos, listaSedes, listaHorarios] = await Promise.all([
                listarMedicos(),
                listarSedes().catch(() => []),
                listarHorarios()
            ]);

            const medicosLista = comoLista(listaMedicos);
            setMedicos(medicosLista);
            setSedes(comoLista(listaSedes));
            setHorarios(comoLista(listaHorarios));
        } catch (err) {
            setError(err.message || 'No se pudieron cargar los horarios.');
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    const medicosPorId = useMemo(
        () => new Map(medicos.map(m => [m.idMedico, m])),
        [medicos]
    );

    // Enriquecemos cada horario con la especialidad y la sede del médico.
    const filas = useMemo(() => horarios
        .map(h => {
            const medico = medicosPorId.get(h.medicoId);
            return {
                ...h,
                id: h.idHorario,
                medicoNombre: medico ? `${medico.nombres} ${medico.apellidos}` : h.medico,
                especialidad: medico?.especialidad || '-',
                sede: medico?.sede || '-',
                sedeId: medico?.sedeId
            };
        })
        .filter(h =>
            (mostrarInactivos || h.estado === 'ACTIVO')
            && (!filtroMedico || String(h.medicoId) === filtroMedico)
            && (!filtroSede || String(h.sedeId) === filtroSede)
            && (!filtroDia || String(h.diaSemana) === filtroDia)
        )
        .sort((a, b) =>
            a.medicoNombre.localeCompare(b.medicoNombre)
            || a.diaSemana - b.diaSemana
            || aMinutos(a.horaInicio) - aMinutos(b.horaInicio)
        ), [horarios, medicosPorId, mostrarInactivos, filtroMedico, filtroSede, filtroDia]);

    const { items, pagina: paginaActual, totalPaginas } = paginar(filas, pagina);

    const opcionesMedicos = medicos
        .filter(m => !filtroSede || String(m.sedeId) === filtroSede)
        .map(m => ({ value: String(m.idMedico), label: `${m.nombres} ${m.apellidos}` }));

    const opcionesSedes = sedes.map(s => ({ value: String(s.idSede), label: s.nombre }));

    function conFiltro(setter) {
        return valor => {
            setter(valor);
            setPagina(1);
        };
    }

    function abrirRegistro() {
        setHorarioEditar(null);
        setModalAbierto(true);
    }

    function abrirEdicion(horario) {
        setHorarioEditar(horario);
        setModalAbierto(true);
    }

    function handleGuardado(texto) {
        setModalAbierto(false);
        setHorarioEditar(null);
        setMensaje(texto);
        cargar();
    }

    async function confirmarEliminar() {
        setProcesando(true);
        setError('');

        try {
            await cambiarEstadoHorario(horarioEliminar.idHorario, false);
            setMensaje('Horario eliminado correctamente.');
            cargar();
        } catch (err) {
            setError(err.message || 'No se pudo eliminar el horario. Verifica que no afecte citas futuras.');
        } finally {
            setProcesando(false);
            setHorarioEliminar(null);
        }
    }

    async function reactivar(horario) {
        setError('');

        try {
            await cambiarEstadoHorario(horario.idHorario, true);
            setMensaje('Horario reactivado correctamente.');
            cargar();
        } catch (err) {
            setError(err.message || 'No se pudo reactivar el horario.');
        }
    }

    const columnas = [
        {
            key: 'medico',
            label: 'Médico',
            render: h => <span className="admin-cell__primary">{h.medicoNombre}</span>
        },
        { key: 'especialidad', label: 'Especialidad' },
        { key: 'sede', label: 'Sede' },
        {
            key: 'dia',
            label: 'Día',
            render: h => NOMBRE_DIA[String(h.diaSemana)] || h.diaSemana
        },
        { key: 'inicio', label: 'Inicio', render: h => formatearHora(h.horaInicio) },
        { key: 'fin', label: 'Fin', render: h => formatearHora(h.horaFin) },
        ...(mostrarInactivos
            ? [{ key: 'estado', label: 'Estado', render: h => <StatusBadge status={h.estado} /> }]
            : []),
        {
            key: 'acciones',
            label: 'Acciones',
            render: h => (
                <div className="admin-actions">
                    {h.estado === 'ACTIVO' ? (
                        <>
                            <button type="button" className="admin-action" onClick={() => abrirEdicion(h)}>
                                Editar
                            </button>
                            <button
                                type="button"
                                className="admin-action admin-action--danger"
                                onClick={() => setHorarioEliminar(h)}
                            >
                                Eliminar
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            className="admin-action admin-action--success"
                            onClick={() => reactivar(h)}
                        >
                            Reactivar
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
                    title="Horarios"
                    description="Asigna los bloques semanales de atención de cada médico."
                    action={<Button onClick={abrirRegistro}>+ Asignar horario</Button>}
                />

                <AdminAlert tipo="success" onClose={() => setMensaje('')}>{mensaje}</AdminAlert>
                <AdminAlert tipo="error" onClose={() => setError('')}>{error}</AdminAlert>

                <section className="admin-panel">
                    <div className="admin-panel__header">
                        <div>
                            <h2>Horarios registrados</h2>
                            <p>Intervalos de 15 minutos, sin bloques superpuestos para un mismo médico.</p>
                        </div>
                        {!cargando && (
                            <span className="admin-panel__count">
                                {filas.length} {filas.length === 1 ? 'bloque' : 'bloques'}
                            </span>
                        )}
                    </div>

                    <div className="admin-toolbar" style={{ '--filtros': 3 }}>
                        <FilterSelect
                            id="filtro-sede-horario"
                            value={filtroSede}
                            options={opcionesSedes}
                            onChange={valor => {
                                conFiltro(setFiltroSede)(valor);
                                setFiltroMedico('');
                            }}
                            placeholder="Todas las sedes"
                        />
                        <FilterSelect
                            id="filtro-medico-horario"
                            value={filtroMedico}
                            options={opcionesMedicos}
                            onChange={conFiltro(setFiltroMedico)}
                            placeholder="Todos los médicos"
                        />
                        <FilterSelect
                            id="filtro-dia-horario"
                            value={filtroDia}
                            options={DIAS_SEMANA}
                            onChange={conFiltro(setFiltroDia)}
                            placeholder="Todos los días"
                        />
                        <FilterSelect
                            id="filtro-estado-horario"
                            value={mostrarInactivos ? 'TODOS' : ''}
                            options={[{ value: 'TODOS', label: 'Incluir eliminados' }]}
                            onChange={valor => {
                                setMostrarInactivos(valor === 'TODOS');
                                setPagina(1);
                            }}
                            placeholder="Solo vigentes"
                        />
                    </div>

                    <div className="admin-panel__table">
                        <DataTable
                            columns={columnas}
                            data={items}
                            loading={cargando}
                            emptyMessage="No hay horarios que coincidan con los filtros."
                        />
                    </div>

                    <Pagination currentPage={paginaActual} totalPages={totalPaginas} onPageChange={setPagina} />
                </section>

                <HorarioFormModal
                    open={modalAbierto}
                    horario={horarioEditar}
                    medicos={medicos}
                    horarios={horarios}
                    onClose={() => setModalAbierto(false)}
                    onGuardado={handleGuardado}
                />

                <ConfirmDialog
                    open={Boolean(horarioEliminar)}
                    title="Eliminar horario"
                    message={
                        horarioEliminar
                            ? `¿Eliminar el bloque del ${NOMBRE_DIA[String(horarioEliminar.diaSemana)]} de ${formatearHora(horarioEliminar.horaInicio)} a ${formatearHora(horarioEliminar.horaFin)} de ${horarioEliminar.medicoNombre}? Solo se permite si no afecta citas futuras.`
                            : ''
                    }
                    confirmText="Eliminar"
                    onConfirm={confirmarEliminar}
                    onCancel={() => setHorarioEliminar(null)}
                    loading={procesando}
                />
            </div>
        </DashboardLayout>
    );
}

export default Horarios;
