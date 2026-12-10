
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.context.ActiveProfiles;

import com.banking.banking_transaction_system.service.TransactionService;

/**
 * Integration tests verifying that customers cannot deposit to, withdraw from,
 * transfer from, or view history of accounts owned by another customer.
 */
@SpringBootTest
@ActiveProfiles("test")
class AccountOwnershipIT {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private String customerOneAccount;
    private String customerTwoAccount;

    private Long customerOneId;
    private Long customerTwoId;

    private final String idempotencyKey = UUID.randomUUID().toString();

    private BigDecimal originalBalanceOne;
    private BigDecimal originalBalanceTwo;

    @BeforeEach
    void setUp() {

        String token = UUID.randomUUID()
                .toString()
                .replace("-", "");

        String emailOne = "ownership-one-" + token + "@example.com";
        String emailTwo = "ownership-two-" + token + "@example.com";

        customerOneAccount = "OWN1" + token.substring(0, 12);
        customerTwoAccount = "OWN2" + token.substring(0, 12);

        jdbcTemplate.update(
                """
                INSERT INTO customer (full_name, email, phone)
                VALUES (?, ?, ?)
                """,
                "Ownership Customer One",
                emailOne,
                "9876543210"
        );

        jdbcTemplate.update(
                """
                INSERT INTO customer (full_name, email, phone)
                VALUES (?, ?, ?)
                """,
                "Ownership Customer Two",
                emailTwo,
                "9876543211"
        );

        customerOneId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                emailOne
        );

        customerTwoId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                emailTwo
        );

        jdbcTemplate.update(
                """
                INSERT INTO account
                    (account_number, customer_id, balance, account_status)
                VALUES (?, ?, ?, ?)
                """,
                customerOneAccount,
                customerOneId,
                new BigDecimal("1000.00"),
                "ACTIVE"
        );

        jdbcTemplate.update(
                """
                INSERT INTO account
                    (account_number, customer_id, balance, account_status)
                VALUES (?, ?, ?, ?)
                """,
                customerTwoAccount,
                customerTwoId,
                new BigDecimal("2000.00"),
                "ACTIVE"
        );

        originalBalanceOne = new BigDecimal("1000.00");
        originalBalanceTwo = new BigDecimal("2000.00");
    }

    @Test
    void shouldRejectDepositIntoAnotherCustomersAccount() {

        assertThrows(AccessDeniedException.class, () ->
                transactionService.deposit(
                        customerTwoAccount,
                        new BigDecimal("100"),
                        idempotencyKey,
                        customerOneId));
    }

    @Test
    void shouldRejectWithdrawalFromAnotherCustomersAccount() {

        assertThrows(AccessDeniedException.class, () ->
                transactionService.withdraw(
                        customerTwoAccount,
                        new BigDecimal("100"),
                        idempotencyKey,
                        customerOneId));
    }

    @Test
    void shouldRejectTransferFromAnotherCustomersAccount() {

        assertThrows(AccessDeniedException.class, () ->
                transactionService.transfer(
                        customerTwoAccount,
                        customerOneAccount,
                        new BigDecimal("100"),
                        idempotencyKey,
                        customerOneId));
    }

    @Test
    void shouldAllowTransferToAnotherCustomersAccount() {

        transactionService.transfer(
                customerOneAccount,
                customerTwoAccount,
                new BigDecimal("100"),
                idempotencyKey,
                customerOneId);

        BigDecimal senderBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                customerOneAccount);

        BigDecimal receiverBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                customerTwoAccount);

        assertEquals(
                originalBalanceOne.subtract(new BigDecimal("100")),
                senderBalance);

        assertEquals(
                originalBalanceTwo.add(new BigDecimal("100")),
                receiverBalance);
    }

    @Test
    void shouldRejectViewingAnotherCustomersTransactionHistory() {

        assertThrows(AccessDeniedException.class, () ->
                transactionService.getTransactionHistory(
                        customerTwoAccount,
                        customerOneId));
    }

    @AfterEach
    void tearDown() {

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

        if (customerOneAccount != null) {
            jdbcTemplate.update(
                    "DELETE FROM account WHERE account_number IN (?, ?)",
                    customerOneAccount,
                    customerTwoAccount
            );
        }

        if (customerOneId != null && customerTwoId != null) {
            jdbcTemplate.update(
                    "DELETE FROM customer WHERE customer_id IN (?, ?)",
                    customerOneId,
                    customerTwoId
            );
        }
    }
}
