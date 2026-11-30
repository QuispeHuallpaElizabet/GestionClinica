
import { apiFetch } from './api';

export async function listarCitas(filtros = {}) {
    const params = new URLSearchParams();

    Object.entries(filtros).forEach(([clave, valor]) => {
        if (valor !== undefined && valor !== null && valor !== '') {
            params.append(clave, valor);
        }
    });

    return apiFetch(`/citas?${params.toString()}`);
}

export async function listarSedes() {
    return apiFetch('/sedes');
}

export async function listarEspecialidades() {
    return apiFetch('/especialidades');
}


export async function buscarPacientesParaCita(busqueda) {
    const params = new URLSearchParams({ busqueda });
    return apiFetch(`/pacientes/buscar-para-cita?${params.toString()}`);
}


export async function obtenerDisponibilidad({ fecha, sedeId, especialidadId }) {
    const params = new URLSearchParams({
        fecha,
        sedeId,
        especialidadId
    });

    return apiFetch(`/medicos/disponibilidad?${params.toString()}`);
}

export async function crearCita(datos) {
    return apiFetch('/citas', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}

export async function reprogramarCita(id, datos) {
    return apiFetch(`/citas/${id}/reprogramar`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    });
}

export async function registrarLlegada(id) {
    return apiFetch(`/citas/${id}/llegada`, {
        method: 'POST'
    });
}

export async function marcarNoAsistio(id) {
    return apiFetch(`/citas/${id}/no-asistio`, {
        method: 'PATCH'
    });
}

export async function cancelarCita(id, observacion) {
    const params = new URLSearchParams({ observacion });

    return apiFetch(`/citas/${id}/cancelar?${params.toString()}`, {
        method: 'PATCH'
    });
}

export async function cambiarEstadoCita(id, estado) {
    const params = new URLSearchParams({ valor: estado });
    return apiFetch(`/citas/${id}/estado?${params.toString()}`, { method: 'PATCH' });
}

export async function obtenerHistorialCita(id) {
    return apiFetch(`/citas/${id}/historial`);
}