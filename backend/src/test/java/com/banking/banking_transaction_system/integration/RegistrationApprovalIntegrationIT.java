package com.banking.banking_transaction_system.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.ArrayList;
import java.util.List;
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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.banking.banking_transaction_system.model.AppUser;
import com.banking.banking_transaction_system.service.JwtService;
import com.jayway.jsonpath.JsonPath;

/**
 * End-to-end integration tests covering customer registration, pending-login
 * blocking, admin queue retrieval, approval/rejection decisions, and status token lookup.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RegistrationApprovalIntegrationIT {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private Long adminCustomerId;
    private Long adminUserId;
    private String adminToken;

    private final List<Long> createdCustomerIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        String token = UUID.randomUUID().toString().replace("-", "");
        String adminEmail = "reg-admin-" + token + "@example.com";

        jdbcTemplate.update(
                "INSERT INTO customer (full_name, email, phone) VALUES (?, ?, ?)",
                "Test Admin",
                adminEmail,
                "9000000001"
        );

        adminCustomerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                adminEmail
        );
        createdCustomerIds.add(adminCustomerId);

        jdbcTemplate.update(
                "INSERT INTO app_user (customer_id, password_hash, role, approval_status) VALUES (?, ?, ?, ?)",
                adminCustomerId,
                passwordEncoder.encode("AdminPassword123!"),
                "ADMIN",
                "APPROVED"
        );

        adminUserId = jdbcTemplate.queryForObject(
                "SELECT user_id FROM app_user WHERE customer_id = ?",
                Long.class,
                adminCustomerId
        );

        AppUser adminUser = new AppUser();
        adminUser.setUserId(adminUserId);
        adminUser.setCustomerId(adminCustomerId);
        adminUser.setRole("ADMIN");
        adminToken = jwtService.generateToken(adminUser, adminEmail);
    }

    @Test
    void shouldCompleteCustomerRegistrationApprovalAndLoginWorkflow() throws Exception {
        // Arrange
        String token = UUID.randomUUID().toString().replace("-", "");
        String email = "reg-approve-" + token + "@example.com";
        String password = "Password123!";

        String registerPayload = """
                {
                    "fullName": "Alice Applicant",
                    "email": "%s",
                    "phone": "9876543210",
                    "password": "%s"
                }
                """.formatted(email, password);

        // Act: 1. Customer registers
        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.statusToken").isNotEmpty())
                .andReturn();

        String statusToken = JsonPath.read(
                registerResult.getResponse().getContentAsString(),
                "$.statusToken"
        );

        // Assert: 2. Database records created in PENDING state
        Long customerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                email
        );
        createdCustomerIds.add(customerId);

        String userApprovalStatus = jdbcTemplate.queryForObject(
                "SELECT approval_status FROM app_user WHERE customer_id = ?",
                String.class,
                customerId
        );
        assertEquals("PENDING", userApprovalStatus);

        Map<String, Object> regRequestRow = jdbcTemplate.queryForMap(
                "SELECT request_id, status FROM registration_request WHERE customer_id = ?",
                customerId
        );
        Long requestId = ((Number) regRequestRow.get("request_id")).longValue();
        assertEquals("PENDING", regRequestRow.get("status"));

        String loginPayload = """
                {
                    "email": "%s",
                    "password": "%s"
                }
                """.formatted(email, password);

        // Act & Assert: 3. Customer cannot log in while PENDING
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value("PENDING"));

        // Act & Assert: Status lookup works while PENDING
        mockMvc.perform(post("/api/auth/registration/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"statusToken\": \"" + statusToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        // Act & Assert: 4. Admin can retrieve pending registration requests
        mockMvc.perform(get("/api/admin/registrations/pending")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.requestId == " + requestId + ")].email").value(email));

        // Act & Assert: 5. Admin approves registration
        mockMvc.perform(patch("/api/admin/registrations/" + requestId + "/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestId").value(requestId))
                .andExpect(jsonPath("$.status").value("APPROVED"));

        Map<String, Object> approvedRow = jdbcTemplate.queryForMap(
                "SELECT status, reviewed_by, reviewed_at FROM registration_request WHERE request_id = ?",
                requestId
        );
        assertEquals("APPROVED", approvedRow.get("status"));
        assertEquals(adminUserId, ((Number) approvedRow.get("reviewed_by")).longValue());
        assertNotNull(approvedRow.get("reviewed_at"));

        String approvedUserStatus = jdbcTemplate.queryForObject(
                "SELECT approval_status FROM app_user WHERE customer_id = ?",
                String.class,
                customerId
        );
        assertEquals("APPROVED", approvedUserStatus);

        // Act & Assert: 6. Customer can log in after approval and check APPROVED status
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.customerId").value(customerId));

        mockMvc.perform(post("/api/auth/registration/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"statusToken\": \"" + statusToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }

    @Test
    void shouldRejectRegistrationWithReasonAndBlockCustomerLogin() throws Exception {
        // Arrange
        String token = UUID.randomUUID().toString().replace("-", "");
        String email = "reg-reject-" + token + "@example.com";
        String password = "Password123!";
        String rejectionReason = "Incomplete KYC verification documents";

        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "fullName": "Bob Applicant",
                                    "email": "%s",
                                    "phone": "9876543211",
                                    "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isCreated())
                .andReturn();

        String statusToken = JsonPath.read(
                registerResult.getResponse().getContentAsString(),
                "$.statusToken"
        );

        Long customerId = jdbcTemplate.queryForObject(
                "SELECT customer_id FROM customer WHERE email = ?",
                Long.class,
                email
        );
        createdCustomerIds.add(customerId);

        Long requestId = jdbcTemplate.queryForObject(
                "SELECT request_id FROM registration_request WHERE customer_id = ?",
                Long.class,
                customerId
        );

        // Act: 7. Admin rejects registration with reason
        mockMvc.perform(patch("/api/admin/registrations/" + requestId + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rejectionReason\": \"" + rejectionReason + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestId").value(requestId))
                .andExpect(jsonPath("$.status").value("REJECTED"));

        // Assert: DB reflects REJECTED state and rejection reason
        Map<String, Object> rejectedRow = jdbcTemplate.queryForMap(
                "SELECT status, rejection_reason, reviewed_by FROM registration_request WHERE request_id = ?",
                requestId
        );
        assertEquals("REJECTED", rejectedRow.get("status"));
        assertEquals(rejectionReason, rejectedRow.get("rejection_reason"));
        assertEquals(adminUserId, ((Number) rejectedRow.get("reviewed_by")).longValue());

        String rejectedUserStatus = jdbcTemplate.queryForObject(
                "SELECT approval_status FROM app_user WHERE customer_id = ?",
                String.class,
                customerId
        );
        assertEquals("REJECTED", rejectedUserStatus);

        // Act & Assert: 8. Rejected customer cannot log in
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "email": "%s",
                                    "password": "%s"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        // Act & Assert: 9. Rejected customer can view rejection status and reason via status token
        MvcResult statusResult = mockMvc.perform(post("/api/auth/registration/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"statusToken\": \"" + statusToken + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.rejectionReason").value(rejectionReason))
                .andReturn();

        assertTrue(statusResult.getResponse().getContentAsString().contains(rejectionReason));
    }

    @AfterEach
    void tearDown() {
        for (Long customerId : createdCustomerIds) {
            jdbcTemplate.update(
                    "DELETE FROM registration_request WHERE customer_id = ?",
                    customerId
            );
            jdbcTemplate.update(
                    "DELETE FROM app_user WHERE customer_id = ?",
                    customerId
            );
            jdbcTemplate.update(
                    "DELETE FROM customer WHERE customer_id = ?",
                    customerId
            );
        }
        createdCustomerIds.clear();
    }
}
