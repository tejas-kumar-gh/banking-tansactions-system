
package com.banking.banking_transaction_system;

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

import com.banking.banking_transaction_system.exception.DuplicateTransactionException;
import com.banking.banking_transaction_system.service.TransactionService;

@SpringBootTest
class TransactionIdempotencyTest {

    @Autowired
    private TransactionService transactionService;
@Autowired
private JdbcTemplate jdbcTemplate;
  

    private final String accountNumber = "ACC1001";
    private final String idempotencyKey = UUID.randomUUID().toString();
    private final Long customerId = 1L;

    private BigDecimal originalBalance;


@AfterEach
void restoreAccountStatus() {
    jdbcTemplate.update(
            "UPDATE account SET account_status = 'ACTIVE' WHERE account_number = ?",
            "ACC1001"
    );
}
    @BeforeEach
    void setUp() {

        originalBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountNumber
        );

        jdbcTemplate.update(
                "UPDATE account SET balance = 10000.00 WHERE account_number = ?",
                accountNumber
        );
    }

    @Test
    void shouldPreventDuplicateDeposit() {

        BigDecimal amount = new BigDecimal("500.00");

        transactionService.deposit(
                accountNumber, amount, idempotencyKey, customerId
        );

        assertThrows(
                DuplicateTransactionException.class,
                () -> transactionService.deposit(
                        accountNumber, amount, idempotencyKey, customerId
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

        assertEquals(0, new BigDecimal("10500.00").compareTo(finalBalance));
        assertEquals(1, transactionCount);
    }
@AfterEach
void cleanUp() {

    jdbcTemplate.update(
            "DELETE FROM transaction_audit WHERE transaction_id IN " +
            "(SELECT transaction_id FROM banking_transaction WHERE idempotency_key = ?)",
            idempotencyKey
    );

    jdbcTemplate.update(
            "DELETE FROM failed_transaction WHERE transaction_id IN " +
            "(SELECT transaction_id FROM banking_transaction WHERE idempotency_key = ?)",
            idempotencyKey
    );

    jdbcTemplate.update(
            "DELETE FROM banking_transaction WHERE idempotency_key = ?",
            idempotencyKey
    );

    jdbcTemplate.update(
            "UPDATE account SET balance = ? WHERE account_number = ?",
            originalBalance,
            accountNumber
    );
}
}
