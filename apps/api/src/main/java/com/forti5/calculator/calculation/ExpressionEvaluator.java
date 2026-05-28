package com.forti5.calculator.calculation;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class ExpressionEvaluator {
    public double evaluate(String expression, AngleUnit angleUnit) {
        return evaluate(expression, Map.of(), angleUnit);
    }

    public double evaluate(String expression, double x, AngleUnit angleUnit) {
        return evaluate(expression, Map.of("x", x), angleUnit);
    }

    private double evaluate(String expression, Map<String, Double> variables, AngleUnit angleUnit) {
        if (expression == null || expression.isBlank()) {
            throw new IllegalArgumentException("Expression is required");
        }
        Parser parser = new Parser(expression, variables, angleUnit == null ? AngleUnit.RAD : angleUnit);
        double value = parser.parse();
        if (!Double.isFinite(value)) {
            throw new IllegalArgumentException("Result is not finite");
        }
        return value;
    }

    private static final class Parser {
        private final String input;
        private final Map<String, Double> variables;
        private final AngleUnit angleUnit;
        private int position;

        private Parser(String input, Map<String, Double> variables, AngleUnit angleUnit) {
            this.input = input
                .replace(" ", "")
                .replace("\t", "")
                .replace("\r", "")
                .replace("\n", "")
                .replace("PI", "pi")
                .replace("Pi", "pi");
            this.variables = variables;
            this.angleUnit = angleUnit;
        }

        private double parse() {
            double value = parseExpression();
            if (!isEnd()) {
                throw error("Unexpected token '" + current() + "'");
            }
            return value;
        }

        private double parseExpression() {
            double value = parseTerm();
            while (true) {
                if (match('+')) {
                    value += parseTerm();
                } else if (match('-')) {
                    value -= parseTerm();
                } else {
                    return value;
                }
            }
        }

        private double parseTerm() {
            double value = parseUnary();
            while (true) {
                if (match('*')) {
                    value *= parseUnary();
                } else if (match('/')) {
                    double divisor = parseUnary();
                    if (Math.abs(divisor) < 1e-15) {
                        throw error("Division by zero");
                    }
                    value /= divisor;
                } else if (isImplicitMultiplicationAhead()) {
                    value *= parseUnary();
                } else {
                    return value;
                }
            }
        }

        private double parseUnary() {
            if (match('+')) {
                return parseUnary();
            }
            if (match('-')) {
                return -parseUnary();
            }
            return parsePower();
        }

        private double parsePower() {
            double value = parsePostfix();
            if (match('^')) {
                value = Math.pow(value, parseUnary());
            }
            return value;
        }

        private double parsePostfix() {
            double value = parsePrimary();
            while (true) {
                if (match('!')) {
                    value = factorial(value);
                } else if (match('%')) {
                    value /= 100.0;
                } else {
                    return value;
                }
            }
        }

        private double parsePrimary() {
            if (match('(')) {
                double value = parseExpression();
                expect(')');
                return value;
            }
            if (isNumberStart()) {
                return parseNumber();
            }
            if (isIdentifierStart()) {
                String identifier = parseIdentifier();
                return parseIdentifierValue(identifier);
            }
            throw error("Expected a number, function, or group");
        }

        private double parseIdentifierValue(String identifier) {
            String normalized = identifier.toLowerCase(Locale.US);
            return switch (normalized) {
                case "pi" -> Math.PI;
                case "e" -> Math.E;
                case "tau" -> Math.PI * 2;
                case "x" -> variables.containsKey("x")
                    ? variables.get("x")
                    : throwError("Variable x is only available in graphing mode");
                default -> parseFunction(normalized);
            };
        }

        private double parseFunction(String name) {
            expect('(');
            List<Double> args = new ArrayList<>();
            if (!match(')')) {
                do {
                    args.add(parseExpression());
                } while (match(','));
                expect(')');
            }
            return callFunction(name, args);
        }

        private double callFunction(String name, List<Double> args) {
            return switch (name) {
                case "sin" -> Math.sin(toRadians(singleArg(name, args)));
                case "cos" -> Math.cos(toRadians(singleArg(name, args)));
                case "tan" -> Math.tan(toRadians(singleArg(name, args)));
                case "asin" -> fromRadians(Math.asin(singleArg(name, args)));
                case "acos" -> fromRadians(Math.acos(singleArg(name, args)));
                case "atan" -> fromRadians(Math.atan(singleArg(name, args)));
                case "sqrt" -> Math.sqrt(singleArg(name, args));
                case "abs" -> Math.abs(singleArg(name, args));
                case "ln" -> Math.log(singleArg(name, args));
                case "log" -> Math.log10(singleArg(name, args));
                case "exp" -> Math.exp(singleArg(name, args));
                case "floor" -> Math.floor(singleArg(name, args));
                case "ceil" -> Math.ceil(singleArg(name, args));
                case "round" -> Math.rint(singleArg(name, args));
                case "pow" -> Math.pow(arg(name, args, 0), arg(name, args, 1));
                case "min" -> args.stream().mapToDouble(Double::doubleValue).min()
                    .orElseThrow(() -> error("min requires at least one argument"));
                case "max" -> args.stream().mapToDouble(Double::doubleValue).max()
                    .orElseThrow(() -> error("max requires at least one argument"));
                default -> throwError("Unknown function '" + name + "'");
            };
        }

        private double singleArg(String name, List<Double> args) {
            if (args.size() != 1) {
                throw error(name + " requires one argument");
            }
            return args.getFirst();
        }

        private double arg(String name, List<Double> args, int index) {
            if (args.size() <= index) {
                throw error(name + " requires " + (index + 1) + " arguments");
            }
            return args.get(index);
        }

        private double toRadians(double value) {
            return angleUnit == AngleUnit.DEG ? Math.toRadians(value) : value;
        }

        private double fromRadians(double value) {
            return angleUnit == AngleUnit.DEG ? Math.toDegrees(value) : value;
        }

        private double factorial(double value) {
            if (value < 0 || Math.rint(value) != value || value > 170) {
                throw error("Factorial requires an integer between 0 and 170");
            }
            double result = 1;
            for (int i = 2; i <= (int) value; i++) {
                result *= i;
            }
            return result;
        }

        private double parseNumber() {
            int start = position;
            boolean sawDigit = false;
            while (!isEnd() && Character.isDigit(current())) {
                position++;
                sawDigit = true;
            }
            if (!isEnd() && current() == '.') {
                position++;
                while (!isEnd() && Character.isDigit(current())) {
                    position++;
                    sawDigit = true;
                }
            }
            if (!sawDigit) {
                throw error("Invalid number");
            }
            if (!isEnd() && (current() == 'e' || current() == 'E')) {
                int exponentMarker = position++;
                if (!isEnd() && (current() == '+' || current() == '-')) {
                    position++;
                }
                int exponentStart = position;
                while (!isEnd() && Character.isDigit(current())) {
                    position++;
                }
                if (exponentStart == position) {
                    position = exponentMarker;
                }
            }
            try {
                return Double.parseDouble(input.substring(start, position));
            } catch (NumberFormatException exception) {
                throw error("Invalid number");
            }
        }

        private String parseIdentifier() {
            int start = position;
            while (!isEnd() && (Character.isLetter(current()) || Character.isDigit(current()) || current() == '_')) {
                position++;
            }
            return input.substring(start, position);
        }

        private boolean isImplicitMultiplicationAhead() {
            if (isEnd()) {
                return false;
            }
            char next = current();
            return next == '(' || isIdentifierStart() || Character.isDigit(next) || next == '.';
        }

        private boolean isNumberStart() {
            return !isEnd() && (Character.isDigit(current()) || current() == '.');
        }

        private boolean isIdentifierStart() {
            return !isEnd() && Character.isLetter(current());
        }

        private boolean match(char expected) {
            if (!isEnd() && current() == expected) {
                position++;
                return true;
            }
            return false;
        }

        private void expect(char expected) {
            if (!match(expected)) {
                throw error("Expected '" + expected + "'");
            }
        }

        private char current() {
            return input.charAt(position);
        }

        private boolean isEnd() {
            return position >= input.length();
        }

        private IllegalArgumentException error(String message) {
            return new IllegalArgumentException(message + " at position " + position);
        }

        private double throwError(String message) {
            throw error(message);
        }
    }
}
