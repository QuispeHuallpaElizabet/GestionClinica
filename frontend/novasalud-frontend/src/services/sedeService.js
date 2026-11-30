import { apiFetch } from './api';

export function listarSedes() {
    return apiFetch('/sedes');
}

export function crearSede(datos) {
    return apiFetch('/sedes', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}

export function actualizarSede(id, datos) {
    return apiFetch(`/sedes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    });
}

export function cambiarEstadoSede(id, activo) {
    const params = new URLSearchParams({ activo: String(activo) });
    return apiFetch(`/sedes/${id}/estado?${params.toString()}`, { method: 'PATCH' });
}
