
import { NavLink } from 'react-router-dom';
import './SidebarItem.css';

function SidebarItem({ to, icon, label, end = true }) {
    return (
        <NavLink
            to={to}
            end={end}
            className={({ isActive }) =>
                `sidebar-item ${isActive ? 'sidebar-item--active' : ''}`
            }
        >
            <span className="sidebar-item__icon" aria-hidden="true">
                {icon}
            </span>

            <span className="sidebar-item__label">
                {label}
            </span>
        </NavLink>
    );
}

export default SidebarItem;
