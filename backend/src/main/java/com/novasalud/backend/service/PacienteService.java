package com.novasalud.backend.service;

import java.util.List;
import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.DatosPersonalesRequest;
import com.novasalud.backend.dto.PacienteBusquedaResponse;
import com.novasalud.backend.dto.PacienteRegistroRequest;
import com.novasalud.backend.dto.PacienteRegistroAsistidoRequest;
import com.novasalud.backend.dto.PacienteRequest;
import com.novasalud.backend.dto.PacienteResponse;
import com.novasalud.backend.entity.Paciente;
import com.novasalud.backend.entity.Rol;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.entity.UsuarioRol;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.PacienteRepository;
import com.novasalud.backend.repository.RolRepository;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.repository.UsuarioRolRepository;
import com.novasalud.backend.security.AutorizacionService;
import com.novasalud.backend.security.UsuarioPrincipal;

@Service
public class PacienteService {

    private static final String ROL_PACIENTE = "PACIENTE";

    private final PacienteRepository pacienteRepository;
    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final UsuarioRolRepository usuarioRolRepository;
    private final PasswordEncoder passwordEncoder;
    private final AutorizacionService autorizacionService;

    public PacienteService(PacienteRepository pacienteRepository,
                           UsuarioRepository usuarioRepository,
                           RolRepository rolRepository,
                           UsuarioRolRepository usuarioRolRepository,
                           PasswordEncoder passwordEncoder,
                           AutorizacionService autorizacionService) {
        this.pacienteRepository = pacienteRepository;
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.usuarioRolRepository = usuarioRolRepository;
        this.passwordEncoder = passwordEncoder;
        this.autorizacionService = autorizacionService;
    }

   
    @Transactional
    public PacienteResponse registrarPaciente(PacienteRegistroRequest request) {
        DatosPersonalesRequest datos = request.getDatosPersonales();
        String dni = datos.getDni().trim();
        String correo = normalizarCorreo(datos.getCorreo());
        Paciente pacienteExistente = pacienteRepository.buscarPorDni(dni).orElse(null);

        if (pacienteExistente != null) {
            if (pacienteExistente.getUsuario() != null) {
                throw new BusinessRuleException("Ya existe una cuenta registrada para este paciente");
            }
            if (!datosCorresponden(pacienteExistente, datos)) {
                throw new BusinessRuleException("Los datos no corresponden al paciente registrado");
            }
            if (usuarioRepository.existsByDni(dni)) {
                throw new BusinessRuleException("El DNI ya está vinculado a otra cuenta");
            }
            if (usuarioRepository.existsByCorreoIgnoreCase(correo)
                    || pacienteRepository.existsByCorreoIgnoreCaseAndIdNot(correo, pacienteExistente.getId())) {
                throw new BusinessRuleException("Ya existe un usuario registrado con ese correo");
            }

            Usuario usuario = crearUsuario(datos, correo, request.getContrasena());
            usuario = usuarioRepository.save(usuario);
            asignarRolPaciente(usuario);
            pacienteExistente.setDatosPersonales(datos.getNombres(), datos.getApellidos(), dni,
                    datos.getTelefono(), correo, datos.getFechaNacimiento());
            pacienteExistente.setUsuario(usuario);
            return toResponse(pacienteRepository.save(pacienteExistente));
        }

        if (usuarioRepository.existsByDni(dni)) {
            throw new BusinessRuleException("Ya existe un usuario registrado con ese DNI");
        }
        if (usuarioRepository.existsByCorreoIgnoreCase(correo)
                || pacienteRepository.existsByCorreoIgnoreCase(correo)) {
            throw new BusinessRuleException("Ya existe un usuario registrado con ese correo");
        }

        Usuario usuario = crearUsuario(datos, correo, request.getContrasena());
        usuario = usuarioRepository.save(usuario);

        asignarRolPaciente(usuario);

        Paciente paciente = new Paciente(usuario, generarNumeroHistorial(usuario.getDni()), null, null);
        return toResponse(pacienteRepository.save(paciente));
    }

    @Transactional
    public PacienteResponse registrarPacienteAsistido(
            PacienteRegistroAsistidoRequest request, UsuarioPrincipal principal) {
        autorizacionService.sedeDeRecepcionista(principal);
        DatosPersonalesRequest datos = request.getDatosPersonales();
        String dni = datos.getDni().trim();
        String correo = normalizarCorreo(datos.getCorreo());

        if (pacienteRepository.buscarPorDni(dni).isPresent() || usuarioRepository.existsByDni(dni)) {
            throw new BusinessRuleException("Ya existe un paciente o usuario registrado con ese DNI");
        }
        if (pacienteRepository.existsByCorreoIgnoreCase(correo)
                || usuarioRepository.existsByCorreoIgnoreCase(correo)) {
            throw new BusinessRuleException("Ya existe un paciente o usuario registrado con ese correo");
        }

        Paciente paciente = new Paciente(datos.getNombres(), datos.getApellidos(), dni,
                datos.getTelefono(), correo, datos.getFechaNacimiento(),
                generarNumeroHistorial(dni), null, null);
        return toResponse(pacienteRepository.save(paciente));
    }


    @Transactional
    public PacienteResponse crearPerfilClinico(PacienteRequest request) {
        Usuario usuario = usuarioRepository.findById(request.getUsuarioId())
                .orElseThrow(() -> new BusinessRuleException("Usuario no encontrado con ID: " + request.getUsuarioId()));

        if (usuario.getEstado() != EstadoGenerico.ACTIVO) {
            throw new BusinessRuleException("El usuario está inactivo, no se puede crear su perfil de paciente");
        }
        if (pacienteRepository.findByUsuarioId(usuario.getId()).isPresent()) {
            throw new BusinessRuleException("El usuario ya tiene un perfil de paciente");
        }

        String historial = request.getNumeroHistorialClinica().trim();
        if (pacienteRepository.findByNumeroHistorialClinica(historial).isPresent()) {
            throw new BusinessRuleException("Ya existe un paciente con ese número de historial clínico");
        }

        Paciente paciente = new Paciente(usuario, historial,
                request.getGrupoSanguineo(), request.getContactoEmergencia());
        paciente = pacienteRepository.save(paciente);

        asignarRolPaciente(usuario);

        return toResponse(paciente);
    }

    
    @Transactional(readOnly = true)
    public List<PacienteBusquedaResponse> listar(UsuarioPrincipal principal) {

        return pacienteRepository.findAll().stream()
                .filter(paciente ->
                        autorizacionService.puedeLeerPaciente(paciente, principal))
                .map(this::toBusquedaResponse)
                .toList();
    }
    
    @Transactional(readOnly = true)
    public List<PacienteBusquedaResponse> buscar(
            String busqueda, UsuarioPrincipal principal) {

        String texto = busqueda == null ? "" : busqueda.trim();

        if (texto.length() < 2) {
            throw new BusinessRuleException(
                    "Ingresa al menos 2 caracteres para buscar");
        }

        return pacienteRepository.buscarPorTexto(texto).stream()
                .filter(paciente ->
                        autorizacionService.puedeLeerPaciente(paciente, principal))
                .map(this::toBusquedaResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PacienteBusquedaResponse> buscarParaCita(
            String busqueda, UsuarioPrincipal principal) {

        // Comprueba que sea recepcionista y tenga una sede válida.
        autorizacionService.sedeDeRecepcionista(principal);

        String texto = busqueda == null ? "" : busqueda.trim();

        if (texto.length() < 2) {
            throw new BusinessRuleException(
                    "Ingresa al menos 2 caracteres para buscar");
        }

        return pacienteRepository.buscarPorTexto(texto).stream()
                .map(this::toBusquedaResponse)
                .toList();
    }

    // Perfil del paciente que inició sesión (vista del paciente).
    @Transactional(readOnly = true)
    public PacienteResponse obtenerPerfilAutenticado(UsuarioPrincipal principal) {
        Paciente paciente = pacienteRepository.findByUsuarioId(principal.getId())
                .orElseThrow(() -> new BusinessRuleException(
                        "No se encontró el perfil de paciente de la cuenta autenticada"));
        return toResponse(paciente);
    }

    private void asignarRolPaciente(Usuario usuario) {
        usuario = usuarioRepository.findByIdForUpdate(usuario.getId())
                .orElseThrow(() -> new BusinessRuleException("Usuario no encontrado"));
        Rol rol = rolRepository.findByNombre(ROL_PACIENTE)
                .orElseThrow(() -> new BusinessRuleException("El rol " + ROL_PACIENTE + " no existe en el sistema"));

        boolean tieneOtroRol = usuarioRolRepository.findByUsuarioId(usuario.getId()).stream()
                .anyMatch(ur -> ur.getEstado() == EstadoGenerico.ACTIVO
                        && !ur.getRol().getId().equals(rol.getId()));
        if (tieneOtroRol) {
            throw new BusinessRuleException("El usuario ya tiene otro rol activo y no puede ser paciente");
        }

        UsuarioRol existente = usuarioRolRepository.findByUsuarioIdAndRolId(usuario.getId(), rol.getId())
                .orElse(null);

        if (existente == null) {
            usuarioRolRepository.save(new UsuarioRol(usuario, rol, EstadoGenerico.ACTIVO));
        } else if (existente.getEstado() != EstadoGenerico.ACTIVO) {
            existente.setEstado(EstadoGenerico.ACTIVO);
            usuarioRolRepository.save(existente);
        }
    }

    private String generarNumeroHistorial(String dni) {
        String base = "HC-" + dni;
        if (pacienteRepository.findByNumeroHistorialClinica(base).isEmpty()) {
            return base;
        }
        return base + "-" + (System.currentTimeMillis() % 1000);
    }

    private Usuario crearUsuario(DatosPersonalesRequest datos, String correo, String contrasena) {
        return new Usuario(
                datos.getNombres().trim(),
                datos.getApellidos().trim(),
                datos.getDni().trim(),
                datos.getTelefono().trim(),
                correo,
                EstadoGenerico.ACTIVO,
                passwordEncoder.encode(contrasena),
                datos.getFechaNacimiento());
    }

    private boolean datosCorresponden(Paciente paciente, DatosPersonalesRequest datos) {
        return normalizarTexto(paciente.getNombres()).equals(normalizarTexto(datos.getNombres()))
                && normalizarTexto(paciente.getApellidos()).equals(normalizarTexto(datos.getApellidos()))
                && paciente.getDni().equals(datos.getDni().trim())
                && paciente.getTelefono().equals(datos.getTelefono().trim())
                && normalizarCorreo(paciente.getCorreo()).equals(normalizarCorreo(datos.getCorreo()))
                && paciente.getFechaNacimiento().equals(datos.getFechaNacimiento());
    }

    private String nombreCompleto(Paciente paciente) {
        return paciente.getNombres() + " " + paciente.getApellidos();
    }

    private String normalizarTexto(String valor) {
        return valor == null ? "" : valor.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizarCorreo(String correo) {
        return correo == null ? null : correo.trim().toLowerCase(Locale.ROOT);
    }

    private PacienteResponse toResponse(Paciente p) {
        return new PacienteResponse(
                p.getId(),
                p.getUsuario() == null ? null : p.getUsuario().getId(),
                p.getNombres(),
                p.getApellidos(),
                p.getDni(),
                p.getTelefono(),
                p.getCorreo(),
                p.getFechaNacimiento());
    }

    private PacienteBusquedaResponse toBusquedaResponse(Paciente p) {
        Usuario u = p.getUsuario();
        return new PacienteBusquedaResponse(p.getId(), p.getNombres(), p.getApellidos(),
                "DNI", p.getDni(), p.getCorreo(), p.getTelefono(),
                u == null ? null : u.getEstado());
    }
}