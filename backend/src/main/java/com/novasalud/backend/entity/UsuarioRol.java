package com.novasalud.backend.entity;

import com.novasalud.backend.enums.EstadoGenerico;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotNull;

@Entity 
@Table(name = "usuario_rol", uniqueConstraints = {
        @UniqueConstraint(name = "uk_usuario_rol_usuario_rol", columnNames = { "usuario_id", "rol_id" })
})
public class UsuarioRol {

    @Id 
    @GeneratedValue (strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "El usuario es obligatorio")
    @ManyToOne (fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @NotNull(message = "El rol es obligatorio")
    @ManyToOne (fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "rol_id", nullable = false)
    private Rol rol;

    @NotNull(message = "El estado es obligatorio")
    @Enumerated (EnumType.STRING)
    @Column (nullable = false, length = 20)
    private EstadoGenerico estado = EstadoGenerico.ACTIVO;

    public UsuarioRol(){ }

    public UsuarioRol(Usuario usuario, Rol rol, EstadoGenerico estado) {
        this.usuario = usuario;
        this.rol = rol;
        this.estado = estado;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Usuario getUsuario() { return usuario; }
    public void setUsuario(Usuario usuario) { this.usuario = usuario; }

    public Rol getRol() { return rol; }
    public void setRol(Rol rol) { this.rol = rol; }

    public EstadoGenerico getEstado() { return estado; }
    public void setEstado(EstadoGenerico estado) { this.estado = estado; }
    
}
