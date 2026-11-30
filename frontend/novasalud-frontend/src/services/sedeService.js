import { apiFetch } from './api';

// Para el paciente el backend devuelve solo las sedes activas.
export async function listarSedes() {
    return apiFetch('/sedes');
}