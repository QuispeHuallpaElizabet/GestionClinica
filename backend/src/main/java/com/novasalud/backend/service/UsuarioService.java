package com.novasalud.backend.service;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.DatosPersonalesRequest;
import com.novasalud.backend.dto.EmpleadoRegistroRequest;
import com.novasalud.backend.dto.UsuarioActualizacionRequest;
import com.novasalud.backend.dto.UsuarioResponse;
import com.novasalud.backend.dto.UsuarioRolRequest;
import com.novasalud.backend.dto.UsuarioRolResponse;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Paciente;
import com.novasalud.backend.entity.Rol;
import com.novasalud.backend.entity.Recepcionista;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.entity.UsuarioRol;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.RecepcionistaRepository;
import com.novasalud.backend.repository.RolRepository;
import com.novasalud.backend.repository.SedeRepository;
import com.novasalud.backend.repository.MedicoRepository;
import com.novasalud.backend.repository.PacienteRepository;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.repository.UsuarioRolRepository;
import com.novasalud.backend.security.SecurityConstants;
import com.novasalud.backend.security.UsuarioPrincipal;

@Service
public class UsuarioService {

    private static final Set<String> ROLES_DE_EMPLEADO = Set.of("ADMINISTRADOR", "RECEPCIONISTA");

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final UsuarioRolRepository usuarioRolRepository;
    private final SedeRepository sedeRepository;
    private final RecepcionistaRepository recepcionistaRepository;
    private final MedicoRepository medicoRepository;
    private final PacienteRepository pacienteRepository;
    private final PasswordEncoder passwordEncoder;
    private final MedicoService medicoService;

    public UsuarioService(UsuarioRepository usuarioRepository, RolRepository rolRepository,
            UsuarioRolRepository usuarioRolRepository, SedeRepository sedeRepository,
            RecepcionistaRepository recepcionistaRepository, MedicoRepository medicoRepository,
            PacienteRepository pacienteRepository, PasswordEncoder passwordEncoder,
            MedicoService medicoService) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.usuarioRolRepository = usuarioRolRepository;
        this.sedeRepository = sedeRepository;
        this.recepcionistaRepository = recepcionistaRepository;
        this.medicoRepository = medicoRepository;
        this.pacienteRepository = pacienteRepository;
        this.passwordEncoder = passwordEncoder;
        this.medicoService = medicoService;
    }

    @Transactional
    public UsuarioResponse crearEmpleado(EmpleadoRegistroRequest request) {
        DatosPersonalesRequest datos = request.getDatosPersonales();
        if (usuarioRepository.existsByCorreoIgnoreCase(datos.getCorreo())) {
            throw new BusinessRuleException("Ya existe un usuario con ese correo");
        }
        if (usuarioRepository.existsByDni(datos.getDni())) {
            throw new BusinessRuleException("Ya existe un usuario con ese DNI");
        }
        Rol rol = rolRepository.findById(request.getRolId())
                .orElseThrow(() -> new BusinessRuleException("Rol no encontrado"));
        String nombreRol = rol.getNombre().trim().toUpperCase(Locale.ROOT);
        if (!ROLES_DE_EMPLEADO.contains(nombreRol)) {
            throw new BusinessRuleException("El rol " + rol.getNombre()
                    + " no corresponde a un empleado, use su registro específico");
        }

        Sede sede = null;
        if ("RECEPCIONISTA".equals(nombreRol)) {
            if (request.getSedeId() == null) {
                throw new BusinessRuleException("La sede es obligatoria para el personal de recepción");
            }
            sede = sedeRepository.findById(request.getSedeId())
                    .orElseThrow(() -> new BusinessRuleException("Sede no encontrada"));
            if (sede.getEstado() != EstadoGenerico.ACTIVO) {
                throw new BusinessRuleException("La sede seleccionada está inactiva");
            }
        } else if (request.getSedeId() != null) {
            throw new BusinessRuleException("Solo el personal de recepción puede tener una sede asignada");
        }

        Usuario usuario = new Usuario(datos.getNombres(), datos.getApellidos(), datos.getDni(),
                datos.getTelefono(), datos.getCorreo(), EstadoGenerico.ACTIVO,
                passwordEncoder.encode(SecurityConstants.TEMPORARY_STAFF_PASSWORD),
                datos.getFechaNacimiento());
        usuario.setCambioContrasenaObligatorio(true);
        usuario = usuarioRepository.save(usuario);
        UsuarioRol usuarioRol = usuarioRolRepository.save(new UsuarioRol(usuario, rol, EstadoGenerico.ACTIVO));
        usuario.getUsuarioRoles().add(usuarioRol);
        if (sede != null) {
            recepcionistaRepository.save(new Recepcionista(usuario, sede));
        }
        return respuesta(usuario);
    }

    @Transactional
    public UsuarioRolResponse asignarRol(UsuarioRolRequest request) {
        Usuario usuario = usuarioRepository.findByIdForUpdate(request.getUsuarioId())
                .orElseThrow(() -> new BusinessRuleException("Usuario no encontrado"));
        Rol rol = rolRepository.findById(request.getRolId())
                .orElseThrow(() -> new BusinessRuleException("Rol no encontrado"));

        String nombreRol = rol.getNombre().trim().toUpperCase(Locale.ROOT);
        if (!Set.of("ADMINISTRADOR", "RECEPCIONISTA", "MEDICO", "PACIENTE").contains(nombreRol)) {
            throw new BusinessRuleException("El rol no es válido para una cuenta de usuario");
        }
        boolean perfilExiste = switch (nombreRol) {
            case "ADMINISTRADOR" -> true;
            case "RECEPCIONISTA" -> recepcionistaRepository.findByUsuarioId(usuario.getId()).isPresent();
            case "MEDICO" -> medicoRepository.findByUsuarioId(usuario.getId()).isPresent();
            case "PACIENTE" -> pacienteRepository.findByUsuarioId(usuario.getId()).isPresent();
            default -> false;
        };
        if (!perfilExiste) {
            throw new BusinessRuleException("La cuenta debe tener el perfil correspondiente antes de asignar el rol");
        }

        List<UsuarioRol> rolesActivos = usuarioRolRepository.findByUsuarioId(usuario.getId()).stream()
                .filter(ur -> ur.getEstado() == EstadoGenerico.ACTIVO)
                .toList();
        if (!rolesActivos.isEmpty()) {
            boolean yaTieneRol = rolesActivos.stream()
                    .anyMatch(ur -> ur.getRol().getId().equals(rol.getId()));
            if (yaTieneRol) {
                throw new BusinessRuleException("El usuario ya tiene asignado el rol " + rol.getNombre());
            }
            throw new BusinessRuleException("Cada usuario solo puede tener un rol activo");
        }

        UsuarioRol usuarioRol = usuarioRolRepository.findByUsuarioIdAndRolId(usuario.getId(), rol.getId())
                .orElse(null);
        if (usuarioRol == null) {
            usuarioRol = new UsuarioRol(usuario, rol, EstadoGenerico.ACTIVO);
        } else {
            usuarioRol.setEstado(EstadoGenerico.ACTIVO);
        }
        usuarioRol = usuarioRolRepository.save(usuarioRol);
        return new UsuarioRolResponse(usuarioRol.getId(), usuario.getId(), rol.getId(), rol.getNombre(),
                usuarioRol.getEstado());
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar() {
        return usuarioRepository.findAll().stream()
                .sorted(Comparator.comparing(Usuario::getApellidos, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(Usuario::getNombres, String.CASE_INSENSITIVE_ORDER))
                .map(this::respuesta)
                .toList();
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioActualizacionRequest request) {
        Usuario usuario = usuarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Usuario no encontrado"));

        String correo = request.getCorreo().trim();
        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correo, id)) {
            throw new BusinessRuleException("Ya existe otro usuario con ese correo");
        }

        Paciente paciente = pacienteRepository.findByUsuarioId(id).orElse(null);
        if (paciente != null && pacienteRepository.existsByCorreoIgnoreCaseAndIdNot(correo, paciente.getId())) {
            throw new BusinessRuleException("Ya existe otro paciente con ese correo");
        }

        usuario.setNombres(request.getNombres().trim());
        usuario.setApellidos(request.getApellidos().trim());
        usuario.setTelefono(request.getTelefono().trim());
        usuario.setCorreo(correo);
        usuario.setFechaNacimiento(request.getFechaNacimiento());
        usuario = usuarioRepository.save(usuario);

        // El perfil de paciente guarda una copia de los datos personales: se mantiene sincronizada.
        if (paciente != null) {
            paciente.setNombres(usuario.getNombres());
            paciente.setApellidos(usuario.getApellidos());
            paciente.setTelefono(usuario.getTelefono());
            paciente.setCorreo(usuario.getCorreo());
            paciente.setFechaNacimiento(usuario.getFechaNacimiento());
            pacienteRepository.save(paciente);
        }
        return respuesta(usuario);
    }

    @Transactional
    public UsuarioResponse cambiarEstado(Long id, boolean activo, UsuarioPrincipal principal) {
        if (!activo && principal != null && id.equals(principal.getId())) {
            throw new BusinessRuleException("No puedes desactivar tu propia cuenta");
        }

        // Los médicos se gestionan con su propia regla (no desactivar con citas futuras pendientes).
        Medico medico = medicoRepository.findByUsuarioId(id).orElse(null);
        if (medico != null) {
            medicoService.cambiarEstado(medico.getId(), activo);
            return respuesta(usuarioRepository.findById(id)
                    .orElseThrow(() -> new BusinessRuleException("Usuario no encontrado")));
        }

        Usuario usuario = usuarioRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Usuario no encontrado"));
        usuario.setEstado(activo ? EstadoGenerico.ACTIVO : EstadoGenerico.INACTIVO);
        return respuesta(usuarioRepository.save(usuario));
    }

    UsuarioResponse respuesta(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNombres(), u.getApellidos(), u.getDni(), u.getTelefono(),
                u.getCorreo(), u.getFechaNacimiento(), u.getEstado(),
                u.getUsuarioRoles().stream()
                        .filter(ur -> ur.getEstado() == EstadoGenerico.ACTIVO)
                        .map(ur -> ur.getRol().getNombre())
                        .toList());
    }
}
