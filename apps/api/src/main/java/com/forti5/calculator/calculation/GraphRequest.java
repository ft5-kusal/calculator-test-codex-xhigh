package com.forti5.calculator.calculation;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record GraphRequest(
    @NotBlank(message = "Expression is required") String expression,
    @DecimalMin(value = "-1000000.0", message = "Minimum x is too small") double minX,
    @DecimalMax(value = "1000000.0", message = "Maximum x is too large") double maxX,
    @Positive(message = "Samples must be positive") int samples,
    AngleUnit angleUnit
) {
}
