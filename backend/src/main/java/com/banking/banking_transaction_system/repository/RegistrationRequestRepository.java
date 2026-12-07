
package com.banking.banking_transaction_system.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.banking.banking_transaction_system.dto.RegistrationApprovalResponse;
import com.banking.banking_transaction_system.dto.RegistrationStatusResponse;

@Repository
public class RegistrationRequestRepository {

    private final JdbcTemplate jdbcTemplate;

    public RegistrationRequestRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<RegistrationApprovalResponse> rowMapper =
            new RowMapper<>() {
        @Override
        public RegistrationApprovalResponse mapRow(
                ResultSet rs,
                int rowNum) throws SQLException {

            Timestamp requestedAt = rs.getTimestamp("requested_at");

            return new RegistrationApprovalResponse(
                    rs.getLong("request_id"),
                    rs.getLong("customer_id"),
                    rs.getString("full_name"),
                    rs.getString("email"),
                    rs.getString("phone"),
                    rs.getString("status"),
                    requestedAt != null
                            ? requestedAt.toLocalDateTime()
                            : null
            );
        }
    };

    public void save(Long customerId, String statusTokenHash) {

        String sql = """
            INSERT INTO registration_request
            (customer_id, status, status_token_hash)
            VALUES (?, 'PENDING', ?)
            """;

        jdbcTemplate.update(sql, customerId, statusTokenHash);
    }

    public List<RegistrationApprovalResponse> findPendingRequests() {

        String sql = """
            SELECT
                rr.request_id,
                c.customer_id,
                c.full_name,
                c.email,
                c.phone,
                rr.status,
                rr.requested_at
            FROM registration_request rr
            JOIN customer c
                ON rr.customer_id = c.customer_id
            WHERE rr.status = 'PENDING'
            ORDER BY rr.requested_at ASC
            """;

        return jdbcTemplate.query(sql, rowMapper);
    }

    public boolean existsById(Long requestId) {

        String sql = """
            SELECT COUNT(*)
            FROM registration_request
            WHERE request_id = ?
            """;

        Integer count = jdbcTemplate.queryForObject(
                sql,
                Integer.class,
                requestId
        );

        return count != null && count > 0;
    }

    public int reviewRequest(
            Long requestId,
            Long adminUserId,
            String status,
            String rejectionReason) {

        String sql = """
            UPDATE registration_request
            SET status = ?,
                reviewed_by = ?,
                reviewed_at = CURRENT_TIMESTAMP,
                rejection_reason = ?
            WHERE request_id = ?
              AND status = 'PENDING'
            """;

        return jdbcTemplate.update(
                sql,
                status,
                adminUserId,
                rejectionReason,
                requestId
        );
    }

    public int updateCustomerApprovalStatus(
            Long requestId,
            String approvalStatus) {

        String sql = """
            UPDATE app_user au
            JOIN registration_request rr
                ON au.customer_id = rr.customer_id
            SET au.approval_status = ?
            WHERE rr.request_id = ?
              AND au.approval_status = 'PENDING'
            """;

        return jdbcTemplate.update(
                sql,
                approvalStatus,
                requestId
        );
    }
    public Optional<RegistrationStatusResponse> findStatusByTokenHash(String tokenHash) {

    String sql = """
        SELECT status, requested_at, reviewed_at, rejection_reason
        FROM registration_request
        WHERE status_token_hash = ?
        """;

    List<RegistrationStatusResponse> results = jdbcTemplate.query(
        sql,
        (rs, rowNum) -> {

            Timestamp requestedTimestamp = rs.getTimestamp("requested_at");
            Timestamp reviewedTimestamp = rs.getTimestamp("reviewed_at");

            String status = rs.getString("status");

            String message;

            if ("PENDING".equals(status)) {
                message = "Your registration is awaiting admin approval.";
            } else if ("APPROVED".equals(status)) {
                message = "Your registration has been approved. You can now log in.";
            } else {
                message = "Your registration has been rejected.";
            }

            return new RegistrationStatusResponse(
                status,
                requestedTimestamp != null
                    ? requestedTimestamp.toLocalDateTime() : null,
                reviewedTimestamp != null
                    ? reviewedTimestamp.toLocalDateTime() : null,
                rs.getString("rejection_reason"),
                message
            );
        },
        tokenHash
    );

    return results.stream().findFirst();
}
}
