package com.novasalud.backend.dto;

public record LoginResponse(String mensaje, UsuarioResponse usuario, String accessToken,
        String tokenType, long expiresInSeconds, boolean requiereCambioContrasena) { }
