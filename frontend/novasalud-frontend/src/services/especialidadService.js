import { apiFetch } from './api';

export function listarEspecialidades() {
    return apiFetch('/especialidades');
}

export function crearEspecialidad(datos) {
    return apiFetch('/especialidades', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}

export function actualizarEspecialidad(id, datos) {
    return apiFetch(`/especialidades/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    });
}

export function cambiarEstadoEspecialidad(id, activo) {
    const params = new URLSearchParams({ activo: String(activo) });
    return apiFetch(`/especialidades/${id}/estado?${params.toString()}`, {
        method: 'PATCH'
    });
}
