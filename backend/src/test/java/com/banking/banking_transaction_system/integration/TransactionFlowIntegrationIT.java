package com.banking.banking_transaction_system.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.Map;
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
 * Integration tests verifying real HTTP-to-MySQL transaction flows for deposits,
 * withdrawals, transfers, audit logging, and post-rollback failure recording.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TransactionFlowIntegrationIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    private Long customerId;
    private Long sourceAccountId;
    private Long destinationAccountId;
    private String sourceAccountNumber;
    private String destinationAccountNumber;
    private String customerToken;

    @BeforeEach
    void setUp() {
        String token = UUID.randomUUID().toString().replace("-", "");
        String email = "tx-flow-" + token + "@example.com";
        sourceAccountNumber = "TXS" + token.substring(0, 12);
        destinationAccountNumber = "TXD" + token.substring(0, 12);

        jdbcTemplate.update(
                "INSERT INTO customer (full_name, email, phone) VALUES (?, ?, ?)",
                "Transaction Flow Customer",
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
                sourceAccountNumber,
                customerId,
                new BigDecimal("1000.00"),
                "ACTIVE"
        );

        jdbcTemplate.update(
                "INSERT INTO account (account_number, customer_id, balance, account_status) VALUES (?, ?, ?, ?)",
                destinationAccountNumber,
                customerId,
                new BigDecimal("500.00"),
                "ACTIVE"
        );

        sourceAccountId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                sourceAccountNumber
        );

        destinationAccountId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                destinationAccountNumber
        );

        AppUser user = new AppUser();
        user.setCustomerId(customerId);
        user.setRole("CUSTOMER");
        customerToken = jwtService.generateToken(user, email);
    }

    @Test
    void shouldProcessDepositWithdrawAndTransferEndToEndAndPersistAuditRecords() throws Exception {
        // Arrange
        String depositKey = UUID.randomUUID().toString();
        String withdrawKey = UUID.randomUUID().toString();
        String transferKey = UUID.randomUUID().toString();

        // Act & Assert: 1-2. Deposit 250.00 -> 1250.00
        mockMvc.perform(post("/api/transactions/deposit")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", depositKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "250.00"
                                }
                                """.formatted(sourceAccountNumber)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountNumber").value(sourceAccountNumber))
                .andExpect(jsonPath("$.balance").value(1250.00));

        assertEquals(0, new BigDecimal("1250.00").compareTo(getBalance(sourceAccountNumber)));

        // Act & Assert: 3-4. Withdraw 200.00 -> 1050.00
        mockMvc.perform(post("/api/transactions/withdraw")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", withdrawKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "200.00"
                                }
                                """.formatted(sourceAccountNumber)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balance").value(1050.00));

        assertEquals(0, new BigDecimal("1050.00").compareTo(getBalance(sourceAccountNumber)));

        // Act & Assert: 5-6. Transfer 300.00 -> sender 750.00, receiver 800.00
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", transferKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "fromAccountNumber": "%s",
                                    "toAccountNumber": "%s",
                                    "amount": "300.00"
                                }
                                """.formatted(sourceAccountNumber, destinationAccountNumber)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sender.balance").value(750.00))
                .andExpect(jsonPath("$.receiver.balance").value(800.00));

        assertEquals(0, new BigDecimal("750.00").compareTo(getBalance(sourceAccountNumber)));
        assertEquals(0, new BigDecimal("800.00").compareTo(getBalance(destinationAccountNumber)));

        // Assert: 7. Verify persisted transaction and audit records
        assertTransactionRecorded(depositKey, "DEPOSIT", "SUCCESS", "DEPOSIT_SUCCESS");
        assertTransactionRecorded(withdrawKey, "WITHDRAWAL", "SUCCESS", "WITHDRAWAL_SUCCESS");
        assertTransactionRecorded(transferKey, "TRANSFER", "SUCCESS", "TRANSFER_SUCCESS");

        mockMvc.perform(get("/api/transactions/history/" + sourceAccountNumber + "/page")
                        .header("Authorization", "Bearer " + customerToken)
                        .param("page", "0")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content.length()").value(3));
    }

    @Test
    void shouldRejectInsufficientBalanceWithdrawalAndRecordFailureWithoutCorruptingBalance() throws Exception {
        // Arrange
        String withdrawKey = UUID.randomUUID().toString();

        // Act: 8. Attempt withdrawal exceeding available 1000.00 balance
        mockMvc.perform(post("/api/transactions/withdraw")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", withdrawKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "5000.00"
                                }
                                """.formatted(sourceAccountNumber)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.message").value("Insufficient account balance"));

        // Assert: 9. Account balance remains intact and failure is logged in separate transaction
        assertEquals(0, new BigDecimal("1000.00").compareTo(getBalance(sourceAccountNumber)));

        Map<String, Object> txRow = jdbcTemplate.queryForMap(
                "SELECT transaction_id, transaction_type, transaction_status FROM banking_transaction WHERE idempotency_key = ?",
                withdrawKey
        );
        assertEquals("WITHDRAWAL", txRow.get("transaction_type"));
        assertEquals("FAILED", txRow.get("transaction_status"));

        String txId = (String) txRow.get("transaction_id");
        String errorCategory = jdbcTemplate.queryForObject(
                "SELECT error_category FROM failed_transaction WHERE transaction_id = ?",
                String.class,
                txId
        );
        assertEquals("InsufficientBalanceException", errorCategory);
    }

    @Test
    void shouldRejectInsufficientBalanceTransferAndPreserveBothAccountBalances() throws Exception {
        // Arrange
        String transferKey = UUID.randomUUID().toString();

        // Act
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", "Bearer " + customerToken)
                        .header("Idempotency-Key", transferKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "fromAccountNumber": "%s",
                                    "toAccountNumber": "%s",
                                    "amount": "5000.00"
                                }
                                """.formatted(sourceAccountNumber, destinationAccountNumber)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value("BAD_REQUEST"));

        // Assert
        assertEquals(0, new BigDecimal("1000.00").compareTo(getBalance(sourceAccountNumber)));
        assertEquals(0, new BigDecimal("500.00").compareTo(getBalance(destinationAccountNumber)));

        String statusValue = jdbcTemplate.queryForObject(
                "SELECT transaction_status FROM banking_transaction WHERE idempotency_key = ?",
                String.class,
                transferKey
        );
        assertEquals("FAILED", statusValue);
    }

    private BigDecimal getBalance(String accountNumber) {
        return jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountNumber
        );
    }

    private void assertTransactionRecorded(
            String idempotencyKey,
            String expectedType,
            String expectedStatus,
            String expectedEventType) {

        Map<String, Object> tx = jdbcTemplate.queryForMap(
                "SELECT transaction_id, transaction_type, transaction_status FROM banking_transaction WHERE idempotency_key = ?",
                idempotencyKey
        );
        assertEquals(expectedType, tx.get("transaction_type"));
        assertEquals(expectedStatus, tx.get("transaction_status"));

        Integer auditCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM transaction_audit WHERE transaction_id = ? AND event_type = ?",
                Integer.class,
                tx.get("transaction_id"),
                expectedEventType
        );
        assertEquals(1, auditCount);
    }

    @AfterEach
    void tearDown() {
        if (sourceAccountId != null && destinationAccountId != null) {
            jdbcTemplate.update(
                    """
                    DELETE FROM transaction_audit
                    WHERE transaction_id IN (
                        SELECT transaction_id
                        FROM banking_transaction
                        WHERE source_account_id IN (?, ?)
                           OR destination_account_id IN (?, ?)
                    )
                    """,
                    sourceAccountId,
                    destinationAccountId,
                    sourceAccountId,
                    destinationAccountId
            );

            jdbcTemplate.update(
                    """
                    DELETE FROM failed_transaction
                    WHERE transaction_id IN (
                        SELECT transaction_id
                        FROM banking_transaction
                        WHERE source_account_id IN (?, ?)
                           OR destination_account_id IN (?, ?)
                    )
                    """,
                    sourceAccountId,
                    destinationAccountId,
                    sourceAccountId,
                    destinationAccountId
            );

            jdbcTemplate.update(
                    """
                    DELETE FROM banking_transaction
                    WHERE source_account_id IN (?, ?)
                       OR destination_account_id IN (?, ?)
                    """,
                    sourceAccountId,
                    destinationAccountId,
                    sourceAccountId,
                    destinationAccountId
            );

            jdbcTemplate.update(
                    "DELETE FROM account WHERE account_id IN (?, ?)",
                    sourceAccountId,
                    destinationAccountId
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
