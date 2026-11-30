import { apiFetch } from './api';

export function listarHorariosPorMedico(medicoId) {
    return apiFetch(`/horarios/medico/${medicoId}`);
}

export function listarHorarios() {
    return apiFetch('/horarios');
}

export function crearHorario(datos) {
    return apiFetch('/horarios', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}

export function actualizarHorario(id, datos) {
    return apiFetch(`/horarios/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    });
}

export function cambiarEstadoHorario(id, activo) {
    const params = new URLSearchParams({ activo: String(activo) });
    return apiFetch(`/horarios/${id}/estado?${params.toString()}`, {
        method: 'PATCH'
    });
}
