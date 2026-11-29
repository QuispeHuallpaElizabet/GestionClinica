import { apiFetch } from './api';

export function obtenerMiPerfil() {
    return apiFetch('/medicos/yo');
}

export function obtenerAgenda(medicoId, fecha, vista = 'diaria') {
    const params = new URLSearchParams({ fecha, vista });
    return apiFetch(`/medicos/${medicoId}/agenda?${params.toString()}`);
}
