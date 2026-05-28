package com.forti5.calculator.calculation;

import java.util.List;

public record GraphResponse(
    String expression,
    double minX,
    double maxX,
    List<GraphPoint> points
) {
}
