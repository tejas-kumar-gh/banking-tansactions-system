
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
import org.springframework.security.access.AccessDeniedException;

import com.banking.banking_transaction_system.service.TransactionService;

@SpringBootTest
class AccountOwnershipTest {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final String customerOneAccount = "ACC1001";
    private final String customerTwoAccount = "ACC1003";

    private final Long customerOneId = 1L;
    private final Long customerTwoId = 2L;

    private final String idempotencyKey = UUID.randomUUID().toString();

    private BigDecimal originalBalanceOne;
    private BigDecimal originalBalanceTwo;

    @BeforeEach
    void saveOriginalBalances() {
        originalBalanceOne = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                customerOneAccount);

        originalBalanceTwo = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                customerTwoAccount);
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
    void restoreDatabase() {

        jdbcTemplate.update(
                "DELETE FROM transaction_audit WHERE transaction_id IN " +
                "(SELECT transaction_id FROM banking_transaction WHERE idempotency_key = ?)",
                idempotencyKey);

        jdbcTemplate.update(
                "DELETE FROM failed_transaction WHERE transaction_id IN " +
                "(SELECT transaction_id FROM banking_transaction WHERE idempotency_key = ?)",
                idempotencyKey);

        jdbcTemplate.update(
                "DELETE FROM banking_transaction WHERE idempotency_key = ?",
                idempotencyKey);

        jdbcTemplate.update(
                "UPDATE account SET balance = ? WHERE account_number = ?",
                originalBalanceOne,
                customerOneAccount);

        jdbcTemplate.update(
                "UPDATE account SET balance = ? WHERE account_number = ?",
                originalBalanceTwo,
                customerTwoAccount);
    }
}
