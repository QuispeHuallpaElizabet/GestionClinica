import { apiFetch } from './api';

export async function buscarPacientes(busqueda) {
    const parametros = new URLSearchParams({
        busqueda: busqueda.trim()
    });

    return apiFetch(`/pacientes/buscar?${parametros.toString()}`);
}

export async function registrarPacienteAsistido(datosPersonales) {
    return apiFetch('/pacientes/registro-asistido', {
        method: 'POST',
        body: JSON.stringify({
            datosPersonales
        })
    });
}

export async function listarPacientes() {
    return apiFetch('/pacientes');
}

// Perfil del paciente que inició sesión (el backend lo obtiene del token).
export async function obtenerMiPerfil() {
    return apiFetch('/pacientes/yo');
}