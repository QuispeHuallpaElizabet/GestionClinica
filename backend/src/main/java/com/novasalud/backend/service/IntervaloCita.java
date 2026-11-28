package com.novasalud.backend.service;

import java.time.LocalTime;

final class IntervaloCita {

    private static final long NANOS_EN_DIA = 24L * 60 * 60 * 1_000_000_000;

    private IntervaloCita() {
    }

    static boolean cabeEnHorario(LocalTime inicio, int duracionMinutos,
            LocalTime inicioHorario, LocalTime finHorario) {
        long inicioNanos = inicio.toNanoOfDay();
        long finNanos = inicioNanos + duracionEnNanos(duracionMinutos);
        return inicioNanos >= inicioHorario.toNanoOfDay()
                && finNanos <= finHorario.toNanoOfDay()
                && finNanos <= NANOS_EN_DIA;
    }

    static boolean seSolapan(LocalTime inicioA, int duracionA,
            LocalTime inicioB, int duracionB) {
        long inicioANanos = inicioA.toNanoOfDay();
        long finANanos = inicioANanos + duracionEnNanos(duracionA);
        long inicioBNanos = inicioB.toNanoOfDay();
        long finBNanos = inicioBNanos + duracionEnNanos(duracionB);
        return inicioANanos < finBNanos && inicioBNanos < finANanos;
    }

    private static long duracionEnNanos(int duracionMinutos) {
        return duracionMinutos * 60_000_000_000L;
    }
}
