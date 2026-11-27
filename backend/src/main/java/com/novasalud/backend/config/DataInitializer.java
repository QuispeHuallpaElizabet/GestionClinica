package com.novasalud.backend.config;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Stream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.entity.Especialidad;
import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Paciente;
import com.novasalud.backend.entity.Recepcionista;
import com.novasalud.backend.entity.Rol;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.entity.UsuarioRol;
import com.novasalud.backend.enums.EstadoGenerico;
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
    private static final String SEDE_PRUEBAS = "Sede de Pruebas NovaSalud";
    private static final String ESPECIALIDAD_PRUEBAS = "Medicina General (Pruebas)";
    private static final int DURACION_CITA_PRUEBAS_MIN = 30;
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
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    @Value("${novasalud.bootstrap-admin.nombres:}")          private String nombres;
    @Value("${novasalud.bootstrap-admin.apellidos:}")        private String apellidos;
    @Value("${novasalud.bootstrap-admin.dni:}")              private String dni;
    @Value("${novasalud.bootstrap-admin.telefono:}")         private String telefono;
    @Value("${novasalud.bootstrap-admin.correo:}")           private String correo;
    @Value("${novasalud.bootstrap-admin.password:}")         private String contrasena;
    @Value("${novasalud.bootstrap-admin.fecha-nacimiento:}") private String fechaNacimiento;

    public DataInitializer(RolRepository rolRepository, UsuarioRepository usuarioRepository,
            UsuarioRolRepository usuarioRolRepository, PacienteRepository pacienteRepository,
            MedicoRepository medicoRepository, RecepcionistaRepository recepcionistaRepository,
            SedeRepository sedeRepository, EspecialidadRepository especialidadRepository,
            HorarioMedicoRepository horarioMedicoRepository, PasswordEncoder passwordEncoder,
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
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(String... args) {
        ROLES.forEach(nombre -> rolRepository.findByNombre(nombre)
                .orElseGet(() -> rolRepository.save(new Rol(nombre))));

        if (usuarioRepository.count() == 0) {
            crearAdministradorInicial();
        }
        if (environment.acceptsProfiles(Profiles.of("local"))) {
            crearCuentasPruebaLocales();
        }
    }

    // ─── Administrador inicial ────────────────────────────────────────

    private void crearAdministradorInicial() {
        if (Stream.of(nombres, apellidos, dni, telefono, correo, contrasena, fechaNacimiento)
                .anyMatch(String::isBlank)) {
            throw new IllegalStateException(
                    "La base está vacía: configure novasalud.bootstrap-admin.* para crear el administrador inicial");
        }
        Usuario admin = new Usuario(nombres.trim(), apellidos.trim(), dni.trim(), telefono.trim(),
                correo.trim(), EstadoGenerico.ACTIVO, passwordEncoder.encode(contrasena),
                LocalDate.parse(fechaNacimiento.trim()));
        admin.setCambioContrasenaObligatorio(false);
        asignarRol(usuarioRepository.save(admin), "ADMINISTRADOR");
    }

    // ─── Cuentas de prueba (solo perfil local) ────────────────────────

    private void crearCuentasPruebaLocales() {
        String staffPwd = env("novasalud.test-data.staff-password");
        String p1Pwd    = env("novasalud.test-data.patient-1-password");
        String p2Pwd    = env("novasalud.test-data.patient-2-password");
        String m1       = env("novasalud.test-data.doctor-1-email");
        String m2       = env("novasalud.test-data.doctor-2-email");
        String m3       = env("novasalud.test-data.doctor-3-email");
        String rec      = env("novasalud.test-data.receptionist-email");
        String p1       = env("novasalud.test-data.patient-1-email");
        String p2       = env("novasalud.test-data.patient-2-email");

        if (Stream.of(staffPwd, p1Pwd, p2Pwd, m1, m2, m3, rec, p1, p2)
                .anyMatch(v -> v == null || v.isBlank())) {
            logger.warn("No se crearon cuentas de prueba locales: faltan propiedades novasalud.test-data.*");
            return;
        }

        // ✅ FIX: el staff DEBE usar la contraseña temporal (debe cambiarla al primer login),
        //         los pacientes NO deben usar la temporal y deben ser distintas entre sí.
        if (!SecurityConstants.TEMPORARY_STAFF_PASSWORD.equals(staffPwd)
                || SecurityConstants.TEMPORARY_STAFF_PASSWORD.equals(p1Pwd)
                || SecurityConstants.TEMPORARY_STAFF_PASSWORD.equals(p2Pwd)
                || p1Pwd.equals(p2Pwd)) {
            logger.warn("No se crearon cuentas de prueba locales: revise las contraseñas de novasalud.test-data.*");
            return;
        }

        Sede sede = obtenerOCrear(SEDE_PRUEBAS,
                sedeRepository.findAll().stream()
                        .filter(s -> s.getNombre().equalsIgnoreCase(SEDE_PRUEBAS)).toList(),
                () -> sedeRepository.save(new Sede(SEDE_PRUEBAS,
                        "Av. Los Álamos 123, Lima", "014567890", EstadoGenerico.ACTIVO)),
                Sede::getEstado);
        if (sede == null) return;

        Especialidad esp = obtenerOCrear(ESPECIALIDAD_PRUEBAS,
                especialidadRepository.findAll().stream()
                        .filter(e -> e.getNombre().equalsIgnoreCase(ESPECIALIDAD_PRUEBAS)).toList(),
                () -> especialidadRepository.save(new Especialidad(ESPECIALIDAD_PRUEBAS,
                        DURACION_CITA_PRUEBAS_MIN, EstadoGenerico.ACTIVO)),
                Especialidad::getEstado);
        if (esp == null) return;

        crearPaciente(p1, "Nadia", "Rojas", "70000015", p1Pwd);
        crearPaciente(p2, "Diego", "Salas", "70000016", p2Pwd);
        crearRecepcionista(rec, sede, staffPwd);
        crearMedico(m1, "Elena", "Vargas", "70000011", "CMP-DEMO-001", 1, sede, esp, staffPwd);
        crearMedico(m2, "Marco", "Quispe", "70000012", "CMP-DEMO-002", 3, sede, esp, staffPwd);
        crearMedico(m3, "Lucia", "Paredes", "70000013", "CMP-DEMO-003", 5, sede, esp, staffPwd);
    }

    /**
     * Busca un registro por nombre: si hay 0 lo crea, si hay 1 y está activo lo reutiliza,
     * si hay >1 o está inactivo devuelve null.
     */
    private <T> T obtenerOCrear(String descripcion, List<T> coincidencias,
            Supplier<T> crear, Function<T, EstadoGenerico> estado) {
        if (coincidencias.size() > 1) {
            logger.error("Hay más de un registro llamado {}; se omite.", descripcion);
            return null;
        }
        if (coincidencias.isEmpty()) {
            return crear.get();
        }
        T existente = coincidencias.get(0);
        if (estado.apply(existente) != EstadoGenerico.ACTIVO) {
            logger.warn("El registro {} existe pero está inactivo; se omite.", descripcion);
            return null;
        }
        return existente;
    }

    // ─── Helpers de creación ─────────────────────────────────────────

    private void crearMedico(String correo, String nombres, String apellidos, String dni,
            String colegiatura, int diaSemana, Sede sede, Especialidad esp, String pwd) {
        if (usuarioRepository.findByCorreoIgnoreCase(correo).isPresent()) return;
        Usuario u = crearUsuario(correo, nombres, apellidos, dni, pwd, true);
        Medico m = medicoRepository.save(new Medico(u, esp, sede, colegiatura));
        asignarRol(u, "MEDICO");
        horarioMedicoRepository.save(new HorarioMedico(m, diaSemana,
                LocalTime.of(9, 0), LocalTime.of(17, 0)));
        logger.info("Se creó la cuenta local de médico {}.", correo);
    }

    private void crearRecepcionista(String correo, Sede sede, String pwd) {
        if (usuarioRepository.findByCorreoIgnoreCase(correo).isPresent()) return;
        Usuario u = crearUsuario(correo, "Paola", "Mendoza", "70000014", pwd, true);
        recepcionistaRepository.save(new Recepcionista(u, sede));
        asignarRol(u, "RECEPCIONISTA");
        logger.info("Se creó la cuenta local de recepción {}.", correo);
    }

    private void crearPaciente(String correo, String nombres, String apellidos, String dni, String pwd) {
        if (usuarioRepository.findByCorreoIgnoreCase(correo).isPresent()) return;
        Usuario u = crearUsuario(correo, nombres, apellidos, dni, pwd, false);
        pacienteRepository.save(new Paciente(u, "HC-" + dni, null, null));
        asignarRol(u, "PACIENTE");
        logger.info("Se creó la cuenta local de paciente {}.", correo);
    }

    private Usuario crearUsuario(String correo, String nombres, String apellidos, String dni,
            String pwd, boolean cambiarPwd) {
       Usuario u = new Usuario(nombres, apellidos, dni, "9" + dni, correo,
        EstadoGenerico.ACTIVO, passwordEncoder.encode(pwd), LocalDate.of(1990, 1, 1));
        u.setCambioContrasenaObligatorio(cambiarPwd);
        return usuarioRepository.save(u);
    }

    private void asignarRol(Usuario usuario, String nombreRol) {
        Rol rol = rolRepository.findByNombre(nombreRol).orElseThrow(
                () -> new IllegalStateException("Falta el rol " + nombreRol));
        usuarioRolRepository.save(new UsuarioRol(usuario, rol, EstadoGenerico.ACTIVO));
    }

    private String env(String key) {
        return environment.getProperty(key);
    }
}