import { useState } from 'react';

// Hook sencillo para manejar los formularios de los modales del administrador.
export function useFormulario(inicial) {
    const [valores, setValores] = useState(inicial);
    const [error, setError] = useState('');
    const [guardando, setGuardando] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;
        setValores(prev => ({ ...prev, [name]: value }));
    }

    function setCampo(name, value) {
        setValores(prev => ({ ...prev, [name]: value }));
    }

    function reset(nuevos = inicial) {
        setValores(nuevos);
        setError('');
        setGuardando(false);
    }

    async function enviar(accion) {
        setError('');
        setGuardando(true);

        try {
            await accion();
            return true;
        } catch (err) {
            setError(err.message || 'No se pudo completar la operación.');
            return false;
        } finally {
            setGuardando(false);
        }
    }

    return { valores, error, setError, guardando, handleChange, setCampo, reset, enviar };
}

export function validarDatosPersonales(datos) {
    if (
        !datos.nombres?.trim() ||
        !datos.apellidos?.trim() ||
        !datos.dni?.trim() ||
        !datos.telefono?.trim() ||
        !datos.correo?.trim() ||
        !datos.fechaNacimiento
    ) {
        return 'Completa todos los campos obligatorios.';
    }

    if (!/^\d{8}$/.test(datos.dni)) {
        return 'El DNI debe tener exactamente 8 dígitos.';
    }

    if (!/^\d{9}$/.test(datos.telefono)) {
        return 'El teléfono debe tener exactamente 9 dígitos.';
    }

    if (!/^\S+@\S+\.\S+$/.test(datos.correo)) {
        return 'El correo no tiene un formato válido.';
    }

    return '';
}

export function extraerDatosPersonales(valores) {
    return {
        nombres: valores.nombres.trim(),
        apellidos: valores.apellidos.trim(),
        dni: valores.dni.trim(),
        telefono: valores.telefono.trim(),
        correo: valores.correo.trim(),
        fechaNacimiento: valores.fechaNacimiento
    };
}

// Convierte "08:30" o "08:30:00" en minutos desde medianoche.
export function aMinutos(hora) {
    if (!hora) return NaN;
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
}

export function formatearHora(hora) {
    return hora ? hora.slice(0, 5) : '-';
}

export const DIAS_SEMANA = [
    { value: '1', label: 'Lunes' },
    { value: '2', label: 'Martes' },
    { value: '3', label: 'Miércoles' },
    { value: '4', label: 'Jueves' },
    { value: '5', label: 'Viernes' },
    { value: '6', label: 'Sábado' },
    { value: '7', label: 'Domingo' }
];
