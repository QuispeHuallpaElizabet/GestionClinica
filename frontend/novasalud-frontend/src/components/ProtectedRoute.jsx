import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const rutasPorRol = {
    ADMINISTRADOR: '/admin',
    MEDICO: '/medico',
    PACIENTE: '/paciente',
    RECEPCIONISTA: '/recepcionista'
};

function ProtectedRoute({
    rolesPermitidos,
    soloCambioContrasena = false,
    children
}) {
    const {
        autenticado,
        usuario,
        requiereCambioContrasena
    } = useAuth();

    // Si no hay sesión, debe iniciar sesión.
    if (!autenticado) {
        return <Navigate to="/login" replace />;
    }

    // Si tiene una sesión temporal, solo puede cambiar su contraseña.
    if (requiereCambioContrasena) {
        return soloCambioContrasena
            ? children
            : <Navigate to="/cambiar-contrasena" replace />;
    }

    // Una sesión normal no puede acceder a la pantalla de cambio obligatorio.
    if (soloCambioContrasena) {
        const ruta = rutasPorRol[usuario?.roles?.[0]];
        return <Navigate to={ruta || '/login'} replace />;
    }

    // Comprueba que tenga el rol permitido para el panel.
    const tienePermiso = usuario?.roles?.some(
        rol => rolesPermitidos?.includes(rol)
    );

    if (!tienePermiso) {
        const ruta = rutasPorRol[usuario?.roles?.[0]];
        return <Navigate to={ruta || '/login'} replace />;
    }

    return children;
}

export default ProtectedRoute;
