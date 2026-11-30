package com.novasalud.backend.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.security.access.prepost.PreAuthorize;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.novasalud.backend.dto.EmpleadoRegistroRequest;
import com.novasalud.backend.dto.UsuarioActualizacionRequest;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.dto.UsuarioResponse;
import com.novasalud.backend.dto.UsuarioRolRequest;
import com.novasalud.backend.dto.UsuarioRolResponse;
import com.novasalud.backend.service.UsuarioService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/usuarios")
@Validated
@PreAuthorize("hasRole('ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) { this.usuarioService = usuarioService; }

    @PostMapping("/empleado")
    public ResponseEntity<UsuarioResponse> crearEmpleado(@Valid @RequestBody EmpleadoRegistroRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.crearEmpleado(request));
    }

    @PostMapping("/rol")
    public ResponseEntity<UsuarioRolResponse> asignarRol(@Valid @RequestBody UsuarioRolRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.asignarRol(request));
    }

    @GetMapping
    public List<UsuarioResponse> listar() {
        return usuarioService.listar();
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable Long id,
            @Valid @RequestBody UsuarioActualizacionRequest request) {
        return usuarioService.actualizar(id, request);
    }

    @PatchMapping("/{id}/estado")
    public UsuarioResponse cambiarEstado(@PathVariable Long id, @RequestParam boolean activo,
            @AuthenticationPrincipal UsuarioPrincipal principal) {
        return usuarioService.cambiarEstado(id, activo, principal);
    }
}
