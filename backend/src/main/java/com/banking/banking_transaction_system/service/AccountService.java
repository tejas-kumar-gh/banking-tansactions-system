
package com.banking.banking_transaction_system.service;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.banking.banking_transaction_system.exception.AccountNotFoundException;
import com.banking.banking_transaction_system.exception.CustomerNotFoundException;
import com.banking.banking_transaction_system.model.Account;
import com.banking.banking_transaction_system.repository.AccountRepository;

/**
 * Service managing customer bank account creation, administrative status transitions,
 * and ownership checks.
 */
@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final JdbcTemplate jdbcTemplate;

    public AccountService(AccountRepository accountRepository,
                          JdbcTemplate jdbcTemplate) {
        this.accountRepository = accountRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Creates a new {@code ACTIVE} account for an existing customer with a non-negative initial balance.
     */
    @Transactional
    public Account createAccount(Long customerId, BigDecimal initialBalance) {

        if (initialBalance == null || initialBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Initial balance cannot be negative");
        }

        // Verify the customer exists before generating and persisting an account.
        String customerSql = """
                SELECT COUNT(*)
                FROM customer
                WHERE customer_id = ?
                """;

        Integer count = jdbcTemplate.queryForObject(
                customerSql, Integer.class, customerId
        );

       if (count == null || count == 0) {
    throw new CustomerNotFoundException(
            "Customer not found with ID: " + customerId
    );
}

        String accountNumber = "ACC"
        + UUID.randomUUID().toString()
                .replace("-", "")
                .substring(0, 16)
                .toUpperCase();

        Account account = new Account(
                null,
                accountNumber,
                customerId,
                initialBalance,
                "ACTIVE"
        );

        return accountRepository.save(account);
    }

    /**
     * Locks the target account row, updates its lifecycle status ({@code ACTIVE},
     * {@code INACTIVE}, or {@code BLOCKED}), and appends an audit entry to {@code account_status_history}.
     */
    @Transactional
public void updateAccountStatus(
        String accountNumber,
        String newStatus,
        String reason) {

    if (newStatus == null || newStatus.isBlank()) {
        throw new IllegalArgumentException("Account status is required");
    }

    newStatus = newStatus.toUpperCase();

    if (!newStatus.equals("ACTIVE")
            && !newStatus.equals("INACTIVE")
            && !newStatus.equals("BLOCKED")) {
        throw new IllegalArgumentException("Invalid account status");
    }

    if (reason == null || reason.isBlank()) {
        throw new IllegalArgumentException("Reason is required");
    }

    // Lock the account row so concurrent transactions cannot observe or modify a stale status.
    Account account = accountRepository
            .findByAccountNumberForUpdate(accountNumber)
            .orElseThrow(() -> new AccountNotFoundException(
                    "Account not found: " + accountNumber));

    String previousStatus = account.getAccountStatus();

    if (previousStatus.equals(newStatus)) {
        throw new IllegalArgumentException(
                "Account already has status: " + newStatus);
    }

    String updateSql = """
            UPDATE account
            SET account_status = ?
            WHERE account_id = ?
            """;

    jdbcTemplate.update(
            updateSql,
            newStatus,
            account.getAccountId());

    // Record the status transition and admin reason for compliance auditing.
    String historySql = """
            INSERT INTO account_status_history
            (account_id, previous_status, new_status, reason)
            VALUES (?, ?, ?, ?)
            """;

    jdbcTemplate.update(
            historySql,
            account.getAccountId(),
            previousStatus,
            newStatus,
            reason);
}

/**
 * Lists all bank accounts owned by the authenticated customer.
 */
public List<Account> getMyAccounts(Long customerId) {

    return accountRepository.findByCustomerId(customerId);
}

/**
 * Verifies that {@code accountNumber} belongs to {@code customerId}, throwing
 * {@link org.springframework.security.access.AccessDeniedException} otherwise.
 */
public void validateAccountOwnership(String accountNumber, Long customerId) {

    Account account = accountRepository
            .findByAccountNumber(accountNumber)
            .orElseThrow(() -> new AccountNotFoundException(
                    "Account not found: " + accountNumber));

    if (!account.getCustomerId().equals(customerId)) {
        throw new org.springframework.security.access.AccessDeniedException(
                "You are not authorized to access this account");
    }
}
}
