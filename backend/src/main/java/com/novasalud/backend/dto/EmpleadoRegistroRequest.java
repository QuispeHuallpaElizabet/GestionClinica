package com.novasalud.backend.dto;
/**
 * DTO utilizado por el Administrador para registrar personal no médico (Recepcionistas, Admins)
 * Compone los datos personales base junto con el ID del rol que tendrá el empleado.
 * La contraseña es generada automáticamente por el backend.
 */
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class EmpleadoRegistroRequest {

    @Valid
    @NotNull(message = "Los datos personales son obligatorios")
    private DatosPersonalesRequest datosPersonales;

    @NotNull(message = "El ID del rol es obligatorio")
    @Positive(message = "El ID del rol debe ser positivo")
    private Long rolId;

    @Positive(message = "El ID de la sede debe ser positivo")
    private Long sedeId;

    public EmpleadoRegistroRequest() { }

    public EmpleadoRegistroRequest(DatosPersonalesRequest datosPersonales, Long rolId) {
        this.datosPersonales = datosPersonales;
        this.rolId = rolId;
    }

    public EmpleadoRegistroRequest(DatosPersonalesRequest datosPersonales, Long rolId, Long sedeId) {
        this.datosPersonales = datosPersonales;
        this.rolId = rolId;
        this.sedeId = sedeId;
    }

    public DatosPersonalesRequest getDatosPersonales() { return datosPersonales; }
    public void setDatosPersonales(DatosPersonalesRequest datosPersonales) { this.datosPersonales = datosPersonales; }

    public Long getRolId() { return rolId; }
    public void setRolId(Long rolId) { this.rolId = rolId; }

    public Long getSedeId() { return sedeId; }
    public void setSedeId(Long sedeId) { this.sedeId = sedeId; }
}