package com.forti5.calculator.calculation;

import java.time.Instant;

public record HistoryEntry(
    long id,
    String expression,
    String result,
    CalculatorMode mode,
    Instant createdAt
) {
}
