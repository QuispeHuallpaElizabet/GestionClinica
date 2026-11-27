package com.novasalud.backend.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.CitaRequest;
import com.novasalud.backend.dto.CitaResponse;
import com.novasalud.backend.entity.Cita;
import com.novasalud.backend.entity.Especialidad;
import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Paciente;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.enums.EstadoCita;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.CitaRepository;
import com.novasalud.backend.repository.EspecialidadRepository;
import com.novasalud.backend.repository.HorarioMedicoRepository;
import com.novasalud.backend.repository.MedicoRepository;
import com.novasalud.backend.repository.PacienteRepository;
import com.novasalud.backend.repository.SedeRepository;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.security.AutorizacionService;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.validation.DuracionCitaRules;

@Service
public class CitaService {

    private static final Long SIN_EXCLUSION = 0L;
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");

    private final CitaRepository citaRepository;
    private final PacienteRepository pacienteRepository;
    private final MedicoRepository medicoRepository;
    private final EspecialidadRepository especialidadRepository;
    private final SedeRepository sedeRepository;
    private final HorarioMedicoRepository horarioMedicoRepository;
    private final UsuarioRepository usuarioRepository;
    private final HistorialCitaService historialCitaService;
    private final AutorizacionService autorizacionService;
    private final Clock clock;

    @Autowired
    public CitaService(CitaRepository citaRepository,
                       PacienteRepository pacienteRepository,
                       MedicoRepository medicoRepository,
                       EspecialidadRepository especialidadRepository,
                       SedeRepository sedeRepository,
                       HorarioMedicoRepository horarioMedicoRepository,
                       UsuarioRepository usuarioRepository,
                       HistorialCitaService historialCitaService,
                       AutorizacionService autorizacionService) {
        this(citaRepository, pacienteRepository, medicoRepository, especialidadRepository,
                sedeRepository, horarioMedicoRepository, usuarioRepository,
                historialCitaService, autorizacionService, Clock.systemUTC());
    }

    CitaService(CitaRepository citaRepository,
                PacienteRepository pacienteRepository,
                MedicoRepository medicoRepository,
                EspecialidadRepository especialidadRepository,
                SedeRepository sedeRepository,
                HorarioMedicoRepository horarioMedicoRepository,
                UsuarioRepository usuarioRepository,
                HistorialCitaService historialCitaService,
                AutorizacionService autorizacionService,
                Clock clock) {
        this.citaRepository = citaRepository;
        this.pacienteRepository = pacienteRepository;
        this.medicoRepository = medicoRepository;
        this.especialidadRepository = especialidadRepository;
        this.sedeRepository = sedeRepository;
        this.horarioMedicoRepository = horarioMedicoRepository;
        this.usuarioRepository = usuarioRepository;
        this.historialCitaService = historialCitaService;
        this.autorizacionService = autorizacionService;
        this.clock = clock;
    }

    @Transactional
    public CitaResponse crearCita(CitaRequest request, UsuarioPrincipal principal) {
        Medico medico = bloquearMedico(request.getMedicoId());
        Paciente paciente = bloquearPaciente(request.getPacienteId());
        Especialidad especialidad = obtenerEspecialidad(request.getEspecialidadId());
        Sede sede = obtenerSede(request.getSedeId());

        LocalDate fecha = request.getFechaCita();
        LocalTime hora = request.getHoraCita().truncatedTo(ChronoUnit.MINUTES);

        Usuario actor = obtenerActor(principal);
        autorizacionService.validarCreacionCita(principal, paciente, sede.getIdSede());

        validarCita(paciente, medico, especialidad, sede, fecha, hora, SIN_EXCLUSION);

        Cita cita = new Cita(paciente, medico, especialidad, sede, fecha, hora, request.getMotivoCita().trim());
        cita.setEstadoCita(EstadoCita.CONFIRMADA);
        cita = citaRepository.save(cita);

        historialCitaService.registrar(cita, actor, "CREADA",
                null, EstadoCita.CONFIRMADA,
                null, null, fecha, hora,
                "Cita registrada");

        return toResponse(cita);
    }

    @Transactional
    public CitaResponse reprogramarCita(Long id, CitaRequest request, UsuarioPrincipal principal) {
        Cita cita = obtenerCitaBloqueada(id);
        autorizacionService.validarGestionCita(cita, principal, request.getSedeId());

        if (cita.getFechaHoraLlegada() != null) {
            throw new BusinessRuleException("No se puede reprogramar una cita con llegada registrada");
        }
        if (cita.getEstadoCita() != EstadoCita.CONFIRMADA) {
            throw new BusinessRuleException("Solo se pueden reprogramar citas en estado CONFIRMADA (estado actual: "
                    + cita.getEstadoCita() + ")");
        }
        if (!cita.getPaciente().getId().equals(request.getPacienteId())) {
            throw new BusinessRuleException("No se puede cambiar el paciente de una cita al reprogramarla");
        }
        validarVentanaPaciente(cita, principal);

        Medico medico = bloquearMedico(request.getMedicoId());
        Paciente paciente = bloquearPaciente(cita.getPaciente().getId());
        Especialidad especialidad = obtenerEspecialidad(request.getEspecialidadId());
        Sede sede = obtenerSede(request.getSedeId());

        LocalDate fechaNueva = request.getFechaCita();
        LocalTime horaNueva = request.getHoraCita().truncatedTo(ChronoUnit.MINUTES);

        Usuario actor = obtenerActor(principal);

        validarCita(paciente, medico, especialidad, sede, fechaNueva, horaNueva, cita.getIdCita());

        LocalDate fechaAnterior = cita.getFechaCita();
        LocalTime horaAnterior = cita.getHoraCita();
        boolean cambioMedico = !cita.getMedico().getId().equals(medico.getId());
        boolean cambioSede = !cita.getSede().getIdSede().equals(sede.getIdSede());

        cita.setMedico(medico);
        cita.setEspecialidad(especialidad);
        cita.setSede(sede);
        cita.setFechaCita(fechaNueva);
        cita.setHoraCita(horaNueva);
        cita.setMotivoCita(request.getMotivoCita().trim());
        cita = citaRepository.save(cita);

        StringBuilder obs = new StringBuilder("Reprogramada de ")
                .append(fechaAnterior).append(" ").append(horaAnterior)
                .append(" a ").append(fechaNueva).append(" ").append(horaNueva);
        if (cambioMedico) obs.append(" | cambio de médico");
        if (cambioSede) obs.append(" | cambio de sede");

        historialCitaService.registrar(cita, actor, "REPROGRAMADA",
                EstadoCita.CONFIRMADA, EstadoCita.CONFIRMADA,
                fechaAnterior, horaAnterior, fechaNueva, horaNueva,
                obs.toString());

        return toResponse(cita);
    }

    @Transactional
    public CitaResponse cancelarCita(Long id, UsuarioPrincipal principal, String observacion) {
        Cita cita = obtenerCitaBloqueada(id);
        autorizacionService.validarGestionCita(cita, principal, null);

        if (cita.getEstadoCita() == EstadoCita.ATENDIDA) {
            throw new BusinessRuleException("No se puede cancelar una cita que ya fue ATENDIDA");
        }
        if (cita.getEstadoCita() == EstadoCita.NO_ASISTIO) {
            throw new BusinessRuleException("No se puede cancelar una cita marcada como NO_ASISTIO");
        }
        if (cita.getEstadoCita() == EstadoCita.CANCELADA) {
            throw new BusinessRuleException("La cita ya se encuentra CANCELADA");
        }
        validarVentanaPaciente(cita, principal);

        Usuario actor = obtenerActor(principal);
        EstadoCita estadoAnterior = cita.getEstadoCita();
        cita.setEstadoCita(EstadoCita.CANCELADA);
        cita = citaRepository.save(cita);

        historialCitaService.registrar(cita, actor, "CANCELADA",
                estadoAnterior, EstadoCita.CANCELADA,
                null, null, null, null,
                observacion);

        return toResponse(cita);
    }

    @Transactional
    public CitaResponse registrarLlegada(Long id, UsuarioPrincipal principal) {
        Long sedeRecepcionista = autorizacionService.sedeDeRecepcionista(principal);
        Cita cita = obtenerCitaBloqueada(id);
        validarSedeRecepcionista(cita, sedeRecepcionista);

        if (cita.getEstadoCita() != EstadoCita.CONFIRMADA) {
            throw new BusinessRuleException("Solo se puede registrar la llegada de una cita CONFIRMADA");
        }
        if (cita.getFechaHoraLlegada() != null) {
            throw new BusinessRuleException("La llegada de esta cita ya fue registrada");
        }

        Usuario actor = obtenerActor(principal);
        cita.setFechaHoraLlegada(LocalDateTime.now(ZONA_LIMA));
        cita = citaRepository.save(cita);

        historialCitaService.registrar(cita, actor, "LLEGADA_REGISTRADA",
                EstadoCita.CONFIRMADA, EstadoCita.CONFIRMADA,
                null, null, null, null,
                "Llegada del paciente registrada");

        return toResponse(cita);
    }

    @Transactional
    public CitaResponse marcarNoAsistio(Long id, UsuarioPrincipal principal) {
        Long sedeRecepcionista = autorizacionService.sedeDeRecepcionista(principal);
        Cita cita = obtenerCitaBloqueada(id);
        validarSedeRecepcionista(cita, sedeRecepcionista);

        if (cita.getEstadoCita() != EstadoCita.CONFIRMADA) {
            throw new BusinessRuleException("Solo se puede marcar NO_ASISTIO una cita CONFIRMADA");
        }
        if (cita.getFechaHoraLlegada() != null) {
            throw new BusinessRuleException("No se puede marcar NO_ASISTIO una cita con llegada registrada");
        }

        int duracionMinutos = duracionCita(cita.getEspecialidad());
        ZonedDateTime finCita = LocalDateTime.of(cita.getFechaCita(), cita.getHoraCita())
                .atZone(ZONA_LIMA)
                .plusMinutes(duracionMinutos);
        if (ZonedDateTime.now(ZONA_LIMA).isBefore(finCita)) {
            throw new BusinessRuleException("No se puede marcar NO_ASISTIO antes de que finalice la cita");
        }

        Usuario actor = obtenerActor(principal);
        cita.setEstadoCita(EstadoCita.NO_ASISTIO);
        cita = citaRepository.save(cita);

        historialCitaService.registrar(cita, actor, "NO_ASISTIO",
                EstadoCita.CONFIRMADA, EstadoCita.NO_ASISTIO,
                null, null, null, null,
                "Paciente no se presentó");

        return toResponse(cita);
    }


    @Transactional
    public CitaResponse cambiarEstado(Long id, String valor, UsuarioPrincipal principal, String observacion) {
        EstadoCita nuevoEstado = parsearEstado(valor);

        if (nuevoEstado == EstadoCita.CANCELADA) {
            return cancelarCita(id, principal, observacion);
        }

        Cita cita = obtenerCitaBloqueada(id);
        autorizacionService.validarAtencionCita(cita, principal);

        EstadoCita estadoAnterior = cita.getEstadoCita();

        if (estadoAnterior == EstadoCita.NO_ASISTIO
                && nuevoEstado == EstadoCita.ATENDIDA) {
            throw new BusinessRuleException("No se puede marcar como ATENDIDA una cita marcada como NO_ASISTIO");
        }
        if (estadoAnterior == EstadoCita.ATENDIDA || estadoAnterior == EstadoCita.CANCELADA) {
            throw new BusinessRuleException("La cita está " + estadoAnterior + " y su estado ya no puede modificarse");
        }
        if (nuevoEstado == estadoAnterior) {
            throw new BusinessRuleException("La cita ya se encuentra en estado " + nuevoEstado);
        }
        if (nuevoEstado != EstadoCita.ATENDIDA) {
            throw new BusinessRuleException("Transición de estado no permitida: " + estadoAnterior + " -> " + nuevoEstado);
        }

        Usuario actor = obtenerActor(principal);
        cita.setEstadoCita(nuevoEstado);
        cita = citaRepository.save(cita);

        historialCitaService.registrar(cita, actor, "CAMBIO_ESTADO",
                estadoAnterior, nuevoEstado,
                null, null, null, null,
                observacion);

        return toResponse(cita);
    }


    @Transactional(readOnly = true)
    public List<CitaResponse> listarCitas(LocalDate fecha, Long medicoId, Long pacienteId,
                                          Long sedeId, Long especialidadId, String estado,
                                          UsuarioPrincipal principal) {

        final EstadoCita estadoFiltro = (estado == null || estado.isBlank()) ? null : parsearEstado(estado);
        Long sedeRecepcion = principal.tieneRol("RECEPCIONISTA")
                ? autorizacionService.sedeDeRecepcionista(principal) : null;

        return citaRepository.findAll().stream()
                .filter(c -> principal.tieneRol("ADMINISTRADOR")
                        || (principal.tieneRol("RECEPCIONISTA")
                                && c.getSede().getIdSede().equals(sedeRecepcion))
                        || (principal.tieneRol("MEDICO")
                                && c.getMedico().getUsuario().getId().equals(principal.getId()))
                        || (principal.tieneRol("PACIENTE")
                                && c.getPaciente().getUsuario() != null
                                && c.getPaciente().getUsuario().getId().equals(principal.getId())))
                .filter(c -> fecha == null || c.getFechaCita().equals(fecha))
                .filter(c -> medicoId == null || c.getMedico().getId().equals(medicoId))
                .filter(c -> pacienteId == null || c.getPaciente().getId().equals(pacienteId))
                .filter(c -> sedeId == null || c.getSede().getIdSede().equals(sedeId))
                .filter(c -> especialidadId == null || c.getEspecialidad().getIdEspecialidad().equals(especialidadId))
                .filter(c -> estadoFiltro == null || c.getEstadoCita() == estadoFiltro)
                .sorted(Comparator.comparing(Cita::getFechaCita).thenComparing(Cita::getHoraCita))
                .map(this::toResponse)
                .toList();
    }

    private void validarCita(Paciente paciente, Medico medico, Especialidad especialidad, Sede sede,
                            LocalDate fecha, LocalTime hora, Long excluirCitaId) {

        Instant inicioCita = LocalDateTime.of(fecha, hora).atZone(ZONA_LIMA).toInstant();
        if (inicioCita.isBefore(clock.instant())) {
            throw new BusinessRuleException("No se puede agendar una cita en una fecha y hora pasadas");
        }
        if (sede.getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("La sede seleccionada está inactiva");
        }
        if (especialidad.getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("La especialidad seleccionada está inactiva");
        }
        if (medico.getUsuario().getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("El médico seleccionado está inactivo");
        }
        if (medico.getEspecialidad() == null || medico.getSede() == null) {
            throw new IllegalStateException("El médico no tiene especialidad y sede asignadas");
        }
        if (!medico.getEspecialidad().getIdEspecialidad().equals(especialidad.getIdEspecialidad())) {
            throw new BusinessRuleException("El médico seleccionado no atiende la especialidad indicada");
        }
        if (!medico.getSede().getIdSede().equals(sede.getIdSede())) {
            throw new BusinessRuleException("El médico seleccionado no atiende en la sede indicada");
        }

        int duracionMinutos = duracionCita(especialidad);
        validarDentroDeHorario(medico, fecha, hora, duracionMinutos);

        if (existeSolapamientoMedico(medico, fecha, hora, duracionMinutos, excluirCitaId)) {
            throw new BusinessRuleException("El médico ya tiene una cita registrada en esa fecha y hora");
        }

        if (existeSolapamientoPaciente(paciente, fecha, hora, duracionMinutos, excluirCitaId)) {
            throw new BusinessRuleException("El paciente ya tiene una cita registrada en esa fecha y hora");
        }
    }

    private void validarDentroDeHorario(Medico medico, LocalDate fecha, LocalTime hora,
            int duracionMinutos) {

        int diaSemana = fecha.getDayOfWeek().getValue(); // 1 = Lunes ... 7 = Domingo
        List<HorarioMedico> bloques = horarioMedicoRepository
                .findByMedicoIdAndDiaSemana(medico.getId(), diaSemana);

        boolean dentro = bloques.stream()
                .filter(b -> b.getEstado() == EstadoGenerico.ACTIVO)
                .anyMatch(b -> IntervaloCita.cabeEnHorario(
                        hora, duracionMinutos, b.getHoraInicio(), b.getHoraFin()));

        if (!dentro) {
            throw new BusinessRuleException("La fecha y hora solicitadas no están dentro de un horario de atención "
                    + "activo del médico");
        }
    }

    private boolean existeSolapamientoMedico(Medico medico, LocalDate fecha, LocalTime hora,
            int duracionMinutos, Long excluirCitaId) {
        return citaRepository.findByMedicoIdAndFechaCita(medico.getId(), fecha).stream()
                .anyMatch(cita -> cita.getEstadoCita() != EstadoCita.CANCELADA
                        && !Objects.equals(cita.getIdCita(), excluirCitaId)
                        && IntervaloCita.seSolapan(hora, duracionMinutos, cita.getHoraCita(),
                                duracionCita(cita.getEspecialidad())));
    }

    private boolean existeSolapamientoPaciente(Paciente paciente, LocalDate fecha, LocalTime hora,
            int duracionMinutos, Long excluirCitaId) {
        return citaRepository.findByPacienteIdAndFechaCita(paciente.getId(), fecha).stream()
                .anyMatch(cita -> cita.getEstadoCita() != EstadoCita.CANCELADA
                        && !Objects.equals(cita.getIdCita(), excluirCitaId)
                        && IntervaloCita.seSolapan(hora, duracionMinutos, cita.getHoraCita(),
                                duracionCita(cita.getEspecialidad())));
    }

    private int duracionCita(Especialidad especialidad) {
        if (especialidad == null || !DuracionCitaRules.esValida(especialidad.getDuracionCitaMin())) {
            throw new IllegalStateException("La especialidad no tiene una duración de cita válida");
        }
        return especialidad.getDuracionCitaMin();
    }

    private Medico bloquearMedico(Long medicoId) {
        return medicoRepository.findByIdForUpdate(medicoId)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado con ID: " + medicoId));
    }

    private Paciente bloquearPaciente(Long pacienteId) {
        return pacienteRepository.findByIdForUpdate(pacienteId)
                .orElseThrow(() -> new BusinessRuleException("Paciente no encontrado con ID: " + pacienteId));
    }


    private Usuario obtenerActor(UsuarioPrincipal principal) {
        return usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalStateException("La cuenta autenticada ya no existe"));
    }

    private void validarSedeRecepcionista(Cita cita, Long sedeRecepcionista) {
        if (!sedeRecepcionista.equals(cita.getSede().getIdSede())) {
            throw new AccessDeniedException("La cita no corresponde a la sede asignada al recepcionista");
        }
    }

    private void validarVentanaPaciente(Cita cita, UsuarioPrincipal principal) {
        if (!principal.tieneRol("PACIENTE")) {
            return;
        }

        Instant inicioCita = LocalDateTime.of(cita.getFechaCita(), cita.getHoraCita())
                .atZone(ZONA_LIMA)
                .toInstant();
        Instant limite = clock.instant().plus(Duration.ofHours(24));
        if (!inicioCita.isAfter(limite)) {
            throw new BusinessRuleException(
                    "El paciente solo puede cancelar o reprogramar citas con más de 24 horas de anticipación");
        }
    }

    private EstadoCita parsearEstado(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new BusinessRuleException("Debe indicar el estado de la cita");
        }
        try {
            return EstadoCita.valueOf(valor.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessRuleException("Estado de cita inválido: " + valor
                    + ". Valores permitidos: CONFIRMADA, ATENDIDA, CANCELADA, NO_ASISTIO");
        }
    }

    private Cita obtenerCitaBloqueada(Long id) {
        return citaRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Cita no encontrada con ID: " + id));
    }

    private Especialidad obtenerEspecialidad(Long id) {
        return especialidadRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Especialidad no encontrada con ID: " + id));
    }

    private Sede obtenerSede(Long id) {
        return sedeRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Sede no encontrada con ID: " + id));
    }

    private CitaResponse toResponse(Cita c) {
        var paciente = c.getPaciente();
        Usuario um = c.getMedico().getUsuario();
        return new CitaResponse(
                c.getIdCita(),
                paciente.getId(),
                paciente.getNombres() + " " + paciente.getApellidos(),
                paciente.getDni(),
                c.getMedico().getId(),
                um.getNombres() + " " + um.getApellidos(),
                c.getEspecialidad().getIdEspecialidad(),
                c.getEspecialidad().getNombre(),
                c.getSede().getIdSede(),
                c.getSede().getNombre(),
                c.getFechaCita(),
                c.getHoraCita(),
                c.getEstadoCita(),
                c.getFechaHoraLlegada(),
                c.getFechaCreacion(),
                c.getFechaActualizacion());
    }
}