package com.banking.banking_transaction_system.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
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
import org.springframework.test.web.servlet.MvcResult;

import com.banking.banking_transaction_system.model.AppUser;
import com.banking.banking_transaction_system.service.JwtService;
import com.jayway.jsonpath.JsonPath;

/**
 * Integration tests verifying account creation, admin-only status transitions,
 * ACTIVE/INACTIVE/BLOCKED transaction enforcement, and customer ownership rules.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccountManagementIntegrationIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtService jwtService;

    private Long ownerCustomerId;
    private Long otherCustomerId;
    private String ownerToken;
    private String otherCustomerToken;
    private String adminToken;

    private final List<Long> createdAccountIds = new ArrayList<>();
    private final List<Long> createdCustomerIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        String token = UUID.randomUUID().toString().replace("-", "");
        String ownerEmail = "acct-owner-" + token + "@example.com";
        String otherEmail = "acct-other-" + token + "@example.com";

        jdbcTemplate.update(
                "INSERT INTO customer (full_name, email, phone) VALUES (?, ?, ?)",
                "Account Owner",
                ownerEmail,
                "9876543210"
        );
        ownerCustomerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                ownerEmail
        );
        createdCustomerIds.add(ownerCustomerId);

        jdbcTemplate.update(
                "INSERT INTO customer (full_name, email, phone) VALUES (?, ?, ?)",
                "Other Customer",
                otherEmail,
                "9876543211"
        );
        otherCustomerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                otherEmail
        );
        createdCustomerIds.add(otherCustomerId);

        AppUser ownerUser = new AppUser();
        ownerUser.setCustomerId(ownerCustomerId);
        ownerUser.setRole("CUSTOMER");
        ownerToken = jwtService.generateToken(ownerUser, ownerEmail);

        AppUser otherUser = new AppUser();
        otherUser.setCustomerId(otherCustomerId);
        otherUser.setRole("CUSTOMER");
        otherCustomerToken = jwtService.generateToken(otherUser, otherEmail);

        AppUser adminUser = new AppUser();
        adminUser.setCustomerId(ownerCustomerId);
        adminUser.setRole("ADMIN");
        adminToken = jwtService.generateToken(adminUser, "admin-" + token + "@example.com");
    }

    @Test
    void shouldCreateAccountAndAllowTransactionsWhenActive() throws Exception {
        // Act: 1. Create account
        MvcResult createResult = mockMvc.perform(post("/api/accounts")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"initialBalance\": 1000.00}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accountNumber").isNotEmpty())
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
                .andExpect(jsonPath("$.balance").value(1000.00))
                .andReturn();

        String accountNumber = JsonPath.read(
                createResult.getResponse().getContentAsString(),
                "$.accountNumber"
        );
        Long accountId = ((Number) JsonPath.read(
                createResult.getResponse().getContentAsString(),
                "$.accountId"
        )).longValue();
        createdAccountIds.add(accountId);

        // Assert: Account appears in customer's account list
        mockMvc.perform(get("/api/accounts/my-accounts")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].accountNumber").value(accountNumber));

        // Act & Assert: 3. ACTIVE account permits deposits
        mockMvc.perform(post("/api/transactions/deposit")
                        .header("Authorization", "Bearer " + ownerToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "150.00"
                                }
                                """.formatted(accountNumber)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balance").value(1150.00));
    }

    @Test
    void shouldEnforceAdminOnlyStatusManagementAndRejectInactiveOrBlockedTransactions() throws Exception {
        // Arrange: Create ACTIVE account
        String accountNumber = createTestAccount(ownerCustomerId, new BigDecimal("500.00"));

        // Act & Assert: 7. Customer cannot update account status
        mockMvc.perform(patch("/api/accounts/" + accountNumber + "/status")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"INACTIVE\", \"reason\": \"Unauthorized attempt\"}"))
                .andExpect(status().isForbidden());

        // Act & Assert: 2. Admin sets account status to INACTIVE
        mockMvc.perform(patch("/api/accounts/" + accountNumber + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"INACTIVE\", \"reason\": \"Temporary dormancy\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newStatus").value("INACTIVE"));

        // Act & Assert: 4. INACTIVE account rejects deposits and withdrawals
        mockMvc.perform(post("/api/transactions/deposit")
                        .header("Authorization", "Bearer " + ownerToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "100.00"
                                }
                                """.formatted(accountNumber)))
                .andExpect(status().isForbidden());

        // Act & Assert: Admin sets account status to BLOCKED
        mockMvc.perform(patch("/api/accounts/" + accountNumber + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\": \"BLOCKED\", \"reason\": \"Compliance hold\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newStatus").value("BLOCKED"));

        // Act & Assert: 5. BLOCKED account rejects withdrawals
        mockMvc.perform(post("/api/transactions/withdraw")
                        .header("Authorization", "Bearer " + ownerToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "50.00"
                                }
                                """.formatted(accountNumber)))
                .andExpect(status().isForbidden());

        // Assert DB balance unchanged and two status history entries saved
        BigDecimal balance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                accountNumber
        );
        assertEquals(0, new BigDecimal("500.00").compareTo(balance));

        Integer historyCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM account_status_history h
                JOIN account a ON h.account_id = a.account_id
                WHERE a.account_number = ?
                """,
                Integer.class,
                accountNumber
        );
        assertEquals(2, historyCount);
    }

    @Test
    void shouldEnforceAccountOwnershipAcrossTransactionsAndHistory() throws Exception {
        // Arrange
        String ownerAccount = createTestAccount(ownerCustomerId, new BigDecimal("500.00"));
        String otherAccount = createTestAccount(otherCustomerId, new BigDecimal("300.00"));

        // Act & Assert: 6. Another customer cannot deposit, withdraw, transfer from, or view history
        mockMvc.perform(post("/api/transactions/deposit")
                        .header("Authorization", "Bearer " + otherCustomerToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "100.00"
                                }
                                """.formatted(ownerAccount)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/transactions/withdraw")
                        .header("Authorization", "Bearer " + otherCustomerToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "accountNumber": "%s",
                                    "amount": "100.00"
                                }
                                """.formatted(ownerAccount)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", "Bearer " + otherCustomerToken)
                        .header("Idempotency-Key", UUID.randomUUID().toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "fromAccountNumber": "%s",
                                    "toAccountNumber": "%s",
                                    "amount": "100.00"
                                }
                                """.formatted(ownerAccount, otherAccount)))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/transactions/history/" + ownerAccount)
                        .header("Authorization", "Bearer " + otherCustomerToken))
                .andExpect(status().isForbidden());

        BigDecimal ownerBalance = jdbcTemplate.queryForObject(
                "SELECT balance FROM account WHERE account_number = ?",
                BigDecimal.class,
                ownerAccount
        );
        assertEquals(0, new BigDecimal("500.00").compareTo(ownerBalance));
    }

    private String createTestAccount(Long customerId, BigDecimal balance) {
        String acctNum = "ACM" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        jdbcTemplate.update(
                "INSERT INTO account (account_number, customer_id, balance, account_status) VALUES (?, ?, ?, ?)",
                acctNum,
                customerId,
                balance,
                "ACTIVE"
        );
        Long accountId = jdbcTemplate.queryForObject(
                "SELECT account_id FROM account WHERE account_number = ?",
                Long.class,
                acctNum
        );
        createdAccountIds.add(accountId);
        return acctNum;
    }

    @AfterEach
    void tearDown() {
        for (Long accountId : createdAccountIds) {
            jdbcTemplate.update(
                    """
                    DELETE FROM transaction_audit
                    WHERE transaction_id IN (
                        SELECT transaction_id FROM banking_transaction
                        WHERE source_account_id = ? OR destination_account_id = ?
                    )
                    """,
                    accountId,
                    accountId
            );
            jdbcTemplate.update(
                    """
                    DELETE FROM failed_transaction
                    WHERE transaction_id IN (
                        SELECT transaction_id FROM banking_transaction
                        WHERE source_account_id = ? OR destination_account_id = ?
                    )
                    """,
                    accountId,
                    accountId
            );
            jdbcTemplate.update(
                    "DELETE FROM banking_transaction WHERE source_account_id = ? OR destination_account_id = ?",
                    accountId,
                    accountId
            );
            jdbcTemplate.update(
                    "DELETE FROM account_status_history WHERE account_id = ?",
                    accountId
            );
            jdbcTemplate.update(
                    "DELETE FROM account WHERE account_id = ?",
                    accountId
            );
        }
        createdAccountIds.clear();

        for (Long customerId : createdCustomerIds) {
            jdbcTemplate.update("DELETE FROM customer WHERE customer_id = ?", customerId);
        }
        createdCustomerIds.clear();
    }
}
