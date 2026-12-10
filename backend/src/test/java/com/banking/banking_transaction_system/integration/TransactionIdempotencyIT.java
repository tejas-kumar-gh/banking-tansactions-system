
package com.banking.banking_transaction_system.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import com.banking.banking_transaction_system.exception.DuplicateTransactionException;
import com.banking.banking_transaction_system.service.TransactionService;

/**
 * Integration test verifying that replaying a deposit with the same idempotency key
 * throws {@link DuplicateTransactionException} without applying the credit twice.
 */
@SpringBootTest
@ActiveProfiles("test")
class TransactionIdempotencyIT {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private String accountNumber;
    private String idempotencyKey = UUID.randomUUID().toString();

    private Long customerId;
    private Long accountId;

    private BigDecimal originalBalance;

    @BeforeEach
    void setUp() {

        String token = UUID.randomUUID()
                .toString()
                .replace("-", "");

        String email = "idempotency-" + token + "@example.com";
        accountNumber = "IDM" + token.substring(0, 12);

        originalBalance = new BigDecimal("10000.00");

        jdbcTemplate.update(
                """
                INSERT INTO customer (full_name, email, phone)
                VALUES (?, ?, ?)
                """,
                "Idempotency Test Customer",
                email,
                "9876543210"
        );

        customerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                email
        );

        jdbcTemplate.update(
                """
                INSERT INTO account
                    (account_number, customer_id, balance, account_status)
                VALUES (?, ?, ?, ?)
                """,
                accountNumber,
                customerId,
                originalBalance,
                "ACTIVE"
        );

        accountId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                accountNumber
        );
    }

    @Test
    void shouldPreventDuplicateDeposit() {

        BigDecimal amount = new BigDecimal("500.00");

        transactionService.deposit(
                accountNumber,
                amount,
                idempotencyKey,
                customerId
        );

        assertThrows(
                DuplicateTransactionException.class,
                () -> transactionService.deposit(
                        accountNumber,
                        amount,
                        idempotencyKey,
                        customerId
                )
        );

        BigDecimal finalBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountNumber
        );

        Integer transactionCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM banking_transaction WHERE idempotency_key = ?",
                Integer.class,
                idempotencyKey
        );

        assertEquals(
                0,
                new BigDecimal("10500.00").compareTo(finalBalance)
        );

        assertEquals(1, transactionCount);
    }

    @AfterEach
    void tearDown() {

        if (accountId != null) {

            jdbcTemplate.update(
                    """
                    DELETE FROM transaction_audit
                    WHERE transaction_id IN (
                        SELECT transaction_id
                        FROM banking_transaction
                        WHERE idempotency_key = ?
                    )
                    """,
                    idempotencyKey
            );

            jdbcTemplate.update(
                    """
                    DELETE FROM failed_transaction
                    WHERE transaction_id IN (
                        SELECT transaction_id
                        FROM banking_transaction
                        WHERE idempotency_key = ?
                    )
                    """,
                    idempotencyKey
            );

            jdbcTemplate.update(
                    "DELETE FROM banking_transaction WHERE idempotency_key = ?",
                    idempotencyKey
            );

            jdbcTemplate.update(
                    "DELETE FROM account WHERE account_id = ?",
                    accountId
            );
        }

        if (customerId != null) {
            jdbcTemplate.update(
                    "DELETE FROM customer WHERE customer_id = ?",
                    customerId
            );
        }
    }
}
