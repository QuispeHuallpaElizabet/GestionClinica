package com.novasalud.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.Locale;

@Entity
@Table(name = "paciente")
public class Paciente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "usuario_id", nullable = true, unique = true)
    private Usuario usuario;

    @NotBlank(message = "Los nombres son obligatorios")
    @Size(min = 2, max = 250, message = "Los nombres deben tener entre 2 y 250 caracteres")
    @Column(length = 250)
    private String nombres;

    @NotBlank(message = "Los apellidos son obligatorios")
    @Size(min = 2, max = 250, message = "Los apellidos deben tener entre 2 y 250 caracteres")
    @Column(length = 250)
    private String apellidos;

    @NotBlank(message = "El DNI es obligatorio")
    @Pattern(regexp = "\\d{8}", message = "El DNI debe tener exactamente 8 dígitos")
    @Column(unique = true, length = 8)
    private String dni;

    @NotBlank(message = "El teléfono es obligatorio")
    @Pattern(regexp = "\\d{9}", message = "El teléfono debe tener exactamente 9 dígitos")
    @Column(length = 9)
    private String telefono;

    @NotBlank(message = "El correo es obligatorio")
    @Email(message = "El correo no tiene un formato válido")
    @Size(max = 255, message = "El correo no debe exceder 255 caracteres")
    @Column(unique = true, length = 255)
    private String correo;

    @NotNull(message = "La fecha de nacimiento es obligatoria")
    @Past(message = "La fecha de nacimiento debe ser anterior a hoy")
    @Column(name = "fecha_nacimiento")
    private LocalDate fechaNacimiento;

    @NotBlank(message = "El número de historial clínico es obligatorio")
    @Size(max = 20, message = "El número de historial clínico no debe exceder 20 caracteres")
    @Column(name = "num_historial_clinica", unique = true, nullable = false, length = 20)
    private String numeroHistorialClinica;

    @Pattern(regexp = "^(A|B|AB|O)[+-]$", message = "El grupo sanguíneo debe ser A+, A-, B+, B-, AB+, AB-, O+ u O-")
    @Column(name = "grupo_sanguineo", length = 5)
    private String grupoSanguineo;

    @Pattern(regexp = "\\d{9}", message = "El teléfono de emergencia debe tener exactamente 9 dígitos")
    @Column(name = "contacto_emergencia", length = 9)
    private String contactoEmergencia;

    public Paciente() { }

    public Paciente(Usuario usuario, String numeroHistorialClinica, String grupoSanguineo, String contactoEmergencia) {
        this.usuario = usuario;
        copiarDatosPersonales(usuario);
        this.numeroHistorialClinica = numeroHistorialClinica;
        this.grupoSanguineo = grupoSanguineo;
        this.contactoEmergencia = normalizarContactoEmergencia(contactoEmergencia);
    }

    public Paciente(String nombres, String apellidos, String dni, String telefono, String correo,
            LocalDate fechaNacimiento, String numeroHistorialClinica,
            String grupoSanguineo, String contactoEmergencia) {
        this(null, numeroHistorialClinica, grupoSanguineo, contactoEmergencia);
        setDatosPersonales(nombres, apellidos, dni, telefono, correo, fechaNacimiento);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
        if (usuario != null) {
            copiarDatosPersonales(usuario);
        }
    }

    public String getNombres() { return nombres != null ? nombres : usuario == null ? null : usuario.getNombres(); }
    public void setNombres(String nombres) { this.nombres = nombres; }

    public String getApellidos() {
        return apellidos != null ? apellidos : usuario == null ? null : usuario.getApellidos();
    }
    public void setApellidos(String apellidos) { this.apellidos = apellidos; }

    public String getDni() { return dni != null ? dni : usuario == null ? null : usuario.getDni(); }
    public void setDni(String dni) { this.dni = dni; }

    public String getTelefono() { return telefono != null ? telefono : usuario == null ? null : usuario.getTelefono(); }
    public void setTelefono(String telefono) { this.telefono = telefono; }

    public String getCorreo() { return correo != null ? correo : usuario == null ? null : usuario.getCorreo(); }
    public void setCorreo(String correo) { this.correo = normalizarCorreo(correo); }

    public LocalDate getFechaNacimiento() {
        return fechaNacimiento != null ? fechaNacimiento : usuario == null ? null : usuario.getFechaNacimiento();
    }
    public void setFechaNacimiento(LocalDate fechaNacimiento) { this.fechaNacimiento = fechaNacimiento; }

    public String getNumeroHistorialClinica() { return numeroHistorialClinica; }
    public void setNumeroHistorialClinica(String numeroHistorialClinica) { this.numeroHistorialClinica = numeroHistorialClinica; }

    public String getGrupoSanguineo() { return grupoSanguineo; }
    public void setGrupoSanguineo(String grupoSanguineo) { this.grupoSanguineo = grupoSanguineo; }

    public String getContactoEmergencia() { return contactoEmergencia; }
    public void setContactoEmergencia(String contactoEmergencia) {
        this.contactoEmergencia = normalizarContactoEmergencia(contactoEmergencia);
    }

    private static String normalizarContactoEmergencia(String contactoEmergencia) {
        return contactoEmergencia == null || contactoEmergencia.isBlank()
                ? null
                : contactoEmergencia.trim();
    }

    public void setDatosPersonales(String nombres, String apellidos, String dni, String telefono,
            String correo, LocalDate fechaNacimiento) {
        this.nombres = nombres == null ? null : nombres.trim();
        this.apellidos = apellidos == null ? null : apellidos.trim();
        this.dni = dni == null ? null : dni.trim();
        this.telefono = telefono == null ? null : telefono.trim();
        this.correo = normalizarCorreo(correo);
        this.fechaNacimiento = fechaNacimiento;
    }

    @PrePersist
    @PreUpdate
    private void normalizarDatosPersonales() {
        correo = normalizarCorreo(correo);
        if (usuario != null) {
            if (nombres == null) nombres = usuario.getNombres();
            if (apellidos == null) apellidos = usuario.getApellidos();
            if (dni == null) dni = usuario.getDni();
            if (telefono == null) telefono = usuario.getTelefono();
            if (correo == null) correo = normalizarCorreo(usuario.getCorreo());
            if (fechaNacimiento == null) fechaNacimiento = usuario.getFechaNacimiento();
        }
    }

    private void copiarDatosPersonales(Usuario usuario) {
        if (usuario != null) {
            setDatosPersonales(usuario.getNombres(), usuario.getApellidos(), usuario.getDni(),
                    usuario.getTelefono(), usuario.getCorreo(), usuario.getFechaNacimiento());
        }
    }

    private static String normalizarCorreo(String correo) {
        return correo == null ? null : correo.trim().toLowerCase(Locale.ROOT);
    }
}