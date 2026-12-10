package com.banking.banking_transaction_system.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * JDBC repository for persisting failed transaction diagnostics into {@code failed_transaction}.
 */
@Repository
public class FailedTransactionRepository {

    private final JdbcTemplate jdbcTemplate;

    public FailedTransactionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Records the failure reason and error category for a failed transaction attempt.
     */
    public void save(
            String transactionId,
            String failureReason,
            String errorCategory) {

        String sql = """
            INSERT INTO failed_transaction
            (transaction_id, failure_reason, error_category)
            VALUES (?, ?, ?)
        """;

        jdbcTemplate.update(
                sql,
                transactionId,
                failureReason,
                errorCategory
        );
    }
}