package com.novasalud.backend.dto;

import com.novasalud.backend.enums.EstadoGenerico;

public record PacienteBusquedaResponse(
        Long idPaciente,
        String nombres,
        String apellidos,
        String tipoDocumento,
        String numeroDocumento,
        String correo,
        String telefono,
        EstadoGenerico estadoCuenta) {
}
