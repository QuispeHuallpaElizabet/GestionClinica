package com.novasalud.backend.repository;

import java.util.Optional;
import java.util.List;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.enums.EstadoGenerico;

public interface MedicoRepository extends JpaRepository<Medico,Long>{
    Optional<Medico> findByUsuarioId(Long usuarioId);
    Optional<Medico> findByNumeroColegiatura(String numeroColegiatura);
    boolean existsByNumeroColegiatura(String numeroColegiatura);
    List<Medico> findByEstado(EstadoGenerico estado);

    @Query("select m.id from Medico m where m.especialidad.idEspecialidad = :especialidadId order by m.id")
    List<Long> findIdsByEspecialidadId(@Param("especialidadId") Long especialidadId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from Medico m where m.id = :id")
    Optional<Medico> findByIdForUpdate(@Param("id") Long id);
    
} 
