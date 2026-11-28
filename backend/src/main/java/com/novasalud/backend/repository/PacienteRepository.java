
package com.novasalud.backend.repository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.novasalud.backend.entity.Paciente;

public interface PacienteRepository extends JpaRepository<Paciente, Long> {

     Optional<Paciente> findByUsuarioId(Long usuarioId);

     Optional<Paciente> findByNumeroHistorialClinica(String numeroHistorialClinica);

     boolean existsByDni(String dni);

     boolean existsByCorreoIgnoreCase(String correo);

     boolean existsByCorreoIgnoreCaseAndIdNot(String correo, Long id);

     @Lock(LockModeType.PESSIMISTIC_WRITE)
     @Query("select p from Paciente p where p.id = :id")
     Optional<Paciente> findByIdForUpdate(@Param("id") Long id);

     @Query("select p from Paciente p left join fetch p.usuario u "
          + "where lower(coalesce(p.dni, u.dni)) = lower(:dni)")
     Optional<Paciente> buscarPorDni(@Param("dni") String dni);

     @Query("select p from Paciente p left join fetch p.usuario u "
          + "where lower(coalesce(p.dni, u.dni)) like lower(concat('%', :texto, '%')) "
          + "or lower(concat(coalesce(p.nombres, u.nombres), ' ', "
          + "coalesce(p.apellidos, u.apellidos))) "
          + "like lower(concat('%', :texto, '%')) "
          + "order by coalesce(p.apellidos, u.apellidos), "
          + "coalesce(p.nombres, u.nombres)")
     List<Paciente> buscarPorTexto(@Param("texto") String texto);
}
