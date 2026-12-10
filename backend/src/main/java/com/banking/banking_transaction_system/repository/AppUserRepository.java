
package com.banking.banking_transaction_system.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.banking.banking_transaction_system.model.AppUser;

/**
 * JDBC repository for managing {@link AppUser} login credentials and approval status.
 */
@Repository
public class AppUserRepository {

    private final JdbcTemplate jdbcTemplate;

    public AppUserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<AppUser> rowMapper = new RowMapper<>() {
        @Override
        public AppUser mapRow(ResultSet rs, int rowNum) throws SQLException {
            AppUser user = new AppUser();

            user.setUserId(rs.getLong("user_id"));
            user.setCustomerId(rs.getLong("customer_id"));
            user.setPasswordHash(rs.getString("password_hash"));
            user.setRole(rs.getString("role"));
            user.setApprovalStatus(rs.getString("approval_status"));
            user.setCreatedAt(
                rs.getTimestamp("created_at").toLocalDateTime()
            );

            return user;
        }
    };

    /**
     * Persists a new {@link AppUser} linked to an existing customer record.
     */
    public void save(AppUser user) {
        String sql = """
            INSERT INTO app_user
            (customer_id, password_hash, role, approval_status)
            VALUES (?, ?, ?, ?)
            """;

        jdbcTemplate.update(
            sql,
            user.getCustomerId(),
            user.getPasswordHash(),
            user.getRole(),
            user.getApprovalStatus()
        );
    }

    /**
     * Finds an application user by joining {@code app_user} with the customer's email.
     */
    public Optional<AppUser> findByEmail(String email) {
        String sql = """
            SELECT au.user_id, au.customer_id,
                   au.password_hash, au.role,
                   au.approval_status, au.created_at
            FROM app_user au
            JOIN customer c ON au.customer_id = c.customer_id
            WHERE c.email = ?
            """;

        return jdbcTemplate.query(sql, rowMapper, email)
            .stream()
            .findFirst();
    }
}
