package com.novasalud.backend.service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.novasalud.backend.entity.Cita;
import com.novasalud.backend.entity.Especialidad;
import com.novasalud.backend.entity.HorarioMedico;
import com.novasalud.backend.entity.Medico;
import com.novasalud.backend.entity.Sede;
import com.novasalud.backend.enums.EstadoCita;
import com.novasalud.backend.enums.EstadoGenerico;
import com.novasalud.backend.exception.BusinessRuleException;
import com.novasalud.backend.repository.CitaRepository;
import com.novasalud.backend.repository.HorarioMedicoRepository;
import com.novasalud.backend.repository.MedicoRepository;

@Service
public class CitaFuturaValidator {

    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");

    private final CitaRepository citaRepository;
    private final HorarioMedicoRepository horarioRepository;
    private final MedicoRepository medicoRepository;

    public CitaFuturaValidator(CitaRepository citaRepository, HorarioMedicoRepository horarioRepository,
            MedicoRepository medicoRepository) {
        this.citaRepository = citaRepository;
        this.horarioRepository = horarioRepository;
        this.medicoRepository = medicoRepository;
    }

    public void validarCambioHorario(Long medicoId, List<HorarioMedico> horariosAntes,
            List<HorarioMedico> horariosDespues) {
        for (Cita cita : citasFuturasConfirmadas(medicoId)) {
            int duracion = cita.getEspecialidad().getDuracionCitaMin();
            if (cabeEnAlguno(cita, horariosAntes, duracion)
                    && !cabeEnAlguno(cita, horariosDespues, duracion)) {
                throw new BusinessRuleException(
                        "No se puede modificar el horario: afectaría una cita futura confirmada");
            }
        }
    }

    public void validarCambioMedico(Medico medico, Sede nuevaSede, Especialidad nuevaEspecialidad) {
        for (Cita cita : citasFuturasConfirmadas(medico.getId())) {
            boolean coincideAntes = mismoId(cita.getSede().getIdSede(), medico.getSede().getIdSede())
                    && mismoId(cita.getEspecialidad().getIdEspecialidad(),
                            medico.getEspecialidad().getIdEspecialidad());
            boolean coincideDespues = mismoId(cita.getSede().getIdSede(), nuevaSede.getIdSede())
                    && mismoId(cita.getEspecialidad().getIdEspecialidad(),
                            nuevaEspecialidad.getIdEspecialidad());
            if (coincideAntes && !coincideDespues) {
                throw new BusinessRuleException(
                        "No se puede cambiar la sede o especialidad: afectaría una cita futura confirmada");
            }
        }
    }

    public void validarDesactivacionMedico(Long medicoId) {
        if (!citasFuturasConfirmadas(medicoId).isEmpty()) {
            throw new BusinessRuleException(
                    "No se puede desactivar el médico mientras tenga citas futuras confirmadas");
        }
    }

    public void validarCambioDuracion(Especialidad especialidad, int nuevaDuracion) {
        int duracionActual = especialidad.getDuracionCitaMin();
        if (duracionActual == nuevaDuracion) {
            return;
        }

        Long especialidadId = especialidad.getIdEspecialidad();
        for (Long medicoId : medicoRepository.findIdsByEspecialidadId(especialidadId)) {
            medicoRepository.findByIdForUpdate(medicoId)
                    .orElseThrow(() -> new BusinessRuleException("Médico no encontrado"));
        }
        List<Cita> afectadas = citaRepository.findFutureConfirmedBySpecialty(
                        especialidadId, EstadoCita.CONFIRMADA, LocalDate.now(ZONA_LIMA))
                .stream().filter(this::esFutura).toList();
        Map<Long, List<HorarioMedico>> horariosPorMedico = new HashMap<>();

        for (Cita cita : afectadas) {
            Long medicoId = cita.getMedico().getId();
            List<HorarioMedico> horarios = horariosPorMedico.computeIfAbsent(medicoId,
                    id -> horarioRepository.findByMedicoIdAndEstado(id, EstadoGenerico.ACTIVO));
            boolean cabeAntes = cabeEnAlguno(cita, horarios, duracionActual);
            boolean cabeDespues = cabeEnAlguno(cita, horarios, nuevaDuracion);
            if (cabeAntes && !cabeDespues) {
                throw new BusinessRuleException(
                        "No se puede cambiar la duración: afectaría el horario de una cita futura confirmada");
            }
        }

        validarNuevosSolapamientos(afectadas, especialidadId, duracionActual, nuevaDuracion);
    }

    private void validarNuevosSolapamientos(List<Cita> afectadas, Long especialidadId,
            int duracionActual, int nuevaDuracion) {
        Map<FechaMedico, List<Cita>> porMedicoYFecha = new HashMap<>();
        Map<FechaPaciente, List<Cita>> porPacienteYFecha = new HashMap<>();

        for (Cita cita : afectadas) {
            List<Cita> relacionadas = new ArrayList<>();
            relacionadas.addAll(porMedicoYFecha.computeIfAbsent(
                    new FechaMedico(cita.getMedico().getId(), cita.getFechaCita()),
                    key -> citasFuturasConfirmadasDelMedico(key.medicoId(), key.fecha())));
            relacionadas.addAll(porPacienteYFecha.computeIfAbsent(
                    new FechaPaciente(cita.getPaciente().getId(), cita.getFechaCita()),
                    key -> citasFuturasConfirmadasDelPaciente(key.pacienteId(), key.fecha())));

            for (Cita otra : relacionadas) {
                if (esMismaCita(cita, otra)) {
                    continue;
                }
                boolean seSolapabaAntes = IntervaloCita.seSolapan(
                        cita.getHoraCita(), duracionDe(cita, especialidadId, duracionActual),
                        otra.getHoraCita(), duracionDe(otra, especialidadId, duracionActual));
                boolean seSolapaDespues = IntervaloCita.seSolapan(
                        cita.getHoraCita(), duracionDe(cita, especialidadId, nuevaDuracion),
                        otra.getHoraCita(), duracionDe(otra, especialidadId, nuevaDuracion));
                if (!seSolapabaAntes && seSolapaDespues) {
                    throw new BusinessRuleException(
                            "No se puede cambiar la duración: generaría un cruce con una cita futura confirmada");
                }
            }
        }
    }

    private int duracionDe(Cita cita, Long especialidadId, int duracionNueva) {
        return mismoId(cita.getEspecialidad().getIdEspecialidad(), especialidadId)
                ? duracionNueva
                : cita.getEspecialidad().getDuracionCitaMin();
    }

    private List<Cita> citasFuturasConfirmadas(Long medicoId) {
        return citaRepository.findFutureConfirmedByDoctor(
                        medicoId, EstadoCita.CONFIRMADA, LocalDate.now(ZONA_LIMA))
                .stream().filter(this::esFutura).toList();
    }

    private List<Cita> citasFuturasConfirmadasDelMedico(Long medicoId, LocalDate fecha) {
        return citaRepository.findByMedicoIdAndFechaCita(medicoId, fecha).stream()
                .filter(cita -> cita.getEstadoCita() == EstadoCita.CONFIRMADA && esFutura(cita))
                .toList();
    }

    private List<Cita> citasFuturasConfirmadasDelPaciente(Long pacienteId, LocalDate fecha) {
        return citaRepository.findByPacienteIdAndFechaCita(pacienteId, fecha).stream()
                .filter(cita -> cita.getEstadoCita() == EstadoCita.CONFIRMADA && esFutura(cita))
                .toList();
    }

    private boolean cabeEnAlguno(Cita cita, List<HorarioMedico> horarios, int duracion) {
        int dia = cita.getFechaCita().getDayOfWeek().getValue();
        return horarios.stream().anyMatch(horario -> horario.getDiaSemana() == dia
                && horario.getEstado() == EstadoGenerico.ACTIVO
                && IntervaloCita.cabeEnHorario(cita.getHoraCita(), duracion,
                        horario.getHoraInicio(), horario.getHoraFin()));
    }

    private boolean esFutura(Cita cita) {
        return cita.getFechaCita().atTime(cita.getHoraCita()).atZone(ZONA_LIMA)
                .toInstant().isAfter(Instant.now());
    }

    private boolean esMismaCita(Cita a, Cita b) {
        return a == b || (a.getIdCita() != null && Objects.equals(a.getIdCita(), b.getIdCita()));
    }

    private boolean mismoId(Long a, Long b) {
        return Objects.equals(a, b);
    }

    private record FechaMedico(Long medicoId, LocalDate fecha) {
    }

    private record FechaPaciente(Long pacienteId, LocalDate fecha) {
    }
}
