package com.novasalud.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.novasalud.backend.entity.Recepcionista;

public interface RecepcionistaRepository extends JpaRepository<Recepcionista, Long> {
    Optional<Recepcionista> findByUsuarioId(Long usuarioId);
}
