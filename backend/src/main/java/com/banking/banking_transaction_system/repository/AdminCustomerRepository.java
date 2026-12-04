package com.banking.banking_transaction_system.repository;

import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.banking.banking_transaction_system.dto.AdminCustomerAccountDTO;

@Repository
public class AdminCustomerRepository {

    private final JdbcTemplate jdbcTemplate;

    public AdminCustomerRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<AdminCustomerAccountDTO> findAllCustomersWithAccounts() {

        String sql = """
                SELECT
                    c.customer_id,
                    c.full_name,
                    c.email,
                    c.phone,
                    a.account_number,
                    a.balance,
                    a.account_status
                FROM customer c
                LEFT JOIN account a
                    ON c.customer_id = a.customer_id
                ORDER BY
                    c.customer_id DESC,
                    a.account_id
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
                new AdminCustomerAccountDTO(
                        rs.getLong("customer_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("account_number"),
                        rs.getBigDecimal("balance"),
                        rs.getString("account_status")
                )
        );
    }

    public List<AdminCustomerAccountDTO> findCustomerWithAccounts(
            Long customerId) {

        String sql = """
                SELECT
                    c.customer_id,
                    c.full_name,
                    c.email,
                    c.phone,
                    a.account_number,
                    a.balance,
                    a.account_status
                FROM customer c
                LEFT JOIN account a
                    ON c.customer_id = a.customer_id
                WHERE c.customer_id = ?
                ORDER BY a.account_id
                """;

        return jdbcTemplate.query(sql, (rs, rowNum) ->
                new AdminCustomerAccountDTO(
                        rs.getLong("customer_id"),
                        rs.getString("full_name"),
                        rs.getString("email"),
                        rs.getString("phone"),
                        rs.getString("account_number"),
                        rs.getBigDecimal("balance"),
                        rs.getString("account_status")
                ),
                customerId
        );
    }
}