package com.novasalud.backend.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.novasalud.backend.entity.Especialidad;

public interface EspecialidadRepository extends JpaRepository<Especialidad, Long>{

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Especialidad e where e.idEspecialidad = :id")
    Optional<Especialidad> findByIdForUpdate(@Param("id") Long id);
} 