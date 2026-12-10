
package com.banking.banking_transaction_system.integration;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
 * MockMvc security integration tests verifying JWT authentication (401) and
 * role-based authorization (403 for {@code CUSTOMER}, 200 for {@code ADMIN}) on admin endpoints.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityIntegrationIT {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    private String accountNumber;
    private Long customerId;
    private Long accountId;

    private String generateToken(Long customerId, String role, String email) {

        AppUser user = new AppUser();
        user.setCustomerId(customerId);
        user.setRole(role);

        return jwtService.generateToken(user, email);
    }

    @BeforeEach
    void setUp() {

        String token = UUID.randomUUID()
                .toString()
                .replace("-", "");

        String email = "security-" + token + "@example.com";
        accountNumber = "SEC" + token.substring(0, 12);

        jdbcTemplate.update(
                """
                INSERT INTO customer (full_name, email, phone)
                VALUES (?, ?, ?)
                """,
                "Security Test Customer",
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

    @Test
    void shouldRejectRequestWithoutJwt() throws Exception {

        mockMvc.perform(get("/api/accounts/my-accounts"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectRequestWithInvalidJwt() throws Exception {

        mockMvc.perform(get("/api/accounts/my-accounts")
                .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectInvalidJwtOnAdminEndpoint() throws Exception {

        mockMvc.perform(patch("/api/accounts/" + accountNumber + "/status")
                .header("Authorization", "Bearer invalid-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                            "status": "BLOCKED",
                            "reason": "Security integration test"
                        }
                        """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectCustomerAccessToAdminEndpoint() throws Exception {

        String customerToken = generateToken(
                customerId,
                "CUSTOMER",
                "customer@example.com");

        mockMvc.perform(patch("/api/accounts/" + accountNumber + "/status")
                .header("Authorization", "Bearer " + customerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                            "status": "BLOCKED",
                            "reason": "Security integration test"
                        }
                        """))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowAdminAccessToAdminEndpoint() throws Exception {

        String adminToken = generateToken(
                3L,
                "ADMIN",
                "admin@example.com");

        mockMvc.perform(patch("/api/accounts/" + accountNumber + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                            "status": "BLOCKED",
                            "reason": "Security integration test"
                        }
                        """))
                .andExpect(status().isOk());
    }

    @Test
    void shouldRejectCustomerAccessToAdminDashboardAndRegistrations() throws Exception {

        String customerToken = generateToken(
                customerId,
                "CUSTOMER",
                "customer@example.com");

        mockMvc.perform(get("/api/admin/dashboard/summary")
                .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/registrations/pending")
                .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldAllowAdminAccessToAdminDashboardAndRegistrations() throws Exception {

        String adminToken = generateToken(
                3L,
                "ADMIN",
                "admin@example.com");

        mockMvc.perform(get("/api/admin/dashboard/summary")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/registrations/pending")
                .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void shouldAllowPublicAccessToHealthEndpointWithoutJwt() throws Exception {

        mockMvc.perform(get("/api/health/db"))
                .andExpect(status().isOk());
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
}
