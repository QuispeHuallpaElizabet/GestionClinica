package com.novasalud.backend.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class MultiploDeQuinceValidator implements ConstraintValidator<MultiploDeQuince, Integer> {

    @Override
    public boolean isValid(Integer value, ConstraintValidatorContext context) {
        return DuracionCitaRules.esMultiploDeQuince(value);
    }
}
