
package com.banking.banking_transaction_system.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import com.banking.banking_transaction_system.service.TransactionService;

/**
 * Concurrency integration test verifying that pessimistic row locking prevents
 * simultaneous withdrawals from overdrawing an account.
 */
@SpringBootTest
@ActiveProfiles("test")
class TransactionConcurrencyIT {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private String accountNumber;
    private Long customerId;
    private Long accountId;

    @BeforeEach
    void setUp() {

        String token = UUID.randomUUID()
                .toString()
                .replace("-", "");

        String email = "concurrency-" + token + "@example.com";
        accountNumber = "CON" + token.substring(0, 12);

        jdbcTemplate.update(
                """
                INSERT INTO customer (full_name, email, phone)
                VALUES (?, ?, ?)
                """,
                "Concurrency Test Customer",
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
                new BigDecimal("10000.00"),
                "ACTIVE"
        );

        accountId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                accountNumber
        );
    }

    @Test
    void shouldPreventConcurrentWithdrawalsFromOverdrawingAccount()
            throws Exception {

        BigDecimal amount1 = new BigDecimal("7000");
        BigDecimal amount2 = new BigDecimal("5000");

        // Use two latches so both worker threads contend on the same account at the exact same instant.
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        Callable<Boolean> withdrawal1 = () -> {
            ready.countDown();
            start.await();

            try {
                transactionService.withdraw(
                        accountNumber,
                        amount1,
                        UUID.randomUUID().toString(),
                        customerId);
                return true;
            } catch (RuntimeException ex) {
                return false;
            }
        };

        Callable<Boolean> withdrawal2 = () -> {
            ready.countDown();
            start.await();

            try {
                transactionService.withdraw(
                        accountNumber,
                        amount2,
                        UUID.randomUUID().toString(),
                        customerId);
                return true;
            } catch (RuntimeException ex) {
                return false;
            }
        };

        try {
            Future<Boolean> result1 = executor.submit(withdrawal1);
            Future<Boolean> result2 = executor.submit(withdrawal2);

            assertTrue(ready.await(5, TimeUnit.SECONDS));
            start.countDown();

            boolean firstSucceeded = result1.get(15, TimeUnit.SECONDS);
            boolean secondSucceeded = result2.get(15, TimeUnit.SECONDS);

            BigDecimal finalBalance = jdbcTemplate.queryForObject(
                    "SELECT balance FROM account WHERE account_number = ?",
                    BigDecimal.class,
                    accountNumber);

            assertNotEquals(firstSucceeded, secondSucceeded);
            assertTrue(finalBalance.compareTo(BigDecimal.ZERO) >= 0);

            assertEquals(
                    1,
                    (firstSucceeded ? 1 : 0) + (secondSucceeded ? 1 : 0));

            System.out.println("Withdrawal 1 success: " + firstSucceeded);
            System.out.println("Withdrawal 2 success: " + secondSucceeded);
            System.out.println("Final balance: " + finalBalance);

        } finally {
            start.countDown();
            executor.shutdownNow();
        }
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
                    WHERE source_account_id = ?
                       OR destination_account_id = ?
                )
                """,
                accountId,
                accountId
        );

        jdbcTemplate.update(
                """
                DELETE FROM failed_transaction
                WHERE transaction_id IN (
                    SELECT transaction_id
                    FROM banking_transaction
                    WHERE source_account_id = ?
                       OR destination_account_id = ?
                )
                """,
                accountId,
                accountId
        );

        jdbcTemplate.update(
                """
                DELETE FROM banking_transaction
                WHERE source_account_id = ?
                   OR destination_account_id = ?
                """,
                accountId,
                accountId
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
