package com.novasalud.backend.validation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

@Documented
@Constraint(validatedBy = MultiploDeQuinceValidator.class)
@Target({ ElementType.FIELD, ElementType.PARAMETER })
@Retention(RetentionPolicy.RUNTIME)
public @interface MultiploDeQuince {
    String message() default "La duración debe ser múltiplo de 15 minutos";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
