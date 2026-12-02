
package com.banking.banking_transaction_system;
import com.banking.banking_transaction_system.service.AccountService;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import com.banking.banking_transaction_system.exception.AccountNotFoundException;

@SpringBootTest
class AccountStatusManagementTest {

    @Autowired
    private AccountService accountService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Long accountId;

    @BeforeEach
    void setUp() {
        accountId = jdbcTemplate.queryForObject(
            "SELECT account_id FROM account WHERE account_number = ?",
            Long.class,
            "ACC1005"
        );

        jdbcTemplate.update(
            "DELETE FROM account_status_history WHERE account_id = ?",
            accountId
        );

        jdbcTemplate.update(
            "UPDATE account SET account_status = 'ACTIVE' WHERE account_id = ?",
            accountId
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
                "UPDATE account SET account_status = 'ACTIVE' WHERE account_id = ?",
                accountId
            );
        }
    }

    @Test
    void shouldBlockAccountAndSaveHistory() {
        accountService.updateAccountStatus(
            "ACC1005",
            "BLOCKED",
            "Test block"
        );

        String status = jdbcTemplate.queryForObject(
            "SELECT account_status FROM account WHERE account_id = ?",
            String.class,
            accountId
        );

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
                "ACC1005",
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
                "ACC1005",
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
                "ACC1005",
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
