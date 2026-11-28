import { apiFetch } from './api';

export async function buscarPacientes({ dni, nombre }) {
    const parametros = new URLSearchParams();

    if (dni.trim()) {
        parametros.append('dni', dni.trim());
    }

    if (nombre.trim()) {
        parametros.append('nombre', nombre.trim());
    }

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