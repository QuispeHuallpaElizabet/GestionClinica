/**
 * Contexto de autenticación.
 * Mantiene el estado global de la sesión, el JWT, los datos
 * del usuario y el estado de cambio obligatorio de contraseña.
 */
import { createContext, useContext, useState } from 'react';
import { iniciarSesion } from '../services/authService';
import { apiFetch } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(() => {
        const usuarioGuardado = sessionStorage.getItem('usuario');
        return usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
    });

    const [token, setToken] = useState(() => {
        return sessionStorage.getItem('token');
    });

    const [requiereCambioContrasena, setRequiereCambioContrasena] = useState(
        () => sessionStorage.getItem('requiereCambioContrasena') === 'true'
    );

    async function login(credenciales) {
        const respuesta = await iniciarSesion(credenciales);

        sessionStorage.setItem('token', respuesta.accessToken);
        sessionStorage.setItem('usuario', JSON.stringify(respuesta.usuario));
        sessionStorage.setItem(
            'requiereCambioContrasena',
            String(respuesta.requiereCambioContrasena)
        );

        setToken(respuesta.accessToken);
        setUsuario(respuesta.usuario);
        setRequiereCambioContrasena(respuesta.requiereCambioContrasena);

        return respuesta;
    }

    async function cambiarContrasena(nuevaContrasena) {
        const respuesta = await apiFetch('/auth/cambiar-contrasena', {
            method: 'POST',
            body: JSON.stringify({ nuevaContrasena })
        });

        logout();

        return respuesta;
    }

    function logout() {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('usuario');
        sessionStorage.removeItem('requiereCambioContrasena');

        setToken(null);
        setUsuario(null);
        setRequiereCambioContrasena(false);
    }

    const autenticado = Boolean(token && usuario);

    return (
        <AuthContext.Provider
            value={{
                usuario,
                token,
                autenticado,
                requiereCambioContrasena,
                login,
                logout,
                cambiarContrasena
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
