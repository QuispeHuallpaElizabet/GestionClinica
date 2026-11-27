/**
 * Contexto de autenticación.
 * Mantiene el estado global de la sesión del usuario, incluyendo
 * sus datos y JWT. Permite iniciar y cerrar sesión desde cualquier
 * componente de la aplicación.
 */
import { createContext, useContext, useState } from 'react';
import { iniciarSesion } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(() => {
        const usuarioGuardado = sessionStorage.getItem('usuario');
        return usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
    });

    const [token, setToken] = useState(() => {
        return sessionStorage.getItem('token');
    });

    async function login(credenciales) {
        const respuesta = await iniciarSesion(credenciales);

        sessionStorage.setItem('token', respuesta.accessToken);
        sessionStorage.setItem('usuario', JSON.stringify(respuesta.usuario));

        setToken(respuesta.accessToken);
        setUsuario(respuesta.usuario);

        return respuesta;
    }

    function logout() {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('usuario');

        setToken(null);
        setUsuario(null);
    }

    const autenticado = Boolean(token && usuario);

    return (
        <AuthContext.Provider
            value={{
                usuario,
                token,
                autenticado,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
