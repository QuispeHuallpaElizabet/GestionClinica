/**
 * Servicio de autenticación.
 * Gestiona las peticiones públicas relacionadas con el inicio de sesión
 * y se comunica con los endpoints de autenticación del backend.
 */
import { apiFetch } from './api';

const API_URL = "http://localhost:8081/api";

export async function iniciarSesion(credenciales) {
    const respuesta = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(credenciales)
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje || "No se pudo iniciar sesión"
        );
    }

    return datos;
}

export async function registrarPaciente(datos) {
    return apiFetch('/pacientes/registro', {
        method: 'POST',
        body: JSON.stringify(datos)
    });
}