import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdPeople, MdLocationCity, MdMedicalServices } from 'react-icons/md';

import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import Button from '../../components/Button';
import AdminAlert from './AdminAlert';

import { useAuth } from '../../context/AuthContext';
import { listarUsuarios } from '../../services/usuarioService';
import { listarSedes } from '../../services/sedeService';
import { listarEspecialidades } from '../../services/especialidadService';
import { ETIQUETAS_ROL, comoLista } from './adminUtils';

import './Admin.css';

const ORDEN_ROLES = ['MEDICO', 'RECEPCIONISTA', 'PACIENTE', 'ADMINISTRADOR'];

function contarActivos(lista, campo = 'estado') {
    return lista.filter(item => item[campo] === 'ACTIVO').length;
}

function AdminDashboard() {
    const navigate = useNavigate();
    const { usuario } = useAuth();

    const [datos, setDatos] = useState({ usuarios: [], sedes: [], especialidades: [] });
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let activo = true;

        async function cargar() {
            setCargando(true);
            setError('');

            try {
                const [usuarios, sedes, especialidades] = await Promise.all([
                    listarUsuarios(),
                    listarSedes(),
                    listarEspecialidades()
                ]);

                if (activo) {
                    setDatos({
                        usuarios,
                        sedes: comoLista(sedes),
                        especialidades: comoLista(especialidades)
                    });
                }
            } catch (err) {
                if (activo) setError(err.message || 'No se pudo cargar el resumen.');
            } finally {
                if (activo) setCargando(false);
            }
        }

        cargar();
        return () => { activo = false; };
    }, []);

    const { usuarios, sedes, especialidades } = datos;

    const tarjetas = [
        {
            id: 'usuarios',
            titulo: 'Usuarios registrados',
            icono: <MdPeople />,
            total: usuarios.length,
            detalle: `${contarActivos(usuarios)} con cuenta activa`,
            ruta: '/admin/usuarios'
        },
        {
            id: 'sedes',
            titulo: 'Sedes registradas',
            icono: <MdLocationCity />,
            total: sedes.length,
            detalle: `${contarActivos(sedes)} activas`,
            ruta: '/admin/sedes'
        },
        {
            id: 'especialidades',
            titulo: 'Especialidades registradas',
            icono: <MdMedicalServices />,
            total: especialidades.length,
            detalle: `${contarActivos(especialidades)} activas`,
            ruta: '/admin/especialidades'
        }
    ];

    const porRol = ORDEN_ROLES.map(rol => ({
        rol,
        total: usuarios.filter(u => u.rol === rol).length
    }));
    const maximoRol = Math.max(1, ...porRol.map(r => r.total));

    const nombre = usuario?.nombres ? `, ${usuario.nombres.split(' ')[0]}` : '';

    return (
        <DashboardLayout>
            <div className="admin-page">
                <PageHeader
                    title={`Bienvenido${nombre}`}
                    description="Resumen general del funcionamiento de la clínica NovaSalud."
                />

                {cargando ? (
                    <Loading message="Cargando resumen..." />
                ) : error ? (
                    <AdminAlert tipo="error">{error}</AdminAlert>
                ) : (
                    <>
                        <section className="admin-stats" aria-label="Indicadores principales">
                            {tarjetas.map(tarjeta => (
                                <button
                                    key={tarjeta.id}
                                    type="button"
                                    className={`admin-stat admin-stat--${tarjeta.id}`}
                                    onClick={() => navigate(tarjeta.ruta)}
                                >
                                    <span className="admin-stat__top">
                                        {tarjeta.titulo}
                                        <span className="admin-stat__icon" aria-hidden="true">
                                            {tarjeta.icono}
                                        </span>
                                    </span>
                                    <strong className="admin-stat__number">{tarjeta.total}</strong>
                                    <span className="admin-stat__detail">{tarjeta.detalle}</span>
                                </button>
                            ))}
                        </section>

                        <section className="admin-breakdown">
                            <article className="admin-panel">
                                <div className="admin-panel__header">
                                    <div>
                                        <h2>Usuarios por rol</h2>
                                        <p>Distribución de las cuentas registradas.</p>
                                    </div>
                                </div>

                                <ul className="admin-breakdown__list">
                                    {porRol.map(({ rol, total }) => (
                                        <li key={rol} className="admin-breakdown__item">
                                            <span>{ETIQUETAS_ROL[rol]}</span>
                                            <span className="admin-breakdown__bar">
                                                <span
                                                    className="admin-breakdown__fill"
                                                    style={{ width: `${(total / maximoRol) * 100}%` }}
                                                />
                                            </span>
                                            <span className="admin-breakdown__value">{total}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>

                            <article className="admin-panel">
                                <div className="admin-panel__header">
                                    <div>
                                        <h2>Accesos rápidos</h2>
                                        <p>Tareas frecuentes de administración.</p>
                                    </div>
                                </div>

                                <div className="admin-shortcuts">
                                    <Button onClick={() => navigate('/admin/usuarios?registrar=medico')}>
                                        + Registrar médico
                                    </Button>
                                    <Button onClick={() => navigate('/admin/usuarios?registrar=recepcionista')}>
                                        + Registrar recepcionista
                                    </Button>
                                    <Button variant="secondary" onClick={() => navigate('/admin/sedes')}>
                                        Gestionar sedes
                                    </Button>
                                    <Button variant="secondary" onClick={() => navigate('/admin/horarios')}>
                                        Asignar horarios
                                    </Button>
                                </div>
                            </article>
                        </section>
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}

export default AdminDashboard;
