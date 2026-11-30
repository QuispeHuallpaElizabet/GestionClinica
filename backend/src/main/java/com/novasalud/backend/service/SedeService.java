package com.novasalud.backend.service;

import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import com.novasalud.backend.dto.SedeRequest;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.SedeRepository;
import com.novasalud.backend.security.AutorizacionService;
import com.novasalud.backend.security.UsuarioPrincipal;
import org.springframework.transaction.annotation.Transactional;

@Service 
public class SedeService {

    private final SedeRepository sedeRepository;
    private final AutorizacionService autorizacionService;
    
    public SedeService(SedeRepository sedeRepository, AutorizacionService autorizacionService){
        this.sedeRepository = sedeRepository;
        this.autorizacionService = autorizacionService;
    }

    @Transactional(readOnly = true)
    public List<Sede> listarSedes(UsuarioPrincipal principal) {
        if (principal.tieneRol("ADMINISTRADOR")) {
            return sedeRepository.findAll();
        }
        if (principal.tieneRol("PACIENTE")) {
            return sedeRepository.findAll().stream()
                    .filter(sede -> sede.getEstado() == EstadoGenerico.ACTIVO)
                    .toList();
        }
        if (principal.tieneRol("MEDICO") || principal.tieneRol("RECEPCIONISTA")) {
            Long sedeId = autorizacionService.sedeAsignadaParaListado(principal);
            return sedeRepository.findById(sedeId).map(List::of).orElseGet(List::of);
        }
        throw new AccessDeniedException("No tiene permisos para consultar las sedes");
    }

    @Transactional 
    public Sede crearSede(SedeRequest request){
        if(sedeRepository.existsByNombre(request.getNombre())){
            throw new BusinessRuleException("Ya existe una sede con el nombre "+ request.getNombre());
        }

        Sede sede = new Sede();
        sede.setNombre(request.getNombre());
        sede.setDireccion(request.getDireccion());
        sede.setTelefono(request.getTelefono());
        sede.setEstado(EstadoGenerico.ACTIVO);

        return sedeRepository.save(sede);
    }

    @Transactional 
    public Sede actualizarSede(Long id, SedeRequest request){
        Sede sede = sedeRepository.findById(id).orElseThrow(() -> new BusinessRuleException("Sede no encontrada"));
        if(!sede.getNombre().equals(request.getNombre()) && sedeRepository.existsByNombre(request.getNombre())){
            throw new BusinessRuleException("Ya existe otra sede con el nombre: " + request.getNombre());
        }
        sede.setNombre(request.getNombre());
        sede.setDireccion(request.getDireccion());
        sede.setTelefono(request.getTelefono());

        return sedeRepository.save(sede);
    }

    @Transactional 
    public void desactivarSede(Long id) {
        cambiarEstado(id, false);
    }

    @Transactional
    public void cambiarEstado(Long id, boolean activo) {
        Sede sede = sedeRepository.findById(id)
                .orElseThrow(() -> new BusinessRuleException("Sede no encontrada con ID: " + id));
        sede.setEstado(activo ? EstadoGenerico.ACTIVO : EstadoGenerico.INACTIVO);
        sedeRepository.save(sede);
    }
}
