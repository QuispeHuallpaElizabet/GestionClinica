package com.novasalud.backend.dto;

/**
 * Datos mínimos de un médico que puede ver un paciente al reservar una cita.
 * No expone DNI, correo, teléfono ni colegiatura.
 */
public record MedicoPublicoResponse(Long idMedico, String nombres, String apellidos) { }