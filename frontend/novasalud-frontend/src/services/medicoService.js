import { apiFetch } from './api';

export function obtenerMiPerfil() {
    return apiFetch('/medicos/yo');
}

export function obtenerAgenda(medicoId, fecha, vista = 'diaria') {
    const params = new URLSearchParams({ fecha, vista });
    return apiFetch(`/medicos/${medicoId}/agenda?${params.toString()}`);
}

export function listarMedicos() {
    return apiFetch('/medicos');
}

export function registrarMedico(datos) {
    return apiFetch('/medicos', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}

export function actualizarMedico(id, datos) {
    return apiFetch(`/medicos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    });
}

export function cambiarEstadoMedico(id, activo) {
    const params = new URLSearchParams({ activo: String(activo) });
    return apiFetch(`/medicos/${id}/estado?${params.toString()}`, {
        method: 'PATCH'
    });
}
// Médicos activos de una sede y especialidad (vista del paciente).
export function listarMedicosPorSedeEspecialidad(sedeId, especialidadId) {
    const params = new URLSearchParams({ sedeId, especialidadId });
    return apiFetch(`/medicos/catalogo?${params.toString()}`);
}
