package com.novasalud.backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.novasalud.backend.dto.EspecialidadRequest;
import com.novasalud.backend.dto.EspecialidadResponse;
import com.novasalud.backend.entity.Especialidad;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.repository.EspecialidadRepository;
import com.novasalud.backend.security.UsuarioPrincipal;
import com.novasalud.backend.validation.DuracionCitaRules;

@Service
public class EspecialidadService {

    private final EspecialidadRepository especialidadRepository;
    private final CitaFuturaValidator citaFuturaValidator;

    public EspecialidadService(EspecialidadRepository especialidadRepository,
            CitaFuturaValidator citaFuturaValidator) {
        this.especialidadRepository = especialidadRepository;
        this.citaFuturaValidator = citaFuturaValidator;
    }

    @Transactional(readOnly = true)
    public List<EspecialidadResponse> listar(UsuarioPrincipal principal) {
        boolean administrador = principal != null && principal.tieneRol("ADMINISTRADOR");
        return especialidadRepository.findAll().stream()
                .filter(especialidad -> administrador || especialidad.getEstado() == EstadoGenerico.ACTIVO)
                .map(this::respuesta)
                .toList();
    }

    @Transactional
    public EspecialidadResponse crear(EspecialidadRequest request) {
        validarDuracion(request.getDuracionCitaMin());
        String nombre = request.getNombre().trim();
        if (existsByNombre(nombre, null)) {
            throw new BusinessRuleException("Ya existe una especialidad con el nombre " + nombre);
        }
        Especialidad especialidad = new Especialidad(nombre, request.getDuracionCitaMin(), EstadoGenerico.ACTIVO);
        especialidad.setDescripcion(normalizarDescripcion(request.getDescripcion()));
        return respuesta(especialidadRepository.save(especialidad));
    }

    @Transactional
    public EspecialidadResponse actualizar(Long id, EspecialidadRequest request) {
        validarDuracion(request.getDuracionCitaMin());
        Especialidad especialidad = especialidadRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new BusinessRuleException("Especialidad no encontrada"));
        String nombre = request.getNombre().trim();
        if (existsByNombre(nombre, id)) {
            throw new BusinessRuleException("Ya existe otra especialidad con el nombre: " + nombre);
        }
        citaFuturaValidator.validarCambioDuracion(especialidad, request.getDuracionCitaMin());
        especialidad.setNombre(nombre);
        especialidad.setDuracionCitaMin(request.getDuracionCitaMin());
        especialidad.setDescripcion(normalizarDescripcion(request.getDescripcion()));
        return respuesta(especialidadRepository.save(especialidad));
    }

    @Transactional
    public EspecialidadResponse cambiarEstado(Long id, boolean activo) {
        Especialidad especialidad = especialidadRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Especialidad no encontrada con ID: " + id));
        especialidad.setEstado(activo ? EstadoGenerico.ACTIVO : EstadoGenerico.INACTIVO);
        return respuesta(especialidadRepository.save(especialidad));
    }

    // EspecialidadRepository no expone existsByNombre: se valida sobre el catálogo (excluyendo el propio id al actualizar)
    private boolean existsByNombre(String nombre, Long idExcluido) {
        return especialidadRepository.findAll().stream()
                .anyMatch(e -> e.getNombre().equalsIgnoreCase(nombre)
                        && !e.getIdEspecialidad().equals(idExcluido));
    }

    private String normalizarDescripcion(String descripcion) {
        if (descripcion == null || descripcion.isBlank()) {
            return null;
        }
        return descripcion.trim();
    }

    private void validarDuracion(Integer duracion) {
        if (!DuracionCitaRules.esValida(duracion)) {
            throw new BusinessRuleException("La duración de la cita debe ser múltiplo de 15 minutos y estar entre 5 y 240 minutos");
        }
    }

    private EspecialidadResponse respuesta(Especialidad e) {
        return new EspecialidadResponse(e.getIdEspecialidad(), e.getNombre(), e.getDescripcion(), e.getDuracionCitaMin(), e.getEstado());
    }
}
