package com.novasalud.backend.controller;

import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.novasalud.backend.dto.CambioContrasenaRequest;
import com.novasalud.backend.dto.LoginRequest;
import com.novasalud.backend.dto.LoginResponse;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.service.AuthService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
@Validated
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) { this.authService = authService; }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/cambiar-contrasena")
    @SecurityRequirement(name = "bearerAuth")
    public Map<String, String> cambiarContrasena(
            @Valid @RequestBody CambioContrasenaRequest request,
            @AuthenticationPrincipal UsuarioPrincipal principal) {
        authService.cambiarContrasena(principal, request);
        return Map.of("mensaje", "Contraseña actualizada. Inicie sesión nuevamente.");
    }
}
