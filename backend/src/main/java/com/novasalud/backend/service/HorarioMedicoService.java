package com.novasalud.backend.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.HorarioMedicoRequest;
import com.novasalud.backend.dto.HorarioMedicoResponse;
import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.HorarioMedicoRepository;
import com.novasalud.backend.repository.MedicoRepository;
import com.novasalud.backend.security.AutorizacionService;
import com.novasalud.backend.security.UsuarioPrincipal;

@Service
public class HorarioMedicoService {

    private final HorarioMedicoRepository horarioRepository;
    private final MedicoRepository medicoRepository;
    private final AutorizacionService autorizacionService;
    private final CitaFuturaValidator citaFuturaValidator;

    public HorarioMedicoService(HorarioMedicoRepository horarioRepository, MedicoRepository medicoRepository,
            AutorizacionService autorizacionService, CitaFuturaValidator citaFuturaValidator) {
        this.horarioRepository = horarioRepository;
        this.medicoRepository = medicoRepository;
        this.autorizacionService = autorizacionService;
        this.citaFuturaValidator = citaFuturaValidator;
    }

    @Transactional
    public HorarioMedicoResponse crear(HorarioMedicoRequest request) {
        validarRango(request);
        Medico medico = medicoActivo(bloquearMedico(request.getMedicoId()));
        validarCruce(medico.getId(), request, null);
        HorarioMedico horario = new HorarioMedico(medico, request.getDiaSemana(),
                request.getHoraInicio(), request.getHoraFin());
        horario.setEstado(EstadoGenerico.ACTIVO);
        return respuesta(horarioRepository.save(horario));
    }

    @Transactional(readOnly = true)
    public List<HorarioMedicoResponse> listar() {
        return horarioRepository.findAll().stream().map(this::respuesta).toList();
    }

    @Transactional(readOnly = true)
    public List<HorarioMedicoResponse> listarPorMedico(Long medicoId, UsuarioPrincipal principal) {
        Medico medico = medicoRepository.findById(medicoId)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
        autorizacionService.validarAgendaMedico(medico, principal);
        return horarioRepository.findByMedicoId(medicoId).stream().map(this::respuesta).toList();
    }

    @Transactional
    public HorarioMedicoResponse actualizar(Long id, HorarioMedicoRequest request) {
        validarRango(request);
        HorarioMedico horario = horarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Horario no encontrado"));
        Long medicoAnteriorId = horario.getMedico().getId();
        Medico medico = medicoActivo(bloquearMedicosYDevolver(
                medicoAnteriorId, request.getMedicoId()));
        validarCruce(medico.getId(), request, id);
        if (horario.getEstado() == EstadoGenerico.ACTIVO) {
            List<HorarioMedico> horariosAntes = horarioRepository.findByMedicoIdAndEstado(
                    medicoAnteriorId, EstadoGenerico.ACTIVO);
            List<HorarioMedico> horariosDespues = new ArrayList<>(horariosAntes.stream()
                    .filter(actual -> !actual.getIdHorario().equals(id))
                    .toList());
            if (Objects.equals(medicoAnteriorId, request.getMedicoId())) {
                HorarioMedico horarioActualizado = new HorarioMedico(medico,
                        request.getDiaSemana(), request.getHoraInicio(), request.getHoraFin());
                horarioActualizado.setEstado(EstadoGenerico.ACTIVO);
                horariosDespues.add(horarioActualizado);
            }
            citaFuturaValidator.validarCambioHorario(
                    medicoAnteriorId, horariosAntes, horariosDespues);
        }
        horario.setMedico(medico);
        horario.setDiaSemana(request.getDiaSemana());
        horario.setHoraInicio(request.getHoraInicio());
        horario.setHoraFin(request.getHoraFin());
        return respuesta(horarioRepository.save(horario));
    }

    @Transactional
    public HorarioMedicoResponse cambiarEstado(Long id, boolean activo) {
        HorarioMedico horario = horarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Horario no encontrado"));
        Medico medico = bloquearMedico(horario.getMedico().getId());
        if (!activo && horario.getEstado() == EstadoGenerico.ACTIVO) {
            List<HorarioMedico> horariosAntes = horarioRepository.findByMedicoIdAndEstado(
                    medico.getId(), EstadoGenerico.ACTIVO);
            List<HorarioMedico> horariosDespues = horariosAntes.stream()
                    .filter(actual -> !actual.getIdHorario().equals(id))
                    .toList();
            citaFuturaValidator.validarCambioHorario(medico.getId(), horariosAntes, horariosDespues);
        }
        if (activo) {
            if (medico.getEstado() != EstadoGenerico.ACTIVO) {
                throw new BusinessRuleException("No se puede activar el horario de un médico inactivo");
            }
            validarCruce(medico.getId(), new HorarioMedicoRequest(medico.getId(),
                    horario.getDiaSemana(), horario.getHoraInicio(), horario.getHoraFin()), id);
        }
        horario.setEstado(activo ? EstadoGenerico.ACTIVO : EstadoGenerico.INACTIVO);
        return respuesta(horarioRepository.save(horario));
    }

    private Medico bloquearMedico(Long id) {
        return medicoRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
    }

    private Medico bloquearMedicosYDevolver(Long medicoActualId, Long medicoNuevoId) {
        if (Objects.equals(medicoActualId, medicoNuevoId)) {
            return bloquearMedico(medicoNuevoId);
        }

        Long primeroId = Math.min(medicoActualId, medicoNuevoId);
        Long segundoId = Math.max(medicoActualId, medicoNuevoId);
        Medico primero = bloquearMedico(primeroId);
        Medico segundo = bloquearMedico(segundoId);
        return Objects.equals(medicoNuevoId, primeroId) ? primero : segundo;
    }

    private Medico medicoActivo(Medico medico) {
        if (medico.getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("El médico está inactivo");
        }
        return medico;
    }

    private void validarRango(HorarioMedicoRequest request) {
        if (request.getDiaSemana() == null || request.getDiaSemana() < 1 || request.getDiaSemana() > 7) {
            throw new BusinessRuleException("El día debe estar entre 1 y 7");
        }
        if (request.getHoraInicio() == null || request.getHoraFin() == null
                || !request.getHoraInicio().isBefore(request.getHoraFin())) {
            throw new BusinessRuleException("La hora de inicio debe ser anterior a la hora de fin");
        }
    }

    private void validarCruce(Long medicoId, HorarioMedicoRequest request, Long ignorarId) {
        boolean cruce = horarioRepository.findByMedicoIdAndDiaSemanaAndEstado(
                medicoId, request.getDiaSemana(), EstadoGenerico.ACTIVO).stream()
                .filter(h -> ignorarId == null || !h.getIdHorario().equals(ignorarId))
                .anyMatch(h -> request.getHoraInicio().isBefore(h.getHoraFin())
                        && request.getHoraFin().isAfter(h.getHoraInicio()));
        if (cruce) throw new BusinessRuleException("El horario se cruza con otro bloque activo del médico");
    }

    private HorarioMedicoResponse respuesta(HorarioMedico h) {
        String nombre = h.getMedico().getUsuario().getNombres() + " "
                + h.getMedico().getUsuario().getApellidos();
        return new HorarioMedicoResponse(h.getIdHorario(), h.getMedico().getId(), nombre,
                h.getDiaSemana(), h.getHoraInicio(), h.getHoraFin(), h.getEstado());
    }
}
