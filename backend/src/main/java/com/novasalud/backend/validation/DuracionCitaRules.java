package com.novasalud.backend.validation;

public final class DuracionCitaRules {

    private DuracionCitaRules() {
    }

    public static boolean esMultiploDeQuince(Integer duracion) {
        return duracion == null || duracion % 15 == 0;
    }

    public static boolean esValida(Integer duracion) {
        return duracion != null
                && duracion >= 5
                && duracion <= 240
                && esMultiploDeQuince(duracion);
    }
}
