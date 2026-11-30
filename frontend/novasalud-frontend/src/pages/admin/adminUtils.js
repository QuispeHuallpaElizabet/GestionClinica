// Utilidades compartidas por las vistas del administrador.

export const PAGE_SIZE = 10;

export const ETIQUETAS_ROL = {
    ADMINISTRADOR: 'Administrador',
    MEDICO: 'Médico',
    RECEPCIONISTA: 'Recepcionista',
    PACIENTE: 'Paciente'
};

export const OPCIONES_ESTADO = [
    { value: 'ACTIVO', label: 'Activo' },
    { value: 'INACTIVO', label: 'Inactivo' }
];

// Normaliza texto para búsquedas sin tildes ni mayúsculas.
export function normalizar(texto) {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();
}

export function coincide(busqueda, ...campos) {
    const termino = normalizar(busqueda);
    if (!termino) return true;
    return campos.some(campo => normalizar(campo).includes(termino));
}

export function paginar(lista, pagina) {
    const totalPaginas = Math.max(1, Math.ceil(lista.length / PAGE_SIZE));
    const actual = Math.min(pagina, totalPaginas);
    const inicio = (actual - 1) * PAGE_SIZE;

    return {
        items: lista.slice(inicio, inicio + PAGE_SIZE),
        pagina: actual,
        totalPaginas
    };
}

export function comoLista(respuesta) {
    if (Array.isArray(respuesta)) return respuesta;
    return respuesta?.content ?? [];
}
