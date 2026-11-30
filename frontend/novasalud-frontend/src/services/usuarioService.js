import { apiFetch } from './api';

export function listarRoles() {
    return apiFetch('/roles');
}

function normalizarUsuario(usuario) {
    return {
        id: usuario.idUsuario,
        idUsuario: usuario.idUsuario,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        dni: usuario.dni,
        correo: usuario.correo,
        telefono: usuario.telefono,
        fechaNacimiento: usuario.fechaNacimiento,
        rol: usuario.roles?.[0] || '-',
        estado: usuario.estado
    };
}

export async function listarUsuarios() {
    const usuarios = await apiFetch('/usuarios');
    return (Array.isArray(usuarios) ? usuarios : []).map(normalizarUsuario);
}

export function actualizarUsuario(idUsuario, datos) {
    return apiFetch(`/usuarios/${idUsuario}`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    });
}

// Para médicos, el backend valida además que no tengan citas futuras pendientes.
export function cambiarEstadoUsuario(idUsuario, activo) {
    const params = new URLSearchParams({ activo: String(activo) });
    return apiFetch(`/usuarios/${idUsuario}/estado?${params.toString()}`, {
        method: 'PATCH'
    });
}
