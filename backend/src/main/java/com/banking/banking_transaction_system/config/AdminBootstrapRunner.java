
package com.banking.banking_transaction_system.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@ConditionalOnProperty(
        name = "banking.admin.bootstrap.enabled",
        havingValue = "true"
)
public class AdminBootstrapRunner implements CommandLineRunner {

    private static final Logger logger =
            LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_NAME}")
    private String adminName;

    @Value("${ADMIN_EMAIL}")
    private String adminEmail;

    @Value("${ADMIN_PHONE}")
    private String adminPhone;

    @Value("${ADMIN_PASSWORD}")
    private String adminPassword;

    public AdminBootstrapRunner(
            JdbcTemplate jdbcTemplate,
            PasswordEncoder passwordEncoder) {

        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {

        if (adminPassword == null || adminPassword.length() < 12) {
            throw new IllegalArgumentException(
                    "Admin password must contain at least 12 characters"
            );
        }

        List<Long> customerIds = jdbcTemplate.query(
                "SELECT customer_id FROM customer WHERE email = ?",
                (rs, rowNum) -> rs.getLong("customer_id"),
                adminEmail
        );

        Long customerId;

        if (customerIds.isEmpty()) {

            String insertCustomerSql = """
                    INSERT INTO customer (full_name, email, phone)
                    VALUES (?, ?, ?)
                    """;

            jdbcTemplate.update(
                    insertCustomerSql,
                    adminName,
                    adminEmail,
                    adminPhone
            );

            customerId = jdbcTemplate.queryForObject(
                    "SELECT customer_id FROM customer WHERE email = ?",
                    Long.class,
                    adminEmail
            );

        } else {
            customerId = customerIds.get(0);
        }

        Integer existingUser = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM app_user WHERE customer_id = ?",
                Integer.class,
                customerId
        );

        if (existingUser != null && existingUser > 0) {
            throw new IllegalStateException(
                    "An application user already exists for this email. "
                    + "Admin bootstrap stopped without changing the role."
            );
        }

        String passwordHash = passwordEncoder.encode(adminPassword);

        String insertUserSql = """
                INSERT INTO app_user (customer_id, password_hash, role)
                VALUES (?, ?, ?)
                """;

        jdbcTemplate.update(
                insertUserSql,
                customerId,
                passwordHash,
                "ADMIN"
        );

        logger.info("Initial admin account created successfully.");
    }
}
