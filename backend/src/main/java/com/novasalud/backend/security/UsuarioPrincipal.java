package com.novasalud.backend.security;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public final class UsuarioPrincipal implements UserDetails {

    private final Long id;
    private final String correo;
    private final String contrasena;
    private final boolean activo;
    private final boolean cambioContrasenaObligatorio;
    private final List<String> roles;

    public UsuarioPrincipal(Long id, String correo, String contrasena, boolean activo,
            boolean cambioContrasenaObligatorio, List<String> roles) {
        this.id = id;
        this.correo = correo;
        this.contrasena = contrasena;
        this.activo = activo;
        this.cambioContrasenaObligatorio = cambioContrasenaObligatorio;
        this.roles = List.copyOf(roles);
    }

    public Long getId() { return id; }
    public boolean isCambioContrasenaObligatorio() { return cambioContrasenaObligatorio; }
    public List<String> getRoles() { return roles; }
    public boolean tieneRol(String rol) { return roles.contains(rol); }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return roles.stream()
                .map(rol -> new SimpleGrantedAuthority("ROLE_" + rol))
                .toList();
    }

    @Override
    public String getPassword() { return contrasena; }

    @Override
    public String getUsername() { return correo; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return true; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return activo; }
}
