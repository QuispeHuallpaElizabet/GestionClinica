
package com.novasalud.backend.security;

import java.util.Set;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.entity.Cita;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Paciente;
import com.novasalud.backend.entity.Recepcionista;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.repository.CitaRepository;
import com.novasalud.backend.repository.MedicoRepository;
import com.novasalud.backend.repository.RecepcionistaRepository;

@Service
public class AutorizacionService {

    private static final String ADMINISTRADOR = "ADMINISTRADOR";
    private static final String RECEPCIONISTA = "RECEPCIONISTA";
    private static final String MEDICO = "MEDICO";
    private static final String PACIENTE = "PACIENTE";

    private final RecepcionistaRepository recepcionistaRepository;
    private final MedicoRepository medicoRepository;
    private final CitaRepository citaRepository;

    public AutorizacionService(RecepcionistaRepository recepcionistaRepository,
            MedicoRepository medicoRepository, CitaRepository citaRepository) {
        this.recepcionistaRepository = recepcionistaRepository;
        this.medicoRepository = medicoRepository;
        this.citaRepository = citaRepository;
    }

    public boolean tieneRol(UsuarioPrincipal principal, String rol) {
        return principal.tieneRol(rol);
    }

    @Transactional(readOnly = true)
    public Long sedeDeRecepcionista(UsuarioPrincipal principal) {
        if (!principal.tieneRol(RECEPCIONISTA)) {
            throw new AccessDeniedException("La operación requiere un usuario de recepción");
        }
        return recepcionistaRepository.findByUsuarioId(principal.getId())
                .map(recepcionista -> {
                    if (recepcionista.getSede().getEstado() != EstadoGenerico.ACTIVO) {
                        throw new AccessDeniedException("La sede asignada está inactiva");
                    }
                    return recepcionista.getSede().getIdSede();
                })
                .orElseThrow(() -> new AccessDeniedException("El usuario de recepción no tiene una sede asignada"));
    }

    @Transactional(readOnly = true)
    public Long sedeAsignadaParaListado(UsuarioPrincipal principal) {
        if (principal.tieneRol(RECEPCIONISTA)) {
            return recepcionistaRepository.findByUsuarioId(principal.getId())
                    .map(recepcionista -> recepcionista.getSede().getIdSede())
                    .orElseThrow(() -> new AccessDeniedException(
                            "El usuario de recepción no tiene una sede asignada"));
        }
        if (principal.tieneRol(MEDICO)) {
            return medicoRepository.findByUsuarioId(principal.getId())
                    .map(medico -> medico.getSede())
                    .map(sede -> sede.getIdSede())
                    .orElseThrow(() -> new AccessDeniedException("El médico no tiene una sede asignada"));
        }
        throw new AccessDeniedException("El usuario no tiene una sede asignada");
    }

    public void validarCreacionCita(UsuarioPrincipal principal, Paciente paciente, Long sedeId) {
        if (principal.tieneRol(ADMINISTRADOR)) {
            return;
        }
        if (principal.tieneRol(RECEPCIONISTA)) {
            validarSedeRecepcionista(principal, sedeId);
            return;
        }
        if (principal.tieneRol(PACIENTE) && paciente.getUsuario() != null
                && paciente.getUsuario().getId().equals(principal.getId())) {
            return;
        }
        denegar();
    }

    public void validarGestionCita(Cita cita, UsuarioPrincipal principal, Long nuevaSedeId) {
        if (principal.tieneRol(ADMINISTRADOR)) {
            return;
        }
        if (principal.tieneRol(RECEPCIONISTA)) {
            Long sedeId = sedeDeRecepcionista(principal);
            if (sedeId.equals(cita.getSede().getIdSede())
                    && (nuevaSedeId == null || sedeId.equals(nuevaSedeId))) {
                return;
            }
            denegar();
        }
        if (principal.tieneRol(PACIENTE)
                && cita.getPaciente().getUsuario() != null
                && cita.getPaciente().getUsuario().getId().equals(principal.getId())) {
            return;
        }
        denegar();
    }

    public void validarLecturaCita(Cita cita, UsuarioPrincipal principal) {
        if (principal.tieneRol(ADMINISTRADOR)
                || (principal.tieneRol(PACIENTE)
                        && cita.getPaciente().getUsuario() != null
                        && cita.getPaciente().getUsuario().getId().equals(principal.getId()))
                || (principal.tieneRol(MEDICO)
                        && cita.getMedico().getUsuario().getId().equals(principal.getId()))) {
            return;
        }
        if (principal.tieneRol(RECEPCIONISTA)
                && sedeDeRecepcionista(principal).equals(cita.getSede().getIdSede())) {
            return;
        }
        denegar();
    }

    public void validarAtencionCita(Cita cita, UsuarioPrincipal principal) {
        if (principal.tieneRol(MEDICO)
                && cita.getMedico().getUsuario().getId().equals(principal.getId())) {
            return;
        }
        denegar();
    }

    @Transactional(readOnly = true)
    public boolean puedeLeerPaciente(Paciente paciente, UsuarioPrincipal principal) {
        if (principal.tieneRol(ADMINISTRADOR)) {
            return true;
        }
        if (principal.tieneRol(RECEPCIONISTA)
                && citaRepository.existeCitaPacienteSede(paciente.getId(), sedeDeRecepcionista(principal))) {
            return true;
        }
        return false;
    }

    @Transactional(readOnly = true)
    public void validarAgendaMedico(Medico medico, UsuarioPrincipal principal) {
        if (principal.tieneRol(ADMINISTRADOR)) {
            return;
        }
        if (principal.tieneRol(MEDICO)
                && medico.getUsuario().getId().equals(principal.getId())) {
            return;
        }
        if (principal.tieneRol(RECEPCIONISTA)
                && medico.getSede() != null
                && sedeDeRecepcionista(principal).equals(medico.getSede().getIdSede())) {
            return;
        }
        denegar();
    }

    @Transactional(readOnly = true)
    public Set<Long> medicosVisiblesEnSede(UsuarioPrincipal principal) {
        Long sedeId = sedeDeRecepcionista(principal);
        return medicoRepository.findAll().stream()
                .filter(medico -> medico.getSede() != null
                        && sedeId.equals(medico.getSede().getIdSede()))
                .map(Medico::getId)
                .collect(java.util.stream.Collectors.toUnmodifiableSet());
    }

    public void validarSedeRecepcionista(UsuarioPrincipal principal, Long sedeId) {
        if (sedeId == null || !sedeDeRecepcionista(principal).equals(sedeId)) {
            denegar();
        }
    }

    private void denegar() {
        throw new AccessDeniedException("No tiene permisos para acceder a este recurso");
    }
}
