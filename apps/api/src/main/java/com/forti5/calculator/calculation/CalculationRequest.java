package com.forti5.calculator.calculation;

import jakarta.validation.constraints.NotBlank;

public record CalculationRequest(
    @NotBlank(message = "Expression is required") String expression,
    CalculatorMode mode,
    AngleUnit angleUnit
) {
}
