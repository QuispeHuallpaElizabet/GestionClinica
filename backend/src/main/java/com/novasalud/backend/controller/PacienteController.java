package com.novasalud.backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.novasalud.backend.dto.PacienteBusquedaResponse;
import com.novasalud.backend.dto.PacienteRegistroRequest;
import com.novasalud.backend.dto.PacienteRegistroAsistidoRequest;
import com.novasalud.backend.dto.PacienteRequest;
import com.novasalud.backend.dto.PacienteResponse;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.service.PacienteService;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/pacientes")
public class PacienteController {

    private final PacienteService pacienteService;

    public PacienteController(PacienteService pacienteService) {
        this.pacienteService = pacienteService;
    }

    @PostMapping("/registro")
    public ResponseEntity<PacienteResponse> registrar(
            @Valid @RequestBody PacienteRegistroRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(pacienteService.registrarPaciente(request));
    }

    @PostMapping("/registro-asistido")
    @PreAuthorize("hasRole('RECEPCIONISTA')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PacienteResponse> registrarAsistido(
            @Valid @RequestBody PacienteRegistroAsistidoRequest request,
            @AuthenticationPrincipal UsuarioPrincipal principal) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(pacienteService.registrarPacienteAsistido(
                        request, principal));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PacienteResponse> crearPerfil(
            @Valid @RequestBody PacienteRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(pacienteService.crearPerfilClinico(request));
    }

    // Perfil del paciente autenticado (vista del paciente).
    @GetMapping("/yo")
    @PreAuthorize("hasRole('PACIENTE')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<PacienteResponse> obtenerMiPerfil(
            @AuthenticationPrincipal UsuarioPrincipal principal) {

        return ResponseEntity.ok(pacienteService.obtenerPerfilAutenticado(principal));
    }

    @GetMapping
        @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'RECEPCIONISTA')")
        @SecurityRequirement(name = "bearerAuth")
        public ResponseEntity<List<PacienteBusquedaResponse>> listar(
                @AuthenticationPrincipal UsuarioPrincipal principal) {

        return ResponseEntity.ok(pacienteService.listar(principal));
        }

    @GetMapping("/buscar")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'RECEPCIONISTA')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<List<PacienteBusquedaResponse>> buscar(
            @RequestParam String busqueda,
            @AuthenticationPrincipal UsuarioPrincipal principal) {

        return ResponseEntity.ok(
                pacienteService.buscar(busqueda, principal));
    }

    @GetMapping("/buscar-para-cita")
    @PreAuthorize("hasRole('RECEPCIONISTA')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<List<PacienteBusquedaResponse>> buscarParaCita(
            @RequestParam String busqueda,
            @AuthenticationPrincipal UsuarioPrincipal principal) {

        return ResponseEntity.ok(
                pacienteService.buscarParaCita(busqueda, principal));
    }
}