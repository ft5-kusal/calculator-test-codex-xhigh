package com.forti5.calculator.calculation;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;

@Service
public class CalculatorService {
    private final ExpressionEvaluator expressionEvaluator;
    private final HistoryRepository historyRepository;

    public CalculatorService(ExpressionEvaluator expressionEvaluator, HistoryRepository historyRepository) {
        this.expressionEvaluator = expressionEvaluator;
        this.historyRepository = historyRepository;
    }

    public CalculationResponse calculate(CalculationRequest request) {
        CalculatorMode mode = request.mode() == null ? CalculatorMode.STANDARD : request.mode();
        AngleUnit angleUnit = request.angleUnit() == null ? AngleUnit.RAD : request.angleUnit();
        double value = expressionEvaluator.evaluate(request.expression(), angleUnit);
        String result = formatResult(value);
        Instant createdAt = Instant.now();
        historyRepository.save(request.expression(), result, mode, createdAt);
        return new CalculationResponse(request.expression(), result, mode, createdAt);
    }

    public GraphResponse graph(GraphRequest request) {
        if (request.minX() >= request.maxX()) {
            throw new IllegalArgumentException("Minimum x must be less than maximum x");
        }

        AngleUnit angleUnit = request.angleUnit() == null ? AngleUnit.RAD : request.angleUnit();
        int samples = Math.max(50, Math.min(request.samples(), 600));
        double step = (request.maxX() - request.minX()) / (samples - 1);
        List<GraphPoint> points = new ArrayList<>(samples);

        for (int i = 0; i < samples; i++) {
            double x = request.minX() + (step * i);
            Double y = null;
            try {
                double evaluated = expressionEvaluator.evaluate(request.expression(), x, angleUnit);
                if (Double.isFinite(evaluated)) {
                    y = evaluated;
                }
            } catch (IllegalArgumentException ignored) {
                y = null;
            }
            points.add(new GraphPoint(x, y));
        }

        return new GraphResponse(request.expression(), request.minX(), request.maxX(), points);
    }

    public List<HistoryEntry> history() {
        return historyRepository.findRecent(25);
    }

    public void clearHistory() {
        historyRepository.clear();
    }

    private String formatResult(double value) {
        if (!Double.isFinite(value)) {
            throw new IllegalArgumentException("Result is not finite");
        }
        if (Math.abs(value) < 1e-12) {
            return "0";
        }
        double abs = Math.abs(value);
        if (abs >= 1e12 || abs < 1e-8) {
            return String.format(Locale.US, "%.12g", value);
        }
        return BigDecimal.valueOf(value)
            .setScale(12, RoundingMode.HALF_UP)
            .stripTrailingZeros()
            .toPlainString();
    }
}
