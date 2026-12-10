
package com.banking.banking_transaction_system.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * JDBC repository for appending lifecycle audit events to {@code transaction_audit}.
 */
@Repository
public class TransactionAuditRepository {

    private final JdbcTemplate jdbcTemplate;

    public TransactionAuditRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Inserts an audit log entry describing a transaction milestone or failure event.
     */
    public void save(String transactionId, String eventType, String description) {

        String sql = """
                INSERT INTO transaction_audit
                (transaction_id, event_type, description)
                VALUES (?, ?, ?)
                """;

        jdbcTemplate.update(sql, transactionId, eventType, description);
    }
}
