package com.novasalud.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import com.novasalud.backend.enums.EstadoCita;

public record AgendaCitaResponse(Long citaId, Long pacienteId, LocalDate fecha, LocalTime hora,
        String paciente, String tipoDocumento, String numeroDocumento,
        String especialidad, String sede, EstadoCita estado) { }
