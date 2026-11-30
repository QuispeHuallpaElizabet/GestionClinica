/**
 * Utilidades de fecha y hora para la zona America/Lima.
 */
const ZONA_LIMA = 'America/Lima';

// Fecha de hoy en Lima con formato YYYY-MM-DD.
export function hoyLima() {
    const partes = Object.fromEntries(
        new Intl.DateTimeFormat('en-CA', {
            timeZone: ZONA_LIMA,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        })
            .formatToParts(new Date())
            .map(({ type, value }) => [type, value])
    );

    return `${partes.year}-${partes.month}-${partes.day}`;
}

// "09:00:00" -> "09:00"
export function horaTexto(hora) {
    return String(hora || '').slice(0, 5);
}

// "2026-12-05" -> "05 dic 2026"
export function fechaTexto(fecha) {
    return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-PE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// "2026-12-05" -> "sábado, 5 de diciembre de 2026"
export function fechaLarga(fecha) {
    return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

// Lima no tiene horario de verano, siempre es UTC-5.
export function inicioCita(cita) {
    return new Date(`${cita.fechaCita}T${horaTexto(cita.horaCita)}:00-05:00`);
}

// Regla del paciente: solo puede cancelar/reprogramar si faltan más de 24 horas.
export function faltanMasDe24Horas(cita) {
    return inicioCita(cita).getTime() - Date.now() > 24 * 60 * 60 * 1000;
}