package com.novasalud.backend.service;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.AgendaCitaResponse;
import com.novasalud.backend.dto.DisponibilidadResponse;
import com.novasalud.backend.dto.MedicoActualizacionRequest;
import com.novasalud.backend.dto.MedicoPublicoResponse;
import com.novasalud.backend.dto.MedicoRegistroRequest;
import com.novasalud.backend.dto.MedicoResponse;
import com.novasalud.backend.entity.Cita;
import com.novasalud.backend.entity.Especialidad;
import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Rol;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.entity.UsuarioRol;
import com.novasalud.backend.enums.EstadoCita;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.CitaRepository;
import com.novasalud.backend.repository.EspecialidadRepository;
import com.novasalud.backend.repository.HorarioMedicoRepository;
import com.novasalud.backend.repository.MedicoRepository;
import com.novasalud.backend.repository.RolRepository;
import com.novasalud.backend.repository.SedeRepository;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.repository.UsuarioRolRepository;
import com.novasalud.backend.security.AutorizacionService;
import com.novasalud.backend.security.SecurityConstants;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.validation.DuracionCitaRules;

@Service
public class MedicoService {

    private static final int INTERVALO_GENERACION_MINUTOS = 15;
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");

    private final MedicoRepository medicoRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioRolRepository usuarioRolRepository;
    private final RolRepository rolRepository;
    private final SedeRepository sedeRepository;
    private final EspecialidadRepository especialidadRepository;
    private final HorarioMedicoRepository horarioRepository;
    private final CitaRepository citaRepository;
    private final PasswordEncoder passwordEncoder;
    private final AutorizacionService autorizacionService;
    private final CitaFuturaValidator citaFuturaValidator;
    private final Clock clock;

    @Autowired
    public MedicoService(MedicoRepository medicoRepository, UsuarioRepository usuarioRepository,
            UsuarioRolRepository usuarioRolRepository, RolRepository rolRepository,
            SedeRepository sedeRepository, EspecialidadRepository especialidadRepository,
            HorarioMedicoRepository horarioRepository, CitaRepository citaRepository,
            PasswordEncoder passwordEncoder, AutorizacionService autorizacionService,
            CitaFuturaValidator citaFuturaValidator) {
        this(medicoRepository, usuarioRepository, usuarioRolRepository, rolRepository,
                sedeRepository, especialidadRepository, horarioRepository, citaRepository,
                passwordEncoder, autorizacionService, citaFuturaValidator, Clock.systemUTC());
    }

    MedicoService(MedicoRepository medicoRepository, UsuarioRepository usuarioRepository,
            UsuarioRolRepository usuarioRolRepository, RolRepository rolRepository,
            SedeRepository sedeRepository, EspecialidadRepository especialidadRepository,
            HorarioMedicoRepository horarioRepository, CitaRepository citaRepository,
            PasswordEncoder passwordEncoder, AutorizacionService autorizacionService,
            CitaFuturaValidator citaFuturaValidator, Clock clock) {
        this.medicoRepository = medicoRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioRolRepository = usuarioRolRepository;
        this.rolRepository = rolRepository;
        this.sedeRepository = sedeRepository;
        this.especialidadRepository = especialidadRepository;
        this.horarioRepository = horarioRepository;
        this.citaRepository = citaRepository;
        this.passwordEncoder = passwordEncoder;
        this.autorizacionService = autorizacionService;
        this.citaFuturaValidator = citaFuturaValidator;
        this.clock = clock;
    }

    @Transactional
    public MedicoResponse crear(MedicoRegistroRequest request) {
        var datos = request.getDatosPersonales();
        if (usuarioRepository.existsByCorreoIgnoreCase(datos.getCorreo())) {
            throw new BusinessRuleException("Ya existe un usuario con ese correo");
        }
        if (usuarioRepository.existsByDni(datos.getDni())) {
            throw new BusinessRuleException("Ya existe un usuario con ese DNI");
        }
        if (medicoRepository.existsByNumeroColegiatura(request.getNumeroColegiatura())) {
            throw new BusinessRuleException("Ya existe un médico con ese número de colegiatura");
        }

        Sede sede = obtenerSedeActiva(request.getSedeId());
        Especialidad especialidad = obtenerEspecialidadActiva(request.getEspecialidadId());
        Rol rolMedico = rolRepository.findByNombre("MEDICO")
                .orElseThrow(() -> new BusinessRuleException("No existe el rol MEDICO"));

        Usuario usuario = new Usuario(datos.getNombres(), datos.getApellidos(), datos.getDni(),
                datos.getTelefono(), datos.getCorreo(), EstadoGenerico.ACTIVO,
                passwordEncoder.encode(SecurityConstants.TEMPORARY_STAFF_PASSWORD),
                datos.getFechaNacimiento());
        usuario.setCambioContrasenaObligatorio(true);
        usuario = usuarioRepository.save(usuario);

        Medico medico = new Medico(usuario, especialidad, sede, request.getNumeroColegiatura().trim());
        medico.setEstado(EstadoGenerico.ACTIVO);
        medico = medicoRepository.save(medico);
        usuarioRolRepository.save(new UsuarioRol(usuario, rolMedico, EstadoGenerico.ACTIVO));
        return respuesta(medico);
    }

    @Transactional(readOnly = true)
    public List<MedicoResponse> listar(UsuarioPrincipal principal) {
        if (autorizacionService.tieneRol(principal, "ADMINISTRADOR")) {
            return medicoRepository.findAll().stream().map(this::respuesta).toList();
        }
        var visibles = autorizacionService.medicosVisiblesEnSede(principal);
        return medicoRepository.findAll().stream()
                .filter(medico -> visibles.contains(medico.getId()))
                .map(this::respuesta)
                .toList();
    }

    @Transactional(readOnly = true)
    public MedicoResponse obtener(Long id, UsuarioPrincipal principal) {
        Medico medico = medicoRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
        autorizacionService.validarAgendaMedico(medico, principal);
        return respuesta(medico);
    }

    @Transactional(readOnly = true)
    public MedicoResponse obtenerDelUsuarioAutenticado(UsuarioPrincipal principal) {
        if (!principal.tieneRol("MEDICO")) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "La operación requiere un usuario médico");
        }
        Medico medico = medicoRepository.findByUsuarioId(principal.getId())
                .orElseThrow(() -> new BusinessRuleException("No se encontró el perfil del médico autenticado"));
        return respuesta(medico);
    }

    @Transactional
    public MedicoResponse actualizar(Long id, MedicoActualizacionRequest request) {
        Medico medico = medicoRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
        String colegiatura = request.getNumeroColegiatura().trim();
        if (!medico.getNumeroColegiatura().equalsIgnoreCase(colegiatura)
                && medicoRepository.existsByNumeroColegiatura(colegiatura)) {
            throw new BusinessRuleException("Ya existe otro médico con esa colegiatura");
        }
        Especialidad especialidad = obtenerEspecialidadActiva(request.getEspecialidadId());
        Sede sede = obtenerSedeActiva(request.getSedeId());
        citaFuturaValidator.validarCambioMedico(medico, sede, especialidad);
        medico.setEspecialidad(especialidad);
        medico.setSede(sede);
        medico.setNumeroColegiatura(colegiatura);
        return respuesta(medicoRepository.save(medico));
    }

    @Transactional
    public MedicoResponse cambiarEstado(Long id, boolean activo) {
        Medico medico = medicoRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
        if (!activo && medico.getEstado() == EstadoGenerico.ACTIVO) {
            citaFuturaValidator.validarDesactivacionMedico(id);
        }
        EstadoGenerico estado = activo ? EstadoGenerico.ACTIVO : EstadoGenerico.INACTIVO;
        medico.setEstado(estado);
        medico.getUsuario().setEstado(estado);
        usuarioRepository.save(medico.getUsuario());
        return respuesta(medicoRepository.save(medico));
    }

    @Transactional(readOnly = true)
    public List<DisponibilidadResponse> disponibilidad(LocalDate fecha, Long sedeId, Long especialidadId,
            UsuarioPrincipal principal) {
        if (fecha == null || sedeId == null || especialidadId == null) {
            throw new BusinessRuleException("Fecha, sedeId y especialidadId son obligatorios");
        }
        if (autorizacionService.tieneRol(principal, "RECEPCIONISTA")) {
            autorizacionService.validarSedeRecepcionista(principal, sedeId);
        }
        Sede sede = obtenerSedeActiva(sedeId);
        Especialidad especialidad = obtenerEspecialidadActiva(especialidadId);
        int duracionMinutos = duracionCita(especialidad);
        int dia = fecha.getDayOfWeek().getValue();
        List<DisponibilidadResponse> libres = new ArrayList<>();
        Instant ahora = clock.instant();

        for (Medico medico : medicoRepository.findByEstado(EstadoGenerico.ACTIVO)) {
            if (!medico.getSede().getIdSede().equals(sedeId)
                    || !medico.getEspecialidad().getIdEspecialidad().equals(especialidadId)
                    || medico.getUsuario().getEstado() != EstadoGenerico.ACTIVO) {
                continue;
            }
            List<Cita> citas = citaRepository.findByMedicoIdAndFechaCita(medico.getId(), fecha).stream()
                    .filter(c -> c.getEstadoCita() != EstadoCita.CANCELADA).toList();
            for (HorarioMedico horario : horarioRepository.findByMedicoIdAndDiaSemanaAndEstado(
                    medico.getId(), dia, EstadoGenerico.ACTIVO)) {
                LocalTime inicio = horario.getHoraInicio();
                while (IntervaloCita.cabeEnHorario(inicio, duracionMinutos,
                        horario.getHoraInicio(), horario.getHoraFin())) {
                    LocalTime fin = inicio.plusMinutes(duracionMinutos);
                    LocalTime slotInicio = inicio;
                    boolean pasado = fecha.atTime(slotInicio).atZone(ZONA_LIMA)
                            .toInstant().isBefore(ahora);
                    boolean ocupado = pasado || citas.stream().anyMatch(c -> {
                        return IntervaloCita.seSolapan(slotInicio, duracionMinutos, c.getHoraCita(),
                                duracionCita(c.getEspecialidad()));
                    });
                    if (!ocupado) {
                        Usuario u = medico.getUsuario();
                        libres.add(new DisponibilidadResponse(medico.getId(),
                                u.getNombres() + " " + u.getApellidos(), especialidad.getIdEspecialidad(),
                                especialidad.getNombre(), sede.getIdSede(), sede.getNombre(), fecha, inicio, fin));
                    }
                    inicio = inicio.plusMinutes(INTERVALO_GENERACION_MINUTOS);
                }
            }
        }
        libres.sort(Comparator.comparing(DisponibilidadResponse::horaInicio));
        return libres;
    }

    @Transactional(readOnly = true)
    public List<MedicoPublicoResponse> listarPorSedeYEspecialidad(Long sedeId, Long especialidadId) {
        obtenerSedeActiva(sedeId);
        obtenerEspecialidadActiva(especialidadId);
        return medicoRepository.findByEstado(EstadoGenerico.ACTIVO).stream()
                .filter(m -> m.getUsuario().getEstado() == EstadoGenerico.ACTIVO)
                .filter(m -> m.getSede() != null && m.getSede().getIdSede().equals(sedeId))
                .filter(m -> m.getEspecialidad() != null
                        && m.getEspecialidad().getIdEspecialidad().equals(especialidadId))
                .map(m -> new MedicoPublicoResponse(m.getId(), m.getUsuario().getNombres(),
                        m.getUsuario().getApellidos()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AgendaCitaResponse> agenda(Long medicoId, LocalDate fecha, String vista,
            UsuarioPrincipal principal) {
        if (fecha == null) throw new BusinessRuleException("La fecha es obligatoria");
        LocalDate desde = fecha;
        LocalDate hasta = fecha;
        if ("semanal".equalsIgnoreCase(vista)) {
            desde = fecha.with(DayOfWeek.MONDAY);
            hasta = fecha.with(DayOfWeek.SUNDAY);
        } else if (vista != null && !"diaria".equalsIgnoreCase(vista)) {
            throw new BusinessRuleException("La vista debe ser diaria o semanal");
        }
        Medico medico = medicoRepository.findById(medicoId)
                .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
        autorizacionService.validarAgendaMedico(medico, principal);
        return citaRepository.findByMedicoIdAndFechaCitaBetween(medicoId, desde, hasta).stream()
                .sorted(Comparator.comparing(Cita::getFechaCita).thenComparing(Cita::getHoraCita))
                .map(c -> new AgendaCitaResponse(c.getIdCita(), c.getPaciente().getId(),
                        c.getFechaCita(), c.getHoraCita(),
                        c.getPaciente().getNombres() + " " + c.getPaciente().getApellidos(),
                        "DNI", c.getPaciente().getDni(), c.getEspecialidad().getNombre(),
                        c.getSede().getNombre(), c.getEstadoCita()))
                .toList();
    }

    private Sede obtenerSedeActiva(Long id) {
        Sede sede = sedeRepository.findById(id).orElseThrow(() -> new BusinessRuleException("Sede no encontrada"));
        if (sede.getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("La sede está inactiva");
        }
        return sede;
    }

    private Especialidad obtenerEspecialidadActiva(Long id) {
        Especialidad especialidad = especialidadRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Especialidad no encontrada"));
        if (especialidad.getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("La especialidad está inactiva");
        }
        return especialidad;
    }

    private int duracionCita(Especialidad especialidad) {
        Integer duracion = especialidad.getDuracionCitaMin();
        if (!DuracionCitaRules.esValida(duracion)) {
            throw new IllegalStateException("La especialidad no tiene una duración de cita válida");
        }
        return duracion;
    }

    private MedicoResponse respuesta(Medico m) {
        Usuario u = m.getUsuario();
        return new MedicoResponse(m.getId(), u.getId(), u.getNombres(), u.getApellidos(), u.getDni(),
                u.getCorreo(), u.getTelefono(), m.getNumeroColegiatura(),
                m.getEspecialidad() == null ? null : m.getEspecialidad().getIdEspecialidad(),
                m.getEspecialidad() == null ? null : m.getEspecialidad().getNombre(),
                m.getSede() == null ? null : m.getSede().getIdSede(),
                m.getSede() == null ? null : m.getSede().getNombre(), m.getEstado());
    }
}
