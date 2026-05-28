package com.forti5.calculator.calculation;

import jakarta.annotation.PostConstruct;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class HistoryRepository {
    private final JdbcTemplate jdbcTemplate;

    public HistoryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void init() {
        jdbcTemplate.execute("""
            CREATE TABLE IF NOT EXISTS calculation_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                expression TEXT NOT NULL,
                result TEXT NOT NULL,
                mode TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """);
    }

    public void save(String expression, String result, CalculatorMode mode, Instant createdAt) {
        jdbcTemplate.update(
            "INSERT INTO calculation_history (expression, result, mode, created_at) VALUES (?, ?, ?, ?)",
            expression,
            result,
            mode.name(),
            createdAt.toString()
        );
    }

    public List<HistoryEntry> findRecent(int limit) {
        int boundedLimit = Math.max(1, Math.min(limit, 100));
        return jdbcTemplate.query(
            "SELECT id, expression, result, mode, created_at FROM calculation_history ORDER BY id DESC LIMIT ?",
            this::mapRow,
            boundedLimit
        );
    }

    public void clear() {
        jdbcTemplate.update("DELETE FROM calculation_history");
    }

    private HistoryEntry mapRow(ResultSet rs, int rowNumber) throws SQLException {
        return new HistoryEntry(
            rs.getLong("id"),
            rs.getString("expression"),
            rs.getString("result"),
            CalculatorMode.valueOf(rs.getString("mode")),
            Instant.parse(rs.getString("created_at"))
        );
    }
}
