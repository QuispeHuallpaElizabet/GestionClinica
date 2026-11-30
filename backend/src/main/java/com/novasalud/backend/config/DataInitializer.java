package com.novasalud.backend.config;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.entity.Cita;
import com.novasalud.backend.entity.Especialidad;
import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Paciente;
import com.novasalud.backend.entity.Recepcionista;
import com.novasalud.backend.entity.Rol;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.entity.UsuarioRol;
import com.novasalud.backend.enums.EstadoCita;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.repository.CitaRepository;
import com.novasalud.backend.repository.EspecialidadRepository;
import com.novasalud.backend.repository.HorarioMedicoRepository;
import com.novasalud.backend.repository.MedicoRepository;
import com.novasalud.backend.repository.PacienteRepository;
import com.novasalud.backend.repository.RecepcionistaRepository;
import com.novasalud.backend.repository.RolRepository;
import com.novasalud.backend.repository.SedeRepository;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.repository.UsuarioRolRepository;

import com.novasalud.backend.security.SecurityConstants;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);

    private static final int TOTAL_SEDES = 2;
    private static final int TOTAL_ESPECIALIDADES = 4;
    private static final int TOTAL_MEDICOS = 6;
    private static final int TOTAL_RECEPCIONISTAS = 2;
    private static final int TOTAL_PACIENTES = 12;
    private static final int CITAS_OBJETIVO_POR_PACIENTE = 2;

    private static final String PASSWORD_STAFF = SecurityConstants.TEMPORARY_STAFF_PASSWORD;
    private static final String PASSWORD_PACIENTE = "Paciente123*";

    private static final List<String> ROLES =
            List.of("ADMINISTRADOR", "MEDICO", "PACIENTE", "RECEPCIONISTA");

    private final RolRepository rolRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioRolRepository usuarioRolRepository;
    private final PacienteRepository pacienteRepository;
    private final MedicoRepository medicoRepository;
    private final RecepcionistaRepository recepcionistaRepository;
    private final SedeRepository sedeRepository;
    private final EspecialidadRepository especialidadRepository;
    private final HorarioMedicoRepository horarioMedicoRepository;
    private final CitaRepository citaRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    @Value("${novasalud.bootstrap-admin.nombres:}")
    private String nombresAdmin;

    @Value("${novasalud.bootstrap-admin.apellidos:}")
    private String apellidosAdmin;

    @Value("${novasalud.bootstrap-admin.dni:}")
    private String dniAdmin;

    @Value("${novasalud.bootstrap-admin.telefono:}")
    private String telefonoAdmin;

    @Value("${novasalud.bootstrap-admin.correo:}")
    private String correoAdmin;

    @Value("${novasalud.bootstrap-admin.password:}")
    private String passwordAdmin;

    @Value("${novasalud.bootstrap-admin.fecha-nacimiento:}")
    private String fechaNacimientoAdmin;

    public DataInitializer(
            RolRepository rolRepository,
            UsuarioRepository usuarioRepository,
            UsuarioRolRepository usuarioRolRepository,
            PacienteRepository pacienteRepository,
            MedicoRepository medicoRepository,
            RecepcionistaRepository recepcionistaRepository,
            SedeRepository sedeRepository,
            EspecialidadRepository especialidadRepository,
            HorarioMedicoRepository horarioMedicoRepository,
            CitaRepository citaRepository,
            PasswordEncoder passwordEncoder,
            Environment environment) {

        this.rolRepository = rolRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioRolRepository = usuarioRolRepository;
        this.pacienteRepository = pacienteRepository;
        this.medicoRepository = medicoRepository;
        this.recepcionistaRepository = recepcionistaRepository;
        this.sedeRepository = sedeRepository;
        this.especialidadRepository = especialidadRepository;
        this.horarioMedicoRepository = horarioMedicoRepository;
        this.citaRepository = citaRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(String... args) {
        ROLES.forEach(nombre ->
                rolRepository.findByNombre(nombre)
                        .orElseGet(() -> rolRepository.save(new Rol(nombre))));

        if (usuarioRepository.count() == 0) {
            crearAdministradorInicial();
        }

        if (environment.acceptsProfiles(Profiles.of("local"))) {
            crearDatosDePruebaLocales();
        }
    }

    private void crearAdministradorInicial() {
        if (List.of(nombresAdmin, apellidosAdmin, dniAdmin, telefonoAdmin,
                correoAdmin, passwordAdmin, fechaNacimientoAdmin)
                .stream().anyMatch(valor -> valor == null || valor.isBlank())) {
            throw new IllegalStateException(
                    "La base está vacía: configure novasalud.bootstrap-admin.* para crear el administrador inicial");
        }

        Usuario admin = new Usuario(
                nombresAdmin.trim(),
                apellidosAdmin.trim(),
                dniAdmin.trim(),
                telefonoAdmin.trim(),
                correoAdmin.trim(),
                EstadoGenerico.ACTIVO,
                passwordEncoder.encode(passwordAdmin),
                LocalDate.parse(fechaNacimientoAdmin.trim()));

        admin.setCambioContrasenaObligatorio(false);
        admin = usuarioRepository.save(admin);
        asignarRol(admin, "ADMINISTRADOR");
    }

    private void crearDatosDePruebaLocales() {
        List<Sede> sedes = completarSedes();
        List<Especialidad> especialidades = completarEspecialidades();

        if (sedes.size() < TOTAL_SEDES || especialidades.size() < TOTAL_ESPECIALIDADES) {
            logger.warn("No se pudieron preparar las sedes o especialidades necesarias. Se omite la carga de prueba.");
            return;
        }

        completarMedicos(sedes, especialidades);
        completarRecepcionistas(sedes);
        completarPacientes();

        List<Medico> medicos = medicoRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Medico::getId))
                .toList();

        List<Paciente> pacientes = pacienteRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Paciente::getId))
                .toList();

        asegurarCuentasDePacientes(pacientes);

        Map<Long, HorarioMedico> horarioPorMedico = completarHorarios(medicos);
        crearCitasDePrueba(pacientes, medicos, horarioPorMedico);

        logger.info("Carga local finalizada. Sedes: {}, especialidades: {}, médicos: {}, recepcionistas: {}, pacientes: {}.",
                sedeRepository.count(), especialidadRepository.count(), medicoRepository.count(),
                recepcionistaRepository.count(), pacienteRepository.count());
    }

    private List<Sede> completarSedes() {
        List<Sede> sedes = sedeRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Sede::getIdSede))
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);

        String[][] datos = {
                {"Sede Central NovaSalud", "Av. Arequipa 1450, Lince, Lima", "014567890"},
                {"Sede San Miguel NovaSalud", "Av. La Marina 2200, San Miguel, Lima", "014567891"}
        };

        for (String[] dato : datos) {
            if (sedes.size() >= TOTAL_SEDES) {
                break;
            }

            boolean existe = sedes.stream()
                    .anyMatch(sede -> sede.getNombre().equalsIgnoreCase(dato[0]));

            if (!existe) {
                Sede nueva = sedeRepository.save(new Sede(
                        dato[0], dato[1], dato[2], EstadoGenerico.ACTIVO));
                sedes.add(nueva);
            }
        }

        return sedes.stream()
                .sorted(Comparator.comparing(Sede::getIdSede))
                .toList();
    }

    private List<Especialidad> completarEspecialidades() {
        List<Especialidad> especialidades = especialidadRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Especialidad::getIdEspecialidad))
                .collect(ArrayList::new, ArrayList::add, ArrayList::addAll);

        Object[][] datos = {
                {"Medicina General", 30},
                {"Cardiología", 45},
                {"Dermatología", 30},
                {"Pediatría", 30}
        };

        for (Object[] dato : datos) {
            if (especialidades.size() >= TOTAL_ESPECIALIDADES) {
                break;
            }

            String nombre = (String) dato[0];
            boolean existe = especialidades.stream()
                    .anyMatch(especialidad -> especialidad.getNombre().equalsIgnoreCase(nombre));

            if (!existe) {
                Especialidad nueva = especialidadRepository.save(new Especialidad(
                        nombre, (Integer) dato[1], EstadoGenerico.ACTIVO));
                especialidades.add(nueva);
            }
        }

        return especialidades.stream()
                .sorted(Comparator.comparing(Especialidad::getIdEspecialidad))
                .toList();
    }

    private void completarMedicos(List<Sede> sedes, List<Especialidad> especialidades) {
        String[][] datos = {
                {"Elena", "Vargas", "72000001", "elena.vargas@novasalud.test", "CMP-DEMO-101"},
                {"Marco", "Quispe", "72000002", "marco.quispe@novasalud.test", "CMP-DEMO-102"},
                {"Lucia", "Paredes", "72000003", "lucia.paredes@novasalud.test", "CMP-DEMO-103"},
                {"Sofia", "Ramirez", "72000004", "sofia.ramirez@novasalud.test", "CMP-DEMO-104"},
                {"Andres", "Castillo", "72000005", "andres.castillo@novasalud.test", "CMP-DEMO-105"},
                {"Valeria", "Torres", "72000006", "valeria.torres@novasalud.test", "CMP-DEMO-106"}
        };

        List<Medico> existentes = medicoRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(Medico::getId))
                .toList();

        for (int i = existentes.size(); i < TOTAL_MEDICOS && i < datos.length; i++) {
            String[] dato = datos[i];

            if (usuarioRepository.existsByCorreoIgnoreCase(dato[3])
                    || medicoRepository.existsByNumeroColegiatura(dato[4])) {
                logger.warn("No se creó el médico de prueba {} porque su correo o colegiatura ya existe.", dato[3]);
                continue;
            }

            Usuario usuario = crearUsuario(
                    dato[0], dato[1], dato[2], "92" + String.format("%07d", i + 1),
                    dato[3], PASSWORD_STAFF, true,
                    LocalDate.of(1985 + i, 2 + (i % 9), 10 + i));

            Medico medico = medicoRepository.save(new Medico(
                    usuario,
                    especialidades.get(i % especialidades.size()),
                    sedes.get(i % sedes.size()),
                    dato[4]));

            asignarRol(usuario, "MEDICO");
            logger.info("Se creó el médico de prueba {}.", medico.getUsuario().getCorreo());
        }
    }

    private void completarRecepcionistas(List<Sede> sedes) {
        String[][] datos = {
                {"Paola", "Mendoza", "73000001", "paola.mendoza@novasalud.test"},
                {"Carla", "Flores", "73000002", "carla.flores@novasalud.test"}
        };

        long cantidad = recepcionistaRepository.count();

        for (int i = (int) cantidad; i < TOTAL_RECEPCIONISTAS && i < datos.length; i++) {
            String[] dato = datos[i];

            if (usuarioRepository.existsByCorreoIgnoreCase(dato[3])) {
                logger.warn("No se creó la recepcionista {} porque el correo ya existe.", dato[3]);
                continue;
            }

            Usuario usuario = crearUsuario(
                    dato[0], dato[1], dato[2], "93" + String.format("%07d", i + 1),
                    dato[3], PASSWORD_STAFF, true,
                    LocalDate.of(1990 + i, 4 + i, 12 + i));

            recepcionistaRepository.save(new Recepcionista(usuario, sedes.get(i % sedes.size())));
            asignarRol(usuario, "RECEPCIONISTA");
        }
    }

    private void completarPacientes() {
        String[][] datos = {
                {"Nadia", "Rojas", "71000001", "nadia.rojas@novasalud.test"},
                {"Diego", "Salas", "71000002", "diego.salas@novasalud.test"},
                {"Camila", "Herrera", "71000003", "camila.herrera@novasalud.test"},
                {"Mateo", "Cruz", "71000004", "mateo.cruz@novasalud.test"},
                {"Valentina", "Reyes", "71000005", "valentina.reyes@novasalud.test"},
                {"Sebastian", "Molina", "71000006", "sebastian.molina@novasalud.test"},
                {"Luciana", "Navarro", "71000007", "luciana.navarro@novasalud.test"},
                {"Gabriel", "Vega", "71000008", "gabriel.vega@novasalud.test"},
                {"Daniela", "Ortiz", "71000009", "daniela.ortiz@novasalud.test"},
                {"Thiago", "Ramos", "71000010", "thiago.ramos@novasalud.test"},
                {"Fernanda", "Silva", "71000011", "fernanda.silva@novasalud.test"},
                {"Joaquin", "Medina", "71000012", "joaquin.medina@novasalud.test"}
        };

        long cantidad = pacienteRepository.count();

        for (int i = (int) cantidad; i < TOTAL_PACIENTES && i < datos.length; i++) {
            String[] dato = datos[i];

            if (usuarioRepository.existsByCorreoIgnoreCase(dato[3])
                    || usuarioRepository.existsByDni(dato[2])
                    || pacienteRepository.existsByDni(dato[2])) {
                logger.warn("No se creó el paciente de prueba {} porque su correo o DNI ya existe.", dato[3]);
                continue;
            }

            Usuario usuario = crearUsuario(
                    dato[0], dato[1], dato[2], "91" + String.format("%07d", i + 1),
                    dato[3], PASSWORD_PACIENTE, false,
                    LocalDate.of(1995 + (i % 10), 1 + (i % 12), 5 + i));

            Paciente paciente = new Paciente(
                    usuario, "HC-" + dato[2], null, null);

            pacienteRepository.save(paciente);
            asignarRol(usuario, "PACIENTE");
        }
    }

    private void asegurarCuentasDePacientes(List<Paciente> pacientes) {
        for (Paciente paciente : pacientes) {
            Usuario usuario = paciente.getUsuario();

            if (usuario == null) {
                if (usuarioRepository.existsByCorreoIgnoreCase(paciente.getCorreo())
                        || usuarioRepository.existsByDni(paciente.getDni())) {
                    logger.warn("No se pudo crear una cuenta para el paciente {}: correo o DNI ya registrado.",
                            paciente.getDni());
                    continue;
                }

                usuario = crearUsuario(
                        paciente.getNombres(),
                        paciente.getApellidos(),
                        paciente.getDni(),
                        paciente.getTelefono(),
                        paciente.getCorreo(),
                        PASSWORD_PACIENTE,
                        false,
                        paciente.getFechaNacimiento());

                paciente.setUsuario(usuario);
                pacienteRepository.save(paciente);
            }

            asignarRol(usuario, "PACIENTE");
        }
    }

    private Map<Long, HorarioMedico> completarHorarios(List<Medico> medicos) {
        Map<Long, HorarioMedico> horarioPorMedico = new HashMap<>();

        for (int i = 0; i < medicos.size(); i++) {
            Medico medico = medicos.get(i);
            List<HorarioMedico> existentes = horarioMedicoRepository.findByMedicoId(medico.getId());

            Set<Integer> diasOcupados = new HashSet<>();
            existentes.forEach(horario -> diasOcupados.add(horario.getDiaSemana()));

            int diaPreferido = (i % 7) + 1;
            int diaElegido = diaPreferido;

            for (int intento = 0; intento < 7; intento++) {
                int candidato = ((diaPreferido - 1 + intento) % 7) + 1;
                if (!diasOcupados.contains(candidato)) {
                    diaElegido = candidato;
                    break;
                }
            }

            final int diaHorario = diaElegido;
            HorarioMedico horario = existentes.stream()
                    .filter(h -> h.getDiaSemana() == diaHorario)
                    .findFirst()
                    .orElse(null);

            if (horario == null) {
                LocalTime inicio = LocalTime.of(8 + (i % 8), 0);
                LocalTime fin = inicio.plusHours(6);

                horario = horarioMedicoRepository.save(
                        new HorarioMedico(medico, diaElegido, inicio, fin));

                logger.info("Se agregó horario para el médico {}: día {}, {} a {}.",
                        medico.getUsuario().getCorreo(), diaElegido, inicio, fin);
            }

            horarioPorMedico.put(medico.getId(), horario);
        }

        return horarioPorMedico;
    }

    private void crearCitasDePrueba(
            List<Paciente> pacientes,
            List<Medico> medicos,
            Map<Long, HorarioMedico> horarioPorMedico) {

        if (medicos.isEmpty()) {
            logger.warn("No hay médicos para generar citas de prueba.");
            return;
        }

        for (int i = 0; i < pacientes.size(); i++) {
            Paciente paciente = pacientes.get(i);
            List<Cita> citasExistentes = citaRepository.findByPacienteId(paciente.getId());

            int faltantes = Math.max(0, CITAS_OBJETIVO_POR_PACIENTE - citasExistentes.size());

            for (int j = 0; j < faltantes; j++) {
                boolean futura = (citasExistentes.size() + j) > 0;
                boolean creada = false;

                for (int intento = 0; intento < medicos.size(); intento++) {
                    Medico medico = medicos.get((i + j + intento) % medicos.size());
                    HorarioMedico horario = horarioPorMedico.get(medico.getId());

                    if (horario == null) {
                        continue;
                    }

                    if (citaRepository.existeCitaPacienteSede(
                            paciente.getId(), medico.getSede().getIdSede())) {
                        continue;
                    }

                    SlotCita slot = buscarSlotDisponible(paciente, medico, horario, futura);

                    if (slot == null) {
                        continue;
                    }

                    Cita cita = new Cita(
                            paciente,
                            medico,
                            medico.getEspecialidad(),
                            medico.getSede(),
                            slot.fecha(),
                            slot.hora(),
                            "Consulta de prueba - " + motivoDemo(i, j));

                    EstadoCita estado = futura
                            ? EstadoCita.CONFIRMADA
                            : estadoPasado(i + j);

                    cita.setEstadoCita(estado);

                    if (estado == EstadoCita.ATENDIDA) {
                        cita.setFechaHoraLlegada(
                                LocalDateTime.of(slot.fecha(), slot.hora().minusMinutes(10)));
                    }

                    citaRepository.save(cita);
                    creada = true;

                    logger.info("Se creó cita de prueba para paciente {}, médico {}, fecha {}, estado {}.",
                            paciente.getCorreo(), medico.getUsuario().getCorreo(), slot.fecha(), estado);
                    break;
                }

                if (!creada) {
                    logger.warn("No se encontró un horario disponible para generar una cita del paciente {}.",
                            paciente.getCorreo());
                }
            }
        }
    }

    private SlotCita buscarSlotDisponible(
            Paciente paciente,
            Medico medico,
            HorarioMedico horario,
            boolean futura) {

        LocalDate hoy = LocalDate.now();
        DayOfWeek diaSemana = DayOfWeek.of(horario.getDiaSemana());

        LocalDate fechaBase = futura
                ? hoy.plusDays(1).with(TemporalAdjusters.nextOrSame(diaSemana))
                : hoy.minusDays(1).with(TemporalAdjusters.previousOrSame(diaSemana));

        int duracion = medico.getEspecialidad().getDuracionCitaMin();

        for (int semana = 0; semana < 20; semana++) {
            LocalDate fecha = futura
                    ? fechaBase.plusWeeks(semana)
                    : fechaBase.minusWeeks(semana);

            if (futura && !fecha.isAfter(hoy)) {
                continue;
            }
            if (!futura && !fecha.isBefore(hoy)) {
                continue;
            }

            List<Cita> citasPacienteEseDia =
                    citaRepository.findByPacienteIdAndFechaCita(paciente.getId(), fecha);

            if (!citasPacienteEseDia.isEmpty()) {
                continue;
            }

            LocalTime hora = horario.getHoraInicio();

            while (!hora.plusMinutes(duracion).isAfter(horario.getHoraFin())) {
                boolean ocupado = citaRepository.existsByMedicoIdAndFechaCitaAndHoraCita(
                        medico.getId(), fecha, hora);

                if (!ocupado) {
                    return new SlotCita(fecha, hora);
                }

                hora = hora.plusMinutes(duracion);
            }
        }

        return null;
    }

    private EstadoCita estadoPasado(int indice) {
        return switch (Math.floorMod(indice, 3)) {
            case 0 -> EstadoCita.ATENDIDA;
            case 1 -> EstadoCita.CANCELADA;
            default -> EstadoCita.NO_ASISTIO;
        };
    }

    private String motivoDemo(int paciente, int cita) {
        String[] motivos = {
                "Control médico general",
                "Evaluación y seguimiento",
                "Consulta por molestias recientes",
                "Revisión preventiva",
                "Control de salud"
        };
        return motivos[Math.floorMod(paciente + cita, motivos.length)];
    }

    private Usuario crearUsuario(
            String nombres,
            String apellidos,
            String dni,
            String telefono,
            String correo,
            String password,
            boolean cambioPasswordObligatorio,
            LocalDate fechaNacimiento) {

        Usuario usuario = new Usuario(
                nombres,
                apellidos,
                dni,
                telefono,
                correo,
                EstadoGenerico.ACTIVO,
                passwordEncoder.encode(password),
                fechaNacimiento);

        usuario.setCambioContrasenaObligatorio(cambioPasswordObligatorio);
        return usuarioRepository.save(usuario);
    }

    private void asignarRol(Usuario usuario, String nombreRol) {
        Rol rol = rolRepository.findByNombre(nombreRol)
                .orElseThrow(() -> new IllegalStateException("Falta el rol " + nombreRol));

        boolean yaAsignado = usuarioRolRepository
                .findByUsuarioIdAndRolId(usuario.getId(), rol.getId())
                .isPresent();

        if (!yaAsignado) {
            usuarioRolRepository.save(new UsuarioRol(usuario, rol, EstadoGenerico.ACTIVO));
        }
    }

    private record SlotCita(LocalDate fecha, LocalTime hora) {
    }
}
