import { apiFetch } from './api';

export function obtenerMiPerfil() {
    return apiFetch('/medicos/yo');
}

export function obtenerAgenda(medicoId, fecha, vista = 'diaria') {
    const params = new URLSearchParams({ fecha, vista });
    return apiFetch(`/medicos/${medicoId}/agenda?${params.toString()}`);
}

// Médicos activos de una sede y especialidad (vista del paciente).
export function listarMedicosPorSedeEspecialidad(sedeId, especialidadId) {
    const params = new URLSearchParams({ sedeId, especialidadId });
    return apiFetch(`/medicos/catalogo?${params.toString()}`);
}
