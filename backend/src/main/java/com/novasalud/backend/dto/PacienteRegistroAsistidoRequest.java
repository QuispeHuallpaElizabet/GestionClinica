package com.novasalud.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public class PacienteRegistroAsistidoRequest {

    @Valid
    @NotNull(message = "Los datos personales son obligatorios")
    private DatosPersonalesRequest datosPersonales;

    public PacienteRegistroAsistidoRequest() { }

    public PacienteRegistroAsistidoRequest(DatosPersonalesRequest datosPersonales) {
        this.datosPersonales = datosPersonales;
    }

    public DatosPersonalesRequest getDatosPersonales() { return datosPersonales; }
    public void setDatosPersonales(DatosPersonalesRequest datosPersonales) {
        this.datosPersonales = datosPersonales;
    }
}
