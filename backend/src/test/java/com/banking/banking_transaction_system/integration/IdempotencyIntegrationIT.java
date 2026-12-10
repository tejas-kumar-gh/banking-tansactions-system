package com.banking.banking_transaction_system.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.banking.banking_transaction_system.model.AppUser;
import com.banking.banking_transaction_system.service.JwtService;

/**
 * HTTP-level integration tests verifying that replaying deposit or transfer requests
 * with the same {@code Idempotency-Key} returns 409 Conflict without duplicating balance changes.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IdempotencyIntegrationIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    private Long customerId;
    private Long accountOneId;
    private Long accountTwoId;
    private String accountOneNumber;
    private String accountTwoNumber;
    private String customerToken;

    @BeforeEach
    void setUp() {
        String token = UUID.randomUUID().toString().replace("-", "");
        String email = "idemp-it-" + token + "@example.com";
        accountOneNumber = "ID1" + token.substring(0, 12);
        accountTwoNumber = "ID2" + token.substring(0, 12);

        jdbcTemplate.update(
                "INSERT INTO customer (full_name, email, phone) VALUES (?, ?, ?)",
                "Idempotency Customer",
                email,
                "9876543210"
        );
        customerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                email
        );

        jdbcTemplate.update(
                "INSERT INTO account (account_number, customer_id, balance, account_status) VALUES (?, ?, ?, ?)",
                accountOneNumber,
                customerId,
                new BigDecimal("1000.00"),
                "ACTIVE"
        );
        jdbcTemplate.update(
                "INSERT INTO account (account_number, customer_id, balance, account_status) VALUES (?, ?, ?, ?)",
                accountTwoNumber,
                customerId,
                new BigDecimal("500.00"),
                "ACTIVE"
        );

        accountOneId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                accountOneNumber
        );
        accountTwoId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                accountTwoNumber
        );

        AppUser user = new AppUser();
        user.setCustomerId(customerId);
        user.setRole("CUSTOMER");
        customerToken = jwtService.generateToken(user, email);
    }

    @Test
    void shouldRejectDuplicateDepositRequestWithConflictAndApplyBalanceOnce() throws Exception {
        // Arrange
        String idempotencyKey = "dep-it-" + UUID.randomUUID();
        String payload = """
                {
                    "accountNumber": "%s",
                    "amount": "250.00"
                }
                """.formatted(accountOneNumber);

        // Act: 1. First request succeeds
        mockMvc.perform(post("/api/transactions/deposit")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", idempotencyKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balance").value(1250.00));

        // Act & Assert: 2-6. Replay with same key returns 409 CONFLICT
        mockMvc.perform(post("/api/transactions/deposit")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", idempotencyKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value("CONFLICT"));

        BigDecimal finalBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountOneNumber
        );
        assertEquals(0, new BigDecimal("1250.00").compareTo(finalBalance));

        Integer txCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM banking_transaction WHERE idempotency_key = ?",
                Integer.class,
                idempotencyKey
        );
        assertEquals(1, txCount);
    }

    @Test
    void shouldRejectDuplicateTransferRequestWithConflictAndPreserveBalances() throws Exception {
        // Arrange
        String idempotencyKey = "trf-it-" + UUID.randomUUID();
        String payload = """
                {
                    "fromAccountNumber": "%s",
                    "toAccountNumber": "%s",
                    "amount": "300.00"
                }
                """.formatted(accountOneNumber, accountTwoNumber);

        // Act: First transfer succeeds
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", idempotencyKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sender.balance").value(700.00))
                .andExpect(jsonPath("$.receiver.balance").value(800.00));

        // Act & Assert: Replay returns 409 CONFLICT
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", idempotencyKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value("CONFLICT"));

        BigDecimal senderBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountOneNumber
        );
        BigDecimal receiverBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountTwoNumber
        );
        assertEquals(0, new BigDecimal("700.00").compareTo(senderBalance));
        assertEquals(0, new BigDecimal("800.00").compareTo(receiverBalance));

        Integer txCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM banking_transaction WHERE idempotency_key = ?",
                Integer.class,
                idempotencyKey
        );
        assertEquals(1, txCount);
    }

    @AfterEach
    void tearDown() {
        if (accountOneId != null && accountTwoId != null) {
            jdbcTemplate.update(
                    """
                    DELETE FROM transaction_audit
                    WHERE transaction_id IN (
                        SELECT transaction_id FROM banking_transaction
                        WHERE source_account_id IN (?, ?) OR destination_account_id IN (?, ?)
                    )
                    """,
                    accountOneId,
                    accountTwoId,
                    accountOneId,
                    accountTwoId
            );
            jdbcTemplate.update(
                    """
                    DELETE FROM failed_transaction
                    WHERE transaction_id IN (
                        SELECT transaction_id FROM banking_transaction
                        WHERE source_account_id IN (?, ?) OR destination_account_id IN (?, ?)
                    )
                    """,
                    accountOneId,
                    accountTwoId,
                    accountOneId,
                    accountTwoId
            );
            jdbcTemplate.update(
                    "DELETE FROM banking_transaction WHERE source_account_id IN (?, ?) OR destination_account_id IN (?, ?)",
                    accountOneId,
                    accountTwoId,
                    accountOneId,
                    accountTwoId
            );
            jdbcTemplate.update(
                    "DELETE FROM account WHERE account_id IN (?, ?)",
                    accountOneId,
                    accountTwoId
            );
        }

        if (customerId != null) {
            jdbcTemplate.update("DELETE FROM customer WHERE customer_id = ?", customerId);
        }
    }
}
