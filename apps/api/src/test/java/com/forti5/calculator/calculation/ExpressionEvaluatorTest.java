package com.forti5.calculator.calculation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class ExpressionEvaluatorTest {
    private final ExpressionEvaluator evaluator = new ExpressionEvaluator();

    @Test
    void evaluatesOperatorPrecedence() {
        assertEquals(14.0, evaluator.evaluate("2 + 3 * 4", AngleUnit.RAD), 1e-9);
        assertEquals(512.0, evaluator.evaluate("2^3^2", AngleUnit.RAD), 1e-9);
        assertEquals(-4.0, evaluator.evaluate("-2^2", AngleUnit.RAD), 1e-9);
    }

    @Test
    void evaluatesScientificFunctions() {
        assertEquals(1.0, evaluator.evaluate("sin(pi / 2)", AngleUnit.RAD), 1e-9);
        assertEquals(3.0, evaluator.evaluate("sqrt(9)", AngleUnit.RAD), 1e-9);
        assertEquals(120.0, evaluator.evaluate("5!", AngleUnit.RAD), 1e-9);
    }

    @Test
    void respectsDegreeAngles() {
        assertEquals(1.0, evaluator.evaluate("sin(90)", AngleUnit.DEG), 1e-9);
        assertEquals(60.0, evaluator.evaluate("asin(sin(60))", AngleUnit.DEG), 1e-9);
    }

    @Test
    void evaluatesGraphVariable() {
        assertEquals(9.0, evaluator.evaluate("x^2", 3.0, AngleUnit.RAD), 1e-9);
        assertEquals(2.0, evaluator.evaluate("2x", 1.0, AngleUnit.RAD), 1e-9);
    }

    @Test
    void rejectsInvalidExpressions() {
        assertThrows(IllegalArgumentException.class, () -> evaluator.evaluate("2 / 0", AngleUnit.RAD));
        assertThrows(IllegalArgumentException.class, () -> evaluator.evaluate("sin()", AngleUnit.RAD));
        assertThrows(IllegalArgumentException.class, () -> evaluator.evaluate("x + 1", AngleUnit.RAD));
    }
}
