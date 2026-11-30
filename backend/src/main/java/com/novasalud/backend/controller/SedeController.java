package com.novasalud.backend.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.novasalud.backend.dto.SedeRequest;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.service.SedeService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/sedes")
@Validated
@SecurityRequirement(name = "bearerAuth")
public class SedeController {

    private final SedeService sedeService;

    public SedeController(SedeService sedeService) { this.sedeService = sedeService; }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ResponseEntity<Sede> crear(@Valid @RequestBody SedeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(sedeService.crearSede(request));
    }

    @GetMapping
    public List<Sede> listar(@AuthenticationPrincipal UsuarioPrincipal principal) {
        return sedeService.listarSedes(principal);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public Sede actualizar(@PathVariable Long id, @Valid @RequestBody SedeRequest request) {
        return sedeService.actualizarSede(id, request);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public Map<String, String> cambiarEstado(@PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean activo) {
        sedeService.cambiarEstado(id, activo);
        return Map.of("mensaje", activo ? "Sede activada correctamente" : "Sede desactivada correctamente");
    }
}
