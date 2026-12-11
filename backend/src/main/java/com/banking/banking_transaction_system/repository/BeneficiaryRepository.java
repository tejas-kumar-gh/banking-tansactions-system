
package com.banking.banking_transaction_system.repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.banking.banking_transaction_system.dto.BeneficiaryResponse;

@Repository
public class BeneficiaryRepository {

    private final JdbcTemplate jdbcTemplate;

    public BeneficiaryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Saves a beneficiary for the specified customer.
     */
    public void save(Long customerId, Long accountId, String nickname) {

        String sql = """
                INSERT INTO beneficiary
                (customer_id, account_id, nickname, status)
                VALUES (?, ?, ?, 'ACTIVE')
                """;

        jdbcTemplate.update(sql, customerId, accountId, nickname);
    }

    /**
     * Returns all beneficiaries belonging to a customer.
     */
    public List<BeneficiaryResponse> findByCustomerId(Long customerId) {

        String sql = """
                SELECT b.beneficiary_id, a.account_number,
                       b.nickname, b.status, b.created_at
                FROM beneficiary b
                JOIN account a ON b.account_id = a.account_id
                WHERE b.customer_id = ?
                ORDER BY b.beneficiary_id DESC
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> {

            Timestamp createdAt = rs.getTimestamp("created_at");

            return new BeneficiaryResponse(
                    rs.getLong("beneficiary_id"),
                    rs.getString("account_number"),
                    rs.getString("nickname"),
                    rs.getString("status"),
                    createdAt != null ? createdAt.toLocalDateTime() : null
            );

        }, customerId);
    }

    /**
     * Finds a beneficiary only when it belongs to the requesting customer.
     */
    public Optional<BeneficiaryResponse> findByIdAndCustomerId(
            Long beneficiaryId, Long customerId) {

        String sql = """
                SELECT b.beneficiary_id, a.account_number,
                       b.nickname, b.status, b.created_at
                FROM beneficiary b
                JOIN account a ON b.account_id = a.account_id
                WHERE b.beneficiary_id = ?
                  AND b.customer_id = ?
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) -> {

            Timestamp createdAt = rs.getTimestamp("created_at");

            return new BeneficiaryResponse(
                    rs.getLong("beneficiary_id"),
                    rs.getString("account_number"),
                    rs.getString("nickname"),
                    rs.getString("status"),
                    createdAt != null ? createdAt.toLocalDateTime() : null
            );

        }, beneficiaryId, customerId).stream().findFirst();
    }

    /**
     * Resolves the recipient account number only for an active beneficiary
     * belonging to the authenticated customer.
     */
    public Optional<String> findActiveAccountNumberByBeneficiaryIdAndCustomerId(
            Long beneficiaryId, Long customerId) {

        String sql = """
                SELECT a.account_number
                FROM beneficiary b
                JOIN account a ON b.account_id = a.account_id
                WHERE b.beneficiary_id = ?
                  AND b.customer_id = ?
                  AND b.status = 'ACTIVE'
                  FOR UPDATE
                """;

        return jdbcTemplate.query(
                sql,
                (rs, rowNum) -> rs.getString("account_number"),
                beneficiaryId,
                customerId
        ).stream().findFirst();
    }

    /**
     * Updates beneficiary status without allowing access to another customer's record.
     */
    public int updateStatus(
            Long beneficiaryId, Long customerId, String status) {

        String sql = """
                UPDATE beneficiary
                SET status = ?
                WHERE beneficiary_id = ?
                  AND customer_id = ?
                """;

        return jdbcTemplate.update(sql, status, beneficiaryId, customerId);
    }

    /**
     * Deletes a beneficiary belonging to the specified customer.
     */
    public int delete(Long beneficiaryId, Long customerId) {

        String sql = """
                DELETE FROM beneficiary
                WHERE beneficiary_id = ?
                  AND customer_id = ?
                """;

        return jdbcTemplate.update(sql, beneficiaryId, customerId);
    }
}
