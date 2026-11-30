import { apiFetch } from './api';
import { listarRoles } from './usuarioService';

// Registra un recepcionista como empleado con el rol RECEPCIONISTA.
export async function registrarRecepcionista({ datosPersonales, sedeId }) {
    const roles = await listarRoles();
    const rol = roles.find(
        r => r.nombre?.trim().toUpperCase() === 'RECEPCIONISTA'
    );

    if (!rol) {
        throw new Error('No se encontró el rol RECEPCIONISTA.');
    }

    return apiFetch('/usuarios/empleado', {
        method: 'POST',
        body: JSON.stringify({
            datosPersonales,
            rolId: rol.idRol,
            sedeId: Number(sedeId)
        })
    });
}
