
/**
 * Servicio centralizado para peticiones HTTP.
 * Permite consumir los endpoints del backend y adjunta automáticamente
 * el JWT en las solicitudes que requieren autenticación.
 */
const API_URL = 'http://localhost:8081/api';

export async function apiFetch(endpoint, options = {}) {
    const token = sessionStorage.getItem('token');

    const headers = {
        ...options.headers
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (options.body) {
        headers['Content-Type'] = 'application/json';
    }

    const respuesta = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    if (respuesta.status === 204) {
        return null;
    }

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje || `Error en la petición: ${respuesta.status}`
        );
    }

    return datos;
}
