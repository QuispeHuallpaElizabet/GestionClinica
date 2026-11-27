package com.novasalud.backend.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.CambioContrasenaRequest;
import com.novasalud.backend.dto.LoginRequest;
import com.novasalud.backend.dto.LoginResponse;
import com.novasalud.backend.entity.Usuario;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.UsuarioRepository;
import com.novasalud.backend.security.JwtService;
import com.novasalud.backend.security.UsuarioPrincipal;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final AuthenticationManager authenticationManager;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UsuarioRepository usuarioRepository, UsuarioService usuarioService,
            AuthenticationManager authenticationManager, PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
        this.authenticationManager = authenticationManager;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        var authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(
                        request.getCorreo().trim(), request.getContrasena()));
        UsuarioPrincipal principal = (UsuarioPrincipal) authentication.getPrincipal();
        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalStateException("La cuenta autenticada ya no existe"));

        return new LoginResponse("Inicio de sesión exitoso", usuarioService.respuesta(usuario),
                jwtService.emitir(principal), "Bearer",
                JwtService.ACCESS_TOKEN_LIFETIME.toSeconds(),
                principal.isCambioContrasenaObligatorio());
    }

    @Transactional
    public void cambiarContrasena(UsuarioPrincipal principal, CambioContrasenaRequest request) {
        Usuario usuario = usuarioRepository.findById(principal.getId())
                .orElseThrow(() -> new IllegalStateException("La cuenta ya no está disponible"));
        if (!usuario.isCambioContrasenaObligatorio()) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "La cuenta no requiere un cambio obligatorio de contraseña");
        }
        if (passwordEncoder.matches(request.getNuevaContrasena(), usuario.getContrasena())) {
            throw new BusinessRuleException("La nueva contraseña debe ser distinta de la contraseña temporal");
        }

        usuario.setContrasena(passwordEncoder.encode(request.getNuevaContrasena()));
        usuario.setCambioContrasenaObligatorio(false);
        usuarioRepository.save(usuario);
    }
}
