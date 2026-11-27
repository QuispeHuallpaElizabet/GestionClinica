package com.novasalud.backend.security;

import java.util.List;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

@Component
public class JwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    public static final String PASSWORD_CHANGE_AUTHORITY = "PASSWORD_CHANGE_REQUIRED";
    private final UsuarioDetailsService usuarioDetailsService;

    public JwtAuthenticationConverter(UsuarioDetailsService usuarioDetailsService) {
        this.usuarioDetailsService = usuarioDetailsService;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        Long usuarioId;
        try {
            usuarioId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException exception) {
            throw new org.springframework.security.authentication.BadCredentialsException(
                    "El token no contiene una identidad válida", exception);
        }

        UsuarioPrincipal principal = usuarioDetailsService.loadById(usuarioId);
        boolean tokenRequiereCambio = Boolean.TRUE.equals(
                jwt.getClaimAsBoolean("cambio_contrasena_obligatorio"));

        var authorities = principal.isCambioContrasenaObligatorio() || tokenRequiereCambio
                ? List.of(new SimpleGrantedAuthority(PASSWORD_CHANGE_AUTHORITY))
                : principal.getAuthorities();

        return UsernamePasswordAuthenticationToken.authenticated(principal, jwt, authorities);
    }
}
