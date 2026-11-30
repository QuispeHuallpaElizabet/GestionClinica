import { apiFetch } from './api';

// Para el paciente el backend devuelve solo las especialidades activas.
export async function listarEspecialidades() {
    return apiFetch('/especialidades');
}