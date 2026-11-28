import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../context/AuthContext';
import Button from '../Button';
import SidebarItem from './SidebarItem';

import { TbClockHour10Filled } from "react-icons/tb";

import {
    FaUserMd,
    FaCalendarAlt,
    FaSignOutAlt,
    FaUser
    } from 'react-icons/fa';

import {
    MdHome,
    MdPeople,
    MdMedicalServices,
    MdLocationCity,
    MdSchedule,
    MdEvent
    } from 'react-icons/md';

import { TfiAgenda } from "react-icons/tfi";

import './Sidebar.css';

const opcionesPorRol = {
    ADMINISTRADOR: [
        { label: 'Inicio', icon: <MdHome />, to: '/admin', end: true },
        { label: 'Usuarios', icon: <MdPeople />, to: '/admin/usuarios' },
        { label: 'Médicos', icon: <FaUserMd />, to: '/admin/medicos' },
        { label: 'Sedes', icon: <MdLocationCity />, to: '/admin/sedes' },
        { label: 'Especialidades', icon: <MdMedicalServices />, to: '/admin/especialidades' },
        { label: 'Horarios', icon: <FaCalendarAlt />, to: '/admin/horarios' },
        { label: 'Citas', icon: <MdEvent />, to: '/admin/citas' }
    ],

    RECEPCIONISTA: [
        { label: 'Inicio', icon: <MdHome />, to: '/recepcionista', end: true },
        { label: 'Pacientes', icon: <MdPeople />, to: '/recepcionista/pacientes' },
        { label: 'Citas', icon: <MdEvent />, to: '/recepcionista/citas' },
        { label: 'Disponibilidad', icon: <TbClockHour10Filled />, to: '/recepcionista/disponibilidad' },
        { label: 'Agenda', icon: <TfiAgenda />, to: '/recepcionista/agenda' }
    ],

    MEDICO: [
        { label: 'Inicio', icon: <MdHome />, to: '/medico', end: true },
        { label: 'Mi agenda', icon: <TfiAgenda />, to: '/medico/agenda' }
    ],

    PACIENTE: [
        { label: 'Inicio', icon: <MdHome />, to: '/paciente', end: true },
        { label: 'Buscar médicos', icon: <FaUserMd />, to: '/paciente/medicos' },
        { label: 'Mis citas', icon: <MdEvent />, to: '/paciente/citas' },
        { label: 'Mi perfil', icon: <FaUser />, to: '/paciente/perfil' }
    ]
};

function Sidebar() {
    const { usuario, logout } = useAuth();
    const navigate = useNavigate();

    const rol = usuario?.roles?.[0];
    const opciones = opcionesPorRol[rol] || [];

    function handleLogout() {
        logout();
        navigate('/login', { replace: true });
    }

    return (
        <aside className="sidebar">

            <header className="sidebar__header">
                <h1 className="sidebar__brand">
                    NovaSalud
                </h1>

                <span className="sidebar__role">
                    {rol || 'Usuario'}
                </span>
            </header>

            <nav className="sidebar__navigation" aria-label="Menú principal">
                {opciones.map((opcion) => (
                    <SidebarItem
                        key={opcion.to}
                        to={opcion.to}
                        icon={opcion.icon}
                        label={opcion.label}
                        end={opcion.end}
                    />
                ))}
            </nav>

            <footer className="sidebar__footer">
                <Button
                    type="button"
                    variant="primary"
                    className="sidebar__logout"
                    onClick={handleLogout}
                >
                    <span aria-hidden="true"><FaSignOutAlt /></span>
                    Cerrar sesión
                </Button>
            </footer>

        </aside>
    );
}

export default Sidebar;
