
package com.banking.banking_transaction_system.integration;

import com.banking.banking_transaction_system.service.AccountService;
import com.banking.banking_transaction_system.exception.AccountNotFoundException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

/**
 * Integration tests verifying account status transitions ({@code ACTIVE}/{@code BLOCKED})
 * and audit logging in {@code account_status_history}.
 */
@SpringBootTest
@ActiveProfiles("test")
class AccountStatusManagementIT {

    @Autowired
    private AccountService accountService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Long customerId;
    private Long accountId;
    private String accountNumber;

    @BeforeEach
    void setUp() {

        String token = UUID.randomUUID()
                .toString()
                .replace("-", "");

        String email = "status-test-" + token + "@example.com";
        accountNumber = "TST" + token.substring(0, 12);

        jdbcTemplate.update(
                """
                INSERT INTO customer (full_name, email, phone)
                VALUES (?, ?, ?)
                """,
                "Status Test Customer",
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
                1000.00,
                "ACTIVE"
        );

        accountId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                accountNumber
        );
    }

    @AfterEach
    void tearDown() {

        if (accountId != null) {
            jdbcTemplate.update(
                    "DELETE FROM account_status_history WHERE account_id = ?",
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

    @Test
    void shouldBlockAccountAndSaveHistory() {

        accountService.updateAccountStatus(
                accountNumber,
                "BLOCKED",
                "Test block"
        );

        String status = getAccountStatus();

        assertEquals("BLOCKED", status);

        Map<String, Object> history = jdbcTemplate.queryForMap(
                """
                SELECT previous_status, new_status, reason
                FROM account_status_history
                WHERE account_id = ?
                """,
                accountId
        );

        assertEquals("ACTIVE", history.get("previous_status"));
        assertEquals("BLOCKED", history.get("new_status"));
        assertEquals("Test block", history.get("reason"));
    }

    @Test
    void shouldRejectInvalidStatus() {

        assertThrows(
                IllegalArgumentException.class,
                () -> accountService.updateAccountStatus(
                        accountNumber,
                        "SUSPENDED",
                        "Invalid status test"
                )
        );

        assertEquals("ACTIVE", getAccountStatus());
        assertEquals(0, getHistoryCount());
    }

    @Test
    void shouldRejectBlankReason() {

        assertThrows(
                IllegalArgumentException.class,
                () -> accountService.updateAccountStatus(
                        accountNumber,
                        "BLOCKED",
                        " "
                )
        );

        assertEquals("ACTIVE", getAccountStatus());
        assertEquals(0, getHistoryCount());
    }

    @Test
    void shouldRejectMissingAccount() {

        assertThrows(
                AccountNotFoundException.class,
                () -> accountService.updateAccountStatus(
                        "ACC999999",
                        "BLOCKED",
                        "Missing account test"
                )
        );
    }

    @Test
    void shouldRejectSameStatus() {

        assertThrows(
                IllegalArgumentException.class,
                () -> accountService.updateAccountStatus(
                        accountNumber,
                        "ACTIVE",
                        "Same status test"
                )
        );

        assertEquals("ACTIVE", getAccountStatus());
        assertEquals(0, getHistoryCount());
    }

    private String getAccountStatus() {

        return jdbcTemplate.queryForObject(
                "SELECT account_status FROM account WHERE account_id = ?",
                String.class,
                accountId
        );
    }

    private int getHistoryCount() {

        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM account_status_history WHERE account_id = ?",
                Integer.class,
                accountId
        );
    }
}
