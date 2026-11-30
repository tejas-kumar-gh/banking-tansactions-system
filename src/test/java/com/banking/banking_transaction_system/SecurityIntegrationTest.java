
package com.banking.banking_transaction_system;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import com.banking.banking_transaction_system.model.AppUser;
import com.banking.banking_transaction_system.service.JwtService;

@SpringBootTest
@AutoConfigureMockMvc
class SecurityIntegrationTest {
@Autowired
private JdbcTemplate jdbcTemplate;
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    private String generateToken(Long customerId, String role, String email) {

        AppUser user = new AppUser();
        user.setCustomerId(customerId);
        user.setRole(role);

        return jwtService.generateToken(user, email);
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

        mockMvc.perform(patch("/api/accounts/ACC1001/status")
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
                1L,
                "CUSTOMER",
                "customer@example.com");

        mockMvc.perform(patch("/api/accounts/ACC1001/status")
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

    mockMvc.perform(patch("/api/accounts/ACC1001/status")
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
@AfterEach
void restoreAccountStatus() {
    jdbcTemplate.update(
        "UPDATE account SET account_status = 'ACTIVE' WHERE account_number = ?",
        "ACC1001"
    );
}

}
