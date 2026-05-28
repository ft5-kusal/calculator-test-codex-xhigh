package com.forti5.calculator.calculation;

import java.time.Instant;

public record CalculationResponse(
    String expression,
    String result,
    CalculatorMode mode,
    Instant createdAt
) {
}
