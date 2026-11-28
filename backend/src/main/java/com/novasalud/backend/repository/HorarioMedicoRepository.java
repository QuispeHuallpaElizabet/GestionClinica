package com.novasalud.backend.repository;

import java.util.List;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.enums.EstadoGenerico;

public interface HorarioMedicoRepository extends JpaRepository<HorarioMedico,Long>{
    List<HorarioMedico> findByMedicoId(Long medicoId);
    List<HorarioMedico> findByMedicoIdAndDiaSemana(Long medicoId, Integer diaSemana);
    List<HorarioMedico> findByMedicoIdAndDiaSemanaAndEstado(Long medicoId, Integer diaSemana, EstadoGenerico estado);
    List<HorarioMedico> findByMedicoIdAndEstado(Long medicoId, EstadoGenerico estado);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from HorarioMedico h where h.idHorario = :id")
    java.util.Optional<HorarioMedico> findByIdForUpdate(@Param("id") Long id);
}
