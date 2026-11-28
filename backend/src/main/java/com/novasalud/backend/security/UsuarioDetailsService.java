package com.novasalud.backend.security;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.repository.UsuarioRolRepository;

@Service
public class UsuarioDetailsService implements UserDetailsService {

    private static final Set<String> ROLES_VALIDOS = Set.of(
            "ADMINISTRADOR", "RECEPCIONISTA", "MEDICO", "PACIENTE");

    private final UsuarioRepository usuarioRepository;
    private final UsuarioRolRepository usuarioRolRepository;

    public UsuarioDetailsService(UsuarioRepository usuarioRepository,
            UsuarioRolRepository usuarioRolRepository) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioRolRepository = usuarioRolRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String correo) {
        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(correo.trim())
                .orElseThrow(() -> new UsernameNotFoundException("Credenciales inválidas"));
        return principal(usuario);
    }

    @Transactional(readOnly = true)
    public UsuarioPrincipal loadById(Long id) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new DisabledException("La cuenta ya no está disponible"));
        return principal(usuario);
    }

    private UsuarioPrincipal principal(Usuario usuario) {
        if (usuario.getEstado() != EstadoGenerico.ACTIVO) {
            throw new DisabledException("La cuenta ya no está disponible");
        }

        List<String> roles = usuarioRolRepository.findByUsuarioId(usuario.getId()).stream()
                .filter(usuarioRol -> usuarioRol.getEstado() == EstadoGenerico.ACTIVO)
                .map(usuarioRol -> usuarioRol.getRol().getNombre().trim().toUpperCase(Locale.ROOT))
                .distinct()
                .toList();

        if (roles.size() != 1 || !ROLES_VALIDOS.contains(roles.get(0))) {
            throw new DisabledException("La cuenta no tiene un único rol válido");
        }

        return new UsuarioPrincipal(usuario.getId(), usuario.getCorreo(), usuario.getContrasena(),
                true, usuario.isCambioContrasenaObligatorio(), roles);
    }
}
